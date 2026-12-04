import { createServer } from 'node:http';
import { createReadStream, statSync } from 'node:fs';
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { extname, join, normalize as normalisePath, sep } from 'node:path';
import { normalise } from './names.js';

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.ttf': 'font/ttf' };
const TOKEN_MINUTES = 30;
const WINDOW_MS = 15 * 60 * 1000;
const MAX_TRIES = 5;

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

export function createApp({ store, stripe, demo, publicDir, baseUrl, secret = randomBytes(32) }) {
  const failures = new Map();
  const locks = new Map();
  const sign = (data) => createHmac('sha256', secret).update(data).digest('base64url');
  const makeToken = (guestId) => {
    const data = `${guestId}.${Date.now() + TOKEN_MINUTES * 60000}`;
    return `${data}.${sign(data)}`;
  };
  const guestFromToken = (token) => {
    const [id, expires, mac = ''] = String(token ?? '').split('.');
    const good = Buffer.from(sign(`${id}.${expires}`));
    const given = Buffer.from(mac);
    if (given.length !== good.length || !timingSafeEqual(given, good) || Date.now() > Number(expires)) {
      throw new HttpError(401, 'Your check has expired. Search for your name again.');
    }
    return id;
  };
  const withLock = (key, task) => {
    const next = (locks.get(key) ?? Promise.resolve()).catch(() => {}).then(task);
    locks.set(key, next);
    return next;
  };
  const issueIfPaid = async (session) => {
    const guestId = session.client_reference_id;
    const paid = 
      (session.payment_status === 'paid' || session.payment_status === 'no_payment_required') 
      && session.amount_total === store.event.pricePence
      && session.currency === store.event.currency;
    if (!paid || !session.id || !store.guest(guestId)) return null;
    const existing = store.ticket(guestId);
    if (existing) return existing.paidWith === session.id ? existing : null;
    if (store.pending(guestId) !== session.id) return null;
    return store.issue(guestId, session.id);
  };
  const settle = async (guestId) => {
    if (store.ticket(guestId) || !stripe || !store.pending(guestId)) return null;
    const session = await stripe.getSession(store.pending(guestId));
    await issueIfPaid(session);
    return session;
  };
  const routes = {
    'GET /api/event': () => ({ ...store.event, demo }),
    'GET /api/guests': ({ url }) => {
      const q = normalise(url.searchParams.get('q'));
      if (q.length < 2) return { names: [] };
    
      const names = [...new Set(store.guests.map((g) => g.firstName))]
        .filter((n) => normalise(n).startsWith(q))
        .sort()
        .slice(0, 8);
      return { names };
    },
    'POST /api/verify': async ({ body, ip }) => {
      const first = normalise(body.firstName);
      const surname = normalise(body.surname);
      if (!first || !surname) throw new HttpError(400, 'Enter your surname.');
      const key = `${ip}|${first}`;
      const entry = failures.get(key);
      const live = entry && Date.now() - entry.since < WINDOW_MS ? entry : { count: 0, since: Date.now() };
      if (live.count >= MAX_TRIES) throw new HttpError(429, 'Too many tries. Wait 15 minutes, or ask the organiser.');
      const guest = store.guests.find((g) => normalise(g.firstName) === first && normalise(g.surname) === surname);
      if (!guest) {
        failures.set(key, { ...live, count: live.count + 1 });
        throw new HttpError(403, "That surname doesn't match. Check the spelling and try again.");
      }
      failures.delete(key);
      await withLock(guest.id, () => settle(guest.id));
      return {
        token: makeToken(guest.id),
        name: `${guest.firstName} ${guest.surname}`,
        ticket: store.ticket(guest.id),
      };
    },
    'POST /api/checkout': ({ body }) => {
      const guestId = guestFromToken(body.token);
      return withLock(guestId, async () => {
        const open = await settle(guestId);
        if (store.ticket(guestId)) return { ticket: store.ticket(guestId) };
        if (demo) return { demo: true };
        if (!stripe) throw new HttpError(503, 'Payments are not set up yet. Ask the organiser.');
        if (open?.status === 'open') {
          if (
            open.amount_total === store.event.pricePence &&
            open.currency === store.event.currency
          ) {
            return { url: open.url };
          }
          await stripe.expireSession(open.id);
          store.clearPending(guestId, open.id);
        }
        if (open?.status === 'complete') throw new HttpError(409, 'Your payment is still processing. Check again shortly.');
        const session = await stripe.createSession({ event: store.event, guestId, baseUrl });
        store.setPending(guestId, session.id);
        return { url: session.url };
      });
    },
    'POST /api/demo-pay': ({ body }) => {
      if (!demo) throw new HttpError(404, 'Not found.');
      return { ticket: store.issue(guestFromToken(body.token), 'demo') };
    },
    'GET /api/confirm': async ({ url }) => {
      const id = url.searchParams.get('session_id') ?? '';
      if (!stripe || !/^cs_\w+$/.test(id)) throw new HttpError(400, 'We could not find that payment.');
      const ticket = await issueIfPaid(await stripe.getSession(id));
      if (!ticket) throw new HttpError(402, 'Payment not confirmed yet. Search for your name to check again.');
      return { ticket };
    },
  };
  async function readBody(req) {
    let raw = '';
    for await (const chunk of req) {
      raw += chunk;
      if (raw.length > 4096) throw new HttpError(413, 'Request too large.');
    }
    if (!raw) return {};
    try { return JSON.parse(raw) ?? {}; } catch { throw new HttpError(400, 'Invalid request.'); }
  }
  async function readRawBody(req) {
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      if (size > 1024 * 1024) throw new HttpError(413, 'Webhook too large.');
      chunks.push(chunk);
    }
    return Buffer.concat(chunks);
  }
  function serveFile(pathname, res) {
    const clean = normalisePath(decodeURIComponent(pathname === '/' ? '/index.html' : pathname));
    const file = join(publicDir, clean);
    if (!file.startsWith(publicDir + sep) || !statSync(file, { throwIfNoEntry: false })?.isFile()) {
      res.writeHead(404).end('Not found');
      return;
    }
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'text/plain' });
    createReadStream(file).pipe(res);
  }
  return createServer(async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Content-Security-Policy', "default-src 'self'; style-src 'self' 'unsafe-inline'");
    const send = (status, data) => {
      res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(data));
    };
    try {
      const url = new URL(req.url, 'http://localhost');
      if (req.method === 'POST' && url.pathname === 'POST' && url.pathname === '/api/stripe-webhook') {
        if (!stripe) {
          throw new HttpError(503, 'Stripe is not configured');
        }
        const rawBody = await readRawBody(req);
        const signature = req.headers['stripe-signature'];
        if (typeof signature !== 'string') {
          throw new HttpError(400, 'Missing stripe signature.');
        }
        let event;
        try {
          event = stripe.verifyWebhook(rawBody, signature);
        } catch {
          throw new HttpError(400, 'Invalid Stripe signature');
        }
        const session = event.data.object;
        if (event.type === 'checkout-session.completed' || event.type === 'checkout-session.async_payment_succeeded') {
          await issueIfPaid(session);
        }
        if (event.type === 'checkout.session.async_payment_failed' || event.type === 'checkout.session.expired') {
          store.clearPending (
            session.client_reference_id,
            session.id
          );
        }
        send(200, { received: true });
        return;
      }
      if (!url.pathname.startsWith('/api/')) return serveFile(url.pathname, res);
      const route = routes[`${req.method} ${url.pathname}`];
      if (!route) throw new HttpError(404, 'Not found.');
      if (req.method === 'POST' && !req.headers['content-type']?.startsWith('application/json')) {
        throw new HttpError(415, 'Send JSON.');
      }
      const body = req.method === 'POST' ? await readBody(req) : {};
      send(200, await route({ url, body, ip: req.socket.remoteAddress }));
    } catch (error) {
      if (!error.status) console.error(error);
      send(error.status ?? 500, { error: error.status ? error.message : 'Something went wrong. Try again.' });
    }
  });
}