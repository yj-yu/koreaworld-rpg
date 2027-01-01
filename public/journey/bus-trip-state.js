// Persistable passenger state for a circular bus ride.
//
// A route edge can occur more than once on a loop and a public stop name can
// repeat.  The game therefore stores a visit ordinal, not just a stop label.
// This module is deliberately DOM-free so boarding, save/resume and mobile
// UI can share exactly the same transition rules.

const VERSION = 1;
const MAX_REBOARD_MS = 10 * 60 * 1000;

const edgeKey = (edge, index) => String(
  edge?.tripKey ?? edge?.id ?? edge?.ref ?? edge?.sn ?? `edge-${index}`
);

export function routeVisits(route, direction = 'forward') {
  const seq = Array.isArray(route?.seq) ? route.seq : Array.isArray(route) ? route : [];
  const loop = Number.isInteger(route?.loop) ? route.loop : 0;
  const order = direction === 'reverse'
    ? [...seq.slice(0, loop).reverse(), ...seq.slice(loop).reverse()]
    : seq.slice();
  const counts = new Map();
  return order.map((edge, ordinal) => {
    const base = edgeKey(edge, ordinal);
    const occurrence = counts.get(base) || 0;
    counts.set(base, occurrence + 1);
    return {
      ordinal,
      key: `${base}#${occurrence}`,
      edgeKey: base,
      name: edge?.sn || edge?.name || '정류장',
      stopS: Number.isFinite(edge?.stopS) ? edge.stopS : null,
      direction,
    };
  });
}

function clean(value) {
  if (!value || typeof value !== 'object') return null;
  const active = value.active && typeof value.active === 'object' ? value.active : null;
  const reservation = value.reservation && typeof value.reservation === 'object' ? value.reservation : null;
  return {
    version: VERSION,
    phase: ['idle', 'riding', 'alighted'].includes(value.phase) ? value.phase : 'idle',
    active: active && {
      routeKey: String(active.routeKey || ''),
      direction: active.direction === 'reverse' ? 'reverse' : 'forward',
      vehicleKey: String(active.vehicleKey || ''),
      visitKey: String(active.visitKey || ''),
      visitOrdinal: Number.isInteger(active.visitOrdinal) ? active.visitOrdinal : -1,
      boardedAt: Number.isFinite(active.boardedAt) ? active.boardedAt : 0,
      stopKey: String(active.stopKey || ''),
    },
    reservation: reservation && {
      visitKey: String(reservation.visitKey || ''),
      visitOrdinal: Number.isInteger(reservation.visitOrdinal) ? reservation.visitOrdinal : -1,
      name: String(reservation.name || '정류장'),
      changedAt: Number.isFinite(reservation.changedAt) ? reservation.changedAt : 0,
    },
    alightedAt: Number.isFinite(value.alightedAt) ? value.alightedAt : 0,
  };
}

export function createBusTripState(initial, onChange = () => {}) {
  let state = clean(initial) || { version: VERSION, phase: 'idle', active: null, reservation: null, alightedAt: 0 };
  let wasPresent = false;

  const publish = () => {
    const copy = JSON.parse(JSON.stringify(state));
    onChange(copy);
    return copy;
  };
  const routeKeyOf = riding => String(
    riding?.routeKey ?? riding?.showNo ?? riding?.lineNo ?? riding?.showName ?? 'bus'
  );
  const directionOf = riding => riding?.direction === 'reverse' || riding?.dir === -1 ? 'reverse' : 'forward';
  const vehicleKeyOf = trip => String(
    trip?.vehicleKey ?? trip?.bus?.uuid ?? trip?.bus?.spawnN ?? trip?.spawn ?? ''
  );
  const currentVisit = (riding, trip) => {
    const visits = routeVisits(riding, directionOf(riding));
    const edge = riding?.e;
    const index = Number.isInteger(riding?.i) ? riding.i : visits.findIndex(v => v.edgeKey === edgeKey(edge, 0));
    const visit = visits[index >= 0 ? index : 0];
    return visit || null;
  };

  function observe(riding, trip, now = Date.now()) {
    const present = !!(riding && trip);
    if (present) {
      const visit = currentVisit(riding, trip);
      const routeKey = routeKeyOf(riding);
      const direction = directionOf(riding);
      const vehicleKey = vehicleKeyOf(trip);
      const sameRide = state.active &&
        state.active.routeKey === routeKey &&
        state.active.direction === direction &&
        (state.phase !== 'alighted' || now - state.alightedAt <= MAX_REBOARD_MS);
      if (!sameRide) {
        state.active = {
          routeKey, direction, vehicleKey,
          visitKey: visit?.key || '',
          visitOrdinal: visit?.ordinal ?? -1,
          boardedAt: now,
          stopKey: visit?.edgeKey || '',
        };
        state.reservation = null;
        state.phase = 'riding';
      } else {
        state.active.vehicleKey = vehicleKey || state.active.vehicleKey;
        if (visit) {
          state.active.visitKey = visit.key;
          state.active.visitOrdinal = visit.ordinal;
          state.active.stopKey = visit.edgeKey;
        }
        state.phase = 'riding';
      }
      wasPresent = true;
      return publish();
    }
    if (wasPresent && state.active) {
      state.phase = 'alighted';
      state.alightedAt = now;
      wasPresent = false;
      return publish();
    }
    return state;
  }

  function reserve(visit, now = Date.now()) {
    if (!state.active || !visit) return false;
    state.reservation = {
      visitKey: String(visit.key || visit.visitKey || ''),
      visitOrdinal: Number.isInteger(visit.ordinal) ? visit.ordinal : (visit.visitOrdinal ?? -1),
      name: String(visit.name || '정류장'),
      changedAt: now,
    };
    return !!publish();
  }

  function cancelReservation() {
    if (!state.reservation) return false;
    state.reservation = null;
    publish();
    return true;
  }

  function validateReservation(availableVisits) {
    if (!state.reservation) return null;
    const list = Array.isArray(availableVisits) ? availableVisits : [];
    const found = list.find(v => String(v.key || v.visitKey || '') === state.reservation.visitKey);
    if (!found) {
      state.reservation = null;
      publish();
      return null;
    }
    return state.reservation;
  }

  function reboard(riding, trip, now = Date.now()) {
    if (!state.active || state.phase !== 'alighted' || !state.alightedAt ||
        now - state.alightedAt > MAX_REBOARD_MS) return false;
    const routeKey = routeKeyOf(riding);
    if (routeKey !== state.active.routeKey || directionOf(riding) !== state.active.direction) return false;
    observe(riding, trip, now);
    return true;
  }

  function snapshot() {
    return JSON.parse(JSON.stringify(state));
  }

  return {
    observe,
    reserve,
    cancelReservation,
    validateReservation,
    reboard,
    snapshot,
    get phase() { return state.phase; },
    get active() { return state.active; },
    get reservation() { return state.reservation; },
  };
}

