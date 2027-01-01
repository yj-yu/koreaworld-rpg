// Direction-aware circular-bus journey state.
// The route position is an occurrence number, never a stop name. This is
// important for loops that pass the same platform twice and for two platforms
// that happen to share a display name.
export const CIRCULAR_BUS_VERSION = 1;
const STATUS = new Set(['idle', 'active', 'alighted']);
const directionOf = v => v === -1 ? -1 : 1;
const integer = v => Number.isSafeInteger(v) && v >= 0;
const cleanId = v => typeof v === 'string' && /^[A-Za-z0-9_-]{1,96}$/.test(v);

function visits(route, direction) {
  const stops = Array.isArray(route?.stops) ? route.stops : [];
  const forward = stops.map((stop, index) => ({
    index,
    id: Array.isArray(stop) ? stop[0] : stop?.id ?? stop?.name ?? `stop-${index}`,
    name: Array.isArray(stop) ? stop[1] ?? stop[0] : stop?.name ?? stop?.id ?? `정류장 ${index + 1}`,
    lat: Array.isArray(stop) ? stop[2] : stop?.lat,
    lon: Array.isArray(stop) ? stop[3] : stop?.lon,
    occurrence: index,
  }));
  return direction === 1 ? forward : forward.slice().reverse();
}

function routeCopy(route, direction) {
  const ordered = visits(route, direction);
  return ordered.length ? { id: route.id, direction, stops: ordered } : null;
}

function validSnapshot(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const status = STATUS.has(raw.status) ? raw.status : 'idle';
  if (raw.version !== CIRCULAR_BUS_VERSION || (status !== 'idle' && !cleanId(raw.routeId)) ||
      (status !== 'idle' && directionOf(raw.direction) !== raw.direction) ||
      (status !== 'idle' && !integer(raw.currentVisit))) return null;
  return {
    version: CIRCULAR_BUS_VERSION, status, routeId: status === 'idle' ? null : raw.routeId,
    direction: status === 'idle' ? 1 : raw.direction, currentVisit: status === 'idle' ? 0 : raw.currentVisit,
    reservedVisit: integer(raw.reservedVisit) ? raw.reservedVisit : null,
    alightedAt: integer(raw.alightedAt) ? raw.alightedAt : null,
    busKey: typeof raw.busKey === 'string' ? raw.busKey.slice(0, 96) : null,
    updatedAt: Number.isFinite(raw.updatedAt) && raw.updatedAt >= 0 ? raw.updatedAt : 0,
  };
}

export function createCircularBusTrip(initial = null, { now = () => Date.now() } = {}) {
  let state = validSnapshot(initial) || {
    version: CIRCULAR_BUS_VERSION, status: 'idle', routeId: null, direction: 1,
    currentVisit: 0, reservedVisit: null, alightedAt: null, busKey: null, updatedAt: 0,
  };
  let route = null;

  const touch = () => { state.updatedAt = now(); };
  const set = next => { state = { ...state, ...next }; touch(); return snapshot(); };
  const snapshot = () => {
    const out = { version: state.version, status: state.status, direction: state.direction,
      currentVisit: state.currentVisit, updatedAt: state.updatedAt };
    if (state.routeId != null) out.routeId = state.routeId;
    if (state.reservedVisit != null) out.reservedVisit = state.reservedVisit;
    if (state.alightedAt != null) out.alightedAt = state.alightedAt;
    if (state.busKey != null) out.busKey = state.busKey;
    return out;
  };

  function load(routes, routeId = state.routeId, direction = state.direction) {
    const source = Array.isArray(routes) ? routes.find(r => r?.id === routeId) : null;
    route = source ? routeCopy(source, directionOf(direction)) : null;
    return route;
  }
  function start(routes, { routeId, direction = 1, startVisit = 0, busKey = null } = {}) {
    if (!cleanId(routeId) || !load(routes, routeId, direction) || !integer(startVisit) || startVisit >= route.stops.length) return null;
    return set({ status: 'active', routeId, direction: route.direction, currentVisit: startVisit,
      reservedVisit: null, alightedAt: null, busKey: typeof busKey === 'string' ? busKey.slice(0, 96) : null });
  }
  function ensureRoute(routes) {
    if (!route || route.id !== state.routeId || route.direction !== state.direction) load(routes);
    return route;
  }
  function upcoming(routes, count = 3) {
    const r = ensureRoute(routes), n = Math.max(0, Math.min(20, count | 0));
    if (!r || !r.stops.length || state.status === 'idle') return [];
    const out = [];
    for (let step = 1; step <= n; step++) {
      const visit = state.currentVisit + step;
      const wrapped = visit % r.stops.length;
      out.push({ ...r.stops[wrapped], visit, wrappedVisit: wrapped, repeated: visit >= r.stops.length });
    }
    return out;
  }
  function reserve(visit) {
    if (state.status !== 'active' || !integer(visit) || visit <= state.currentVisit) return false;
    set({ reservedVisit: visit }); return true;
  }
  function cancelReservation() {
    if (state.reservedVisit == null) return false;
    set({ reservedVisit: null }); return true;
  }
  function arrive(visit) {
    if (state.status !== 'active' || !integer(visit) || visit < state.currentVisit) return 'stale';
    const r = ensureRoute([]);
    if (!r || visit - state.currentVisit > r.stops.length * 2) return 'stale';
    set({ currentVisit: visit });
    return state.reservedVisit === visit ? 'reserved' : state.reservedVisit != null && state.reservedVisit < visit ? 'missed' : 'passed';
  }
  function alight(visit = state.currentVisit) {
    if (state.status !== 'active' || !integer(visit) || visit !== state.currentVisit) return false;
    set({ status: 'alighted', alightedAt: visit, reservedVisit: null }); return true;
  }
  function reboard(routes, { routeId = state.routeId, direction = state.direction, visit = state.alightedAt, busKey = null } = {}) {
    if (state.status !== 'alighted' || !integer(visit)) return null;
    return start(routes, { routeId, direction, startVisit: visit, busKey });
  }
  function restore(routes) {
    route = null; ensureRoute(routes);
    if (route && state.currentVisit >= route.stops.length * 2) return set({ status: 'idle', routeId: null, reservedVisit: null, alightedAt: null });
    return snapshot();
  }
  return { start, upcoming, reserve, cancelReservation, arrive, alight, reboard, restore, load,
    snapshot, get state() { return snapshot(); }, get route() { return route && { ...route, stops: route.stops.map(s => ({ ...s })) }; } };
}
