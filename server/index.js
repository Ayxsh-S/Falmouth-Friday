import 'dotenv/config';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { createStore } from './store.js';
import { createStripe } from './stripe.js';

const dir = (path) => fileURLToPath(new URL(path, import.meta.url));
const { STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, NODE_ENV, BASE_URL, PORT = '3000' } = process.env;
if (Boolean(STRIPE_SECRET_KEY) !== Boolean(STRIPE_WEBHOOK_SECRET)) {
    throw new Error(
        'Configure both STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET.'
    );
}
if (NODE_ENV === 'production') {
    if (!STRIPE_SECRET_KEY || !STRIPE_WEBHOOK_SECRET) {
        throw new Error('Stripe must be configured in production.');
    }

    if (!BASE_URL?.startsWith('https://')) {
        throw new Error('Production BASE_URL must use HTTPS.');
    }
}
const baseUrl = process.env.BASE_URL ?? 'http://localhost:5174';
const stripe = STRIPE_SECRET_KEY
    ? createStripe(STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET)
    : null;
const demo = !stripe && NODE_ENV !== 'production';
createApp({
    store: createStore(dir('../data')),
    stripe,
    demo,
    baseUrl,
    publicDir: dir('../dist'),
}).listen(Number(PORT), '0.0.0.0', () => {
    console.log(
        `API running on port ${PORT} (${stripe ? 'Stripe' : demo ? 'demo payments' : 'payments disabled'})`
    );
});