// Durable regional bus ride state. The route object is transient; this record is deliberately
// small and only restores a reservation when the same direction and visited kerb return.
export const BUS_TRIP_STATE_KEY = 'koreaBusTripState';
const REBOARD_SUFFIX = ':reboard';
const REBOARD_TTL = 10 * 60 * 1000;
const finite = n => Number.isFinite(n) ? n : null;
const int = n => Number.isInteger(n) ? n : null;
const stopKey = s => s && { name: String(s.name || ''), raw: s.raw ?? null, at: finite(s.at), index: int(s.index) };
const directionOf = riding => String(riding?.direction ?? riding?.headsign ?? riding?.showName ?? riding?.lineName ?? '');

export function createBusTripStateStore(storage = globalThis.localStorage, key = BUS_TRIP_STATE_KEY) {
  const readKey = storeKey => {
    try {
      const v = JSON.parse(storage?.getItem?.(storeKey) || 'null');
      return v?.v === 1 && v.route ? v : null;
    } catch { return null; }
  };
  const read = () => {
    try {
      const v = JSON.parse(storage?.getItem?.(key) || 'null');
      return v?.v === 1 && v.route ? v : null;
    } catch { return null; }
  };
  const write = state => {
    if (!state) return clear();
    try {
      const next = JSON.stringify(state), previous = storage?.getItem?.(key);
      if (next !== previous) storage?.setItem?.(key, next);
    } catch {}
    return state;
  };
  const clear = () => { try { storage?.removeItem?.(key); } catch {} };
  const reboardKey = `${key}${REBOARD_SUFFIX}`;
  const armReboard = (trip, riding, now = Date.now()) => {
    const state = capture(trip, riding, null);
    if (!state) return null;
    state.reboard = true;
    state.armedAt = now;
    try { storage?.setItem?.(reboardKey, JSON.stringify(state)); } catch {}
    return state;
  };
  const readReboard = (now = Date.now()) => {
    const state = readKey(reboardKey);
    if (!state || !Number.isFinite(state.armedAt) || now - state.armedAt > REBOARD_TTL) {
      try { storage?.removeItem?.(reboardKey); } catch {}
      return null;
    }
    return state;
  };
  const consumeReboard = () => { try { storage?.removeItem?.(reboardKey); } catch {} };
  const capture = (trip, riding, reservation) => {
    if (!trip || !riding) return null;
    const route = {
      no: String(riding.showNo ?? riding.lineNo ?? ''),
      name: String(riding.showName ?? riding.lineName ?? ''),
      direction: directionOf(riding),
      index: int(riding.i),
      raw: riding.e?.sn ?? null,
      at: finite(riding.e?.stopS),
    };
    return {
      v: 1, route, stops: int(trip.stops) ?? 0,
      alight: reservation ? stopKey(reservation) : null,
      arrival: trip.lastArrival ? stopKey(trip.lastArrival) : null,
      reboardable: true,
    };
  };
  const matches = (state, riding) => {
    if (!state?.route || !riding) return false;
    const no = String(riding.showNo ?? riding.lineNo ?? '');
    const name = String(riding.showName ?? riding.lineName ?? '');
    const direction = directionOf(riding);
    if (state.route.no && no && state.route.no !== no) return false;
    if (state.route.name && name && state.route.name !== name) return false;
    if (state.route.direction && direction && state.route.direction !== direction) return false;
    return true;
  };
  const restore = (state, trip, riding, stops, alight) => {
    if (!matches(state, riding) || !trip || !Array.isArray(stops)) return null;
    const restored = { stops: state.stops | 0, resumed: true, reservation: null, arrival: state.arrival || null };
    if (state.alight) {
      restored.reservation = alight.restore(trip, stops, state.alight);
      if (!restored.reservation) return null;
    }
    return restored;
  };
  return { read, write, clear, capture, matches, restore, armReboard, readReboard, consumeReboard };
}
