// Airport-bus fare settlement ledger.
// Keeps the player-facing receipt separate from the wallet so boarding, alighting,
// cancellation and a restored session can all agree on one charge.
const KEY = 'seoulworld-rpg.airport-bus-ledger.v1';
const MAX = 24;
const asWon = n => Number.isSafeInteger(n) && n >= 0 ? n : 0;

export function createAirportBusLedger({ storage = globalThis.localStorage, now = () => Date.now(), max = MAX } = {}) {
  const read = () => {
    try {
      const v = JSON.parse(storage?.getItem(KEY) || '{}');
      return { next: Number.isSafeInteger(v.next) && v.next > 0 ? v.next : 1, rows: Array.isArray(v.rows) ? v.rows : [] };
    } catch { return { next: 1, rows: [] }; }
  };
  let db = read();
  const save = () => { try { storage?.setItem(KEY, JSON.stringify(db)); } catch {} };
  const copy = row => row && ({ ...row });
  const active = key => db.rows.find(r => r.key === key && r.status === 'boarded');
  const remember = row => {
    db.rows = [...db.rows.filter(r => r.key !== row.key), row].slice(-Math.max(4, max));
    save();
    return copy(row);
  };
  return {
    /** Idempotent boarding receipt. Repeated callbacks for one bus cannot charge twice. */
    board({ key, route = '', no = '', origin = '', destination = '', fare = 0, transfer = null } = {}) {
      if (!key || !destination) return { ok: false, reason: 'invalid' };
      const old = db.rows.find(r => r.key === key);
      if (old) return { ok: old.status === 'boarded' || old.status === 'completed', duplicate: true, row: copy(old) };
      const row = { id: db.next++, key, route, no: String(no), origin, destination, fare: asWon(fare), transfer: transfer ? { ...transfer } : null,
        boardedAt: now(), alightedAt: null, status: 'boarded' };
      remember(row);
      return { ok: true, duplicate: false, row: copy(row) };
    },
    /** Commit the ride and return the transfer receipt shown at the stop. */
    alight(key, { stop = '', balance = null } = {}) {
      const row = active(key);
      if (!row) return { ok: false, reason: 'missing' };
      row.status = 'completed'; row.stop = stop; row.alightedAt = now();
      if (Number.isSafeInteger(balance)) row.balance = balance;
      return { ok: true, row: remember(row) };
    },
    /** Refund only a boarded ride that was cancelled before it became a completed leg. */
    cancel(key, { reason = 'cancelled', balance = null } = {}) {
      const row = active(key);
      if (!row) return { ok: false, reason: 'missing' };
      row.status = 'cancelled'; row.cancelReason = reason; row.cancelledAt = now();
      if (Number.isSafeInteger(balance)) row.balance = balance;
      return { ok: true, refund: row.fare, row: remember(row) };
    },
    find(key) { return copy(db.rows.find(r => r.key === key)); },
    history(limit = 8) { return db.rows.slice(-Math.max(0, limit)).reverse().map(copy); },
    clear() { db = { next: 1, rows: [] }; save(); },
  };
}

export { KEY as AIRPORT_BUS_LEDGER_KEY };
