// Durable regional bus ride state. The route object is transient; this record is deliberately
// small and only restores a reservation when the same direction and visited kerb return.
export const BUS_TRIP_STATE_KEY = 'koreaBusTripState';
// Persist only while the live trip and its route snapshot exist. A UI cleanup
// poll after an intentional exit has no trip; it must not erase reboard state.
export function persistBusTripCheckpoint(store, trip, riding, reservation = null) {
  if (!store || !trip || !riding) return false;
  const state = store.capture?.(trip, riding, reservation);
  if (!state) return false;
  store.write?.(state);
  return true;
}

const finite = n => Number.isFinite(n) ? n : null;
const int = n => Number.isInteger(n) ? n : null;
const stopKey = s => s && { name: String(s.name || ''), raw: s.raw ?? null, at: finite(s.at), index: int(s.index), loop: int(s.loop) };
const directionOf = riding => String(riding?.direction ?? riding?.headsign ?? riding?.showName ?? riding?.lineName ?? '');

export function createBusTripStateStore(storage = globalThis.localStorage, key = BUS_TRIP_STATE_KEY) {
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
  const capture = (trip, riding, reservation) => {
    if (!trip || !riding) return null;
    const route = {
      no: String(riding.showNo ?? riding.lineNo ?? ''),
      name: String(riding.showName ?? riding.lineName ?? ''),
      direction: directionOf(riding),
      index: int(riding.i),
      raw: riding.e?.sn ?? null,
      at: finite(riding.e?.stopS),
      loop: int(riding.loop),
    };
    return {
      v: 1, route, stops: int(trip.stops) ?? 0,
      alight: reservation ? stopKey(reservation) : null,
      arrival: trip.lastArrival ? stopKey(trip.lastArrival) : null,
      loop: int(riding.loop),
      reboardable: true,
    };
  };
  const matches = (state, riding) => {
    if (!state?.route || !riding) return false;
    const no = String(riding.showNo ?? riding.lineNo ?? '');
    const name = String(riding.showName ?? riding.lineName ?? '');
    const direction = directionOf(riding);
    // A checkpoint may only resume the exact public route identity. Treat a
    // missing field on the new ride as unknown, not as a wildcard: otherwise
    // an opposite-direction bus whose headsign is still loading could inherit
    // the old passenger's stop and checkpoint.
    if (state.route.no && state.route.no !== no) return false;
    if (state.route.name && state.route.name !== name) return false;
    if (state.route.direction && state.route.direction !== direction) return false;
    if (Number.isInteger(state.route.loop) && Number.isInteger(riding.loop) && state.route.loop !== riding.loop) return false;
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
  return { read, write, clear, capture, matches, restore };
}
