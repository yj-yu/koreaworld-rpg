// Airport-coach fare settlement shared by the web boarding flow and saved
// visits. It is deliberately renderer-free so a reload, a mobile tab or a
// second client cannot charge the same boarding twice.

export const LEDGER_VERSION = 1;
export const DEFAULT_TRANSFER_MINUTES = Object.freeze({ day: 30, night: 60 });
const MAX_ENTRIES = 32;
const MAX_ID = 128;

const integer = (n, min = 0) => Number.isSafeInteger(n) && n >= min;
const cleanId = value => typeof value === 'string' && value.length > 0 && value.length <= MAX_ID && !/[\x00-\x1f]/.test(value) ? value : '';
const won = value => integer(value) ? value : 0;
const serviceMinute = value => Number.isFinite(value) ? ((value % 1440) + 1440) % 1440 : 0;
const night = minute => { const m = serviceMinute(minute); return m >= 1320 || m < 360; };

function transferWindow(minute, windows) {
  const value = windows?.[night(minute) ? 'night' : 'day'];
  return integer(value, 1) ? value : DEFAULT_TRANSFER_MINUTES[night(minute) ? 'night' : 'day'];
}

function safeEntry(row) {
  if (!row || !cleanId(row.id) || !['charge', 'refund', 'transfer', 'cancel'].includes(row.type) ||
      !integer(row.time) || !integer(row.amount) || row.amount > 10_000_000 ||
      (row.tripId != null && !cleanId(row.tripId)) || (row.route != null && !cleanId(row.route))) return null;
  return {
    id: row.id, type: row.type, time: row.time, amount: row.amount,
    ...(row.tripId ? { tripId: row.tripId } : {}),
    ...(row.route ? { route: row.route } : {}),
    ...(row.from ? { from: String(row.from).slice(0, 96) } : {}),
    ...(row.to ? { to: String(row.to).slice(0, 96) } : {}),
    ...(row.reason ? { reason: String(row.reason).slice(0, 96) } : {}),
  };
}

function readState(value) {
  if (!value || value.version !== LEDGER_VERSION || !Array.isArray(value.entries)) {
    return { version: LEDGER_VERSION, balance: 0, entries: [], trips: {} };
  }
  const entries = value.entries.slice(0, MAX_ENTRIES).map(safeEntry).filter(Boolean);
  const trips = {};
  if (value.trips && typeof value.trips === 'object' && !Array.isArray(value.trips)) {
    for (const [id, raw] of Object.entries(value.trips).slice(0, MAX_ENTRIES)) {
      if (!cleanId(id) || !raw || !['open', 'boarded', 'alighted', 'cancelled'].includes(raw.state) ||
          !integer(raw.boardedAt) || !integer(raw.fare) || raw.fare > 10_000_000) continue;
      trips[id] = {
        state: raw.state, boardedAt: raw.boardedAt, fare: raw.fare,
        ...(integer(raw.validUntil) ? { validUntil: raw.validUntil } : {}),
        ...(integer(raw.departAt) ? { departAt: raw.departAt } : {}),
        ...(raw.transferFrom && cleanId(raw.transferFrom) ? { transferFrom: raw.transferFrom } : {}),
        ...(raw.route && cleanId(raw.route) ? { route: raw.route } : {}),
        ...(raw.from ? { from: String(raw.from).slice(0, 96) } : {}),
        ...(raw.to ? { to: String(raw.to).slice(0, 96) } : {}),
      };
    }
  }
  return { version: LEDGER_VERSION, balance: won(value.balance), entries, trips };
}

function snapshot(state) {
  return { version: LEDGER_VERSION, balance: state.balance, entries: state.entries.slice(0, MAX_ENTRIES), trips: { ...state.trips } };
}

/**
 * Create a wallet-backed settlement ledger.
 *
 * `charge` and `refund` are supplied by the game's wallet. Each callback is
 * called at most once for an idempotency key, and must return false to reject
 * the transaction. The ledger itself never assumes a particular wallet or UI.
 */
export function createAirportFareLedger({ load = () => null, save = () => {}, charge = () => true, refund = () => true, now = () => Date.now(), transferMinutes = DEFAULT_TRANSFER_MINUTES } = {}) {
  let state = readState(load());
  let disposed = false;

  const persist = () => { if (!disposed) save(snapshot(state)); };
  const add = row => { state.entries.unshift(row); state.entries.length = Math.min(MAX_ENTRIES, state.entries.length); persist(); };
  const get = id => state.trips[id] || null;

  function begin(input = {}) {
    const id = cleanId(input.id), route = cleanId(input.route || input.vehicle || '');
    if (!id || get(id)) return get(id) ? { ...get(id), duplicate: true } : null;
    const time = integer(input.time) ? input.time : Math.floor(now() / 60000);
    const requestedFare = won(input.fare);
    const transfer = input.transferFrom ? transferQuote(input.transferFrom, time, requestedFare) : null;
    const fare = transfer?.eligible ? 0 : requestedFare;
    const validUntil = time + transferWindow(time, transferMinutes);
    const trip = { state: 'open', boardedAt: time, fare, validUntil, ...(route ? { route } : {}),
      ...(integer(input.departAt) && input.departAt >= time ? { departAt: input.departAt } : {}),
      ...(transfer?.eligible ? { transferFrom: cleanId(input.transferFrom) } : {}),
      ...(input.from ? { from: String(input.from).slice(0, 96) } : {}), ...(input.to ? { to: String(input.to).slice(0, 96) } : {}) };
    state.trips[id] = trip;
    persist();
    return { ...trip, id };
  }

  function board(id, input = {}) {
    const trip = get(id);
    if (!trip) return { ok: false, reason: 'unknown-trip' };
    if (trip.state === 'boarded' || trip.state === 'alighted') return { ok: true, charged: false, duplicate: true, ...trip };
    if (trip.state === 'cancelled') return { ok: false, reason: 'cancelled' };
    const key = 'airport:' + id;
    if (state.entries.some(e => e.id === key && e.type === 'charge')) return { ok: true, charged: false, duplicate: true, ...trip };
    if (trip.fare > 0 && !charge(trip.fare, key, { ...trip, id })) return { ok: false, reason: 'insufficient-funds' };
    trip.state = 'boarded';
    state.balance += trip.fare;
    add({ id: key, type: trip.fare ? 'charge' : 'transfer', time: trip.boardedAt, amount: trip.fare, tripId: id, route: trip.route, from: trip.from, to: trip.to });
    return { ok: true, charged: trip.fare > 0, ...trip };
  }

  function cancel(id, at = null) {
    const trip = get(id);
    if (!trip) return { ok: false, reason: 'unknown-trip' };
    if (trip.state === 'cancelled') return { ok: true, refunded: false, duplicate: true, ...trip };
    const atTime = integer(at) ? at : trip.boardedAt;
    const canReturnAfterTap = trip.state === 'boarded' && integer(trip.departAt) && atTime < trip.departAt;
    if (trip.state === 'alighted' || (trip.state === 'boarded' && !canReturnAfterTap)) return { ok: false, reason: 'already-boarded', ...trip };
    const key = 'airport:' + id;
    const chargeEntry = state.entries.find(e => e.id === key && e.type === 'charge');
    if (chargeEntry && !refund(chargeEntry.amount, key + ':refund', { ...trip, id })) return { ok: false, reason: 'refund-rejected', ...trip };
    trip.state = 'cancelled';
    if (chargeEntry) {
      state.balance -= chargeEntry.amount;
      add({ id: key + ':refund', type: 'refund', time: atTime, amount: chargeEntry.amount, tripId: id, reason: 'cancel-before-departure' });
    } else add({ id: key + ':cancel', type: 'cancel', time: atTime, amount: 0, tripId: id, reason: 'cancel-before-board' });
    return { ok: true, refunded: !!chargeEntry, ...trip };
  }

  function alight(id, input = {}) {
    const trip = get(id);
    if (!trip) return { ok: false, reason: 'unknown-trip' };
    if (trip.state === 'alighted') return { ok: true, duplicate: true, ...trip };
    if (trip.state !== 'boarded') return { ok: false, reason: trip.state === 'cancelled' ? 'cancelled' : 'not-boarded', ...trip };
    trip.state = 'alighted';
    trip.exit = String(input.stop || input.to || trip.to || '').slice(0, 96);
    add({ id: 'airport:' + id + ':exit', type: 'transfer', time: integer(input.time) ? input.time : trip.boardedAt, amount: 0, tripId: id, to: trip.exit });
    return { ok: true, transferUntil: trip.validUntil, ...trip };
  }

  function transfer(input = {}) {
    const at = integer(input.time) ? input.time : Math.floor(now() / 60000);
    const source = Object.values(state.trips).find(t => t.state === 'alighted' && integer(t.validUntil) && at <= t.validUntil && at >= t.boardedAt);
    if (!source) return { eligible: false, fare: won(input.fare), reason: 'expired-or-missing' };
    return { eligible: true, fare: 0, sourceUntil: source.validUntil, sourceRoute: source.route || '' };
  }

  const transferQuote = (sourceId, at, fare) => {
    const source = get(cleanId(sourceId));
    if (!source || source.state !== 'alighted' || !integer(source.validUntil) || at < source.boardedAt || at > source.validUntil)
      return { eligible: false, fare: won(fare), reason: 'expired-or-missing' };
    return { eligible: true, fare: 0, sourceUntil: source.validUntil, sourceRoute: source.route || '' };
  };

  return {
    begin, board, alight, cancel, transfer,
    history: () => state.entries.map(e => ({ ...e })),
    trip: id => { const t = get(id); return t ? { ...t } : null; },
    state: () => snapshot(state),
    dispose() { disposed = true; },
  };
}

