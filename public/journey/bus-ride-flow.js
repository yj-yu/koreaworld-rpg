// Shared interaction boundary for a moving circular-bus ride.
// One physical visit is identified by loop + route index + kerb position;
// polling the same door for 500 ms must not re-run arrival side effects.
const keyOf = arrival => arrival?.key || (arrival ? [arrival.loop, arrival.index, arrival.raw ?? arrival.name ?? '', arrival.at].join(':') : '');
const routeLabel = riding => ({
  no: String(riding?.showNo ?? riding?.lineNo ?? ''),
  name: String(riding?.showName ?? riding?.lineName ?? ''),
  direction: String(riding?.direction ?? riding?.headsign ?? riding?.showName ?? riding?.lineName ?? ''),
  loop: Number.isInteger(riding?.loop) ? riding.loop : null,
});

export function createBusRideFlow() {
  let trip = null;
  let lastKey = '';
  let visitNo = 0;
  function observeArrival(currentTrip, arrival) {
    if (!currentTrip || !arrival) return null;
    if (currentTrip !== trip) {
      trip = currentTrip;
      lastKey = currentTrip.lastArrivalKey || '';
      visitNo = Number.isInteger(currentTrip.arrivalCount) ? currentTrip.arrivalCount : 0;
    }
    const key = keyOf(arrival);
    if (!key || key === lastKey) return null;
    lastKey = key;
    visitNo += 1;
    currentTrip.lastArrivalKey = key;
    currentTrip.arrivalCount = visitNo;
    return { arrival: { ...arrival, key }, visit: visitNo };
  }
  function reset(currentTrip = null) {
    if (!currentTrip || currentTrip === trip) { trip = null; lastKey = ''; visitNo = 0; }
  }
  function reboardMatches(saved, riding) {
    if (!saved?.route || !riding) return false;
    const now = routeLabel(riding), old = saved.route;
    return (!old.no || !now.no || old.no === now.no) &&
      (!old.name || !now.name || old.name === now.name) &&
      (!old.direction || !now.direction || old.direction === now.direction) &&
      (!Number.isInteger(old.loop) || !Number.isInteger(now.loop) || old.loop === now.loop);
  }
  function reservationAction(action, reservation, currentTrip) {
    if (!currentTrip || !action) return null;
    if (action === 'cancel') return { type: 'cancel', trip: currentTrip, previous: reservation || null };
    if (action === 'change') return { type: 'change', trip: currentTrip, previous: reservation || null };
    if (action === 'reserve') return { type: 'reserve', trip: currentTrip, reservation: reservation || null };
    return null;
  }
  return { observeArrival, reset, reboardMatches, reservationAction };
}

export { keyOf as busVisitKey, routeLabel as busRouteLabel };
