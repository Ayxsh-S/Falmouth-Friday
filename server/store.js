import { readFileSync, writeFileSync, renameSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path'
import { randomBytes } from 'node:crypto';

export function createStore(dataDir) {
    const read = (file) => JSON.parse(readFileSync(join(dataDir, file), 'utf-8'));
    const guestFile = existsSync(join(dataDir, 'guests.json')) ? 'guests.json' : 'guests.example.json';
    const event = read('event.json');
    const guests = read(guestFile)
    const ticketPath = process.env.TICKETS_FILE || join(dataDir, 'tickets.json');
    mkdirSync(dirname(ticketPath), { recursive: true });
    const db = existsSync(ticketPath) ? JSON.parse(readFileSync(ticketPath, 'utf8')) : { tickets: {}, pending: {} };
    const save = () => {
        writeFileSync(ticketPath + '.tmp', JSON.stringify(db, null, 2));
        renameSync(ticketPath + '.tmp', ticketPath);
    };
    return {
        event,
        guests,
        guest: (id) => guests.find((g) => g.id === id),
        ticket: (guestId) => db.tickets[guestId] ?? null,
        pending: (guestId) => db.pending[guestId] ?? null,
        setPending(guestId, sessionId) {
            db.pending[guestId] = sessionId;
            save();
        },
        clearPending(guestId, sessionId) {
            if (db.pending[guestId] === sessionId) {
                delete db.pending[guestId];
                save();
            }
        },
        issue(guestId, paidWith) {
            if (db.tickets[guestId]) return db.tickets[guestId];
            const g = this.guest(guestId);
            const ticket = {
                code: randomBytes(4).toString('hex').toUpperCase(),
                name: `${g.firstName} ${g.surname}`,
                paidWith,
                issuedAt: new Date().toISOString(),
            };
            db.tickets[guestId] = ticket;
            delete db.pending[guestId];
            save();
            return ticket;
        },
    };
}