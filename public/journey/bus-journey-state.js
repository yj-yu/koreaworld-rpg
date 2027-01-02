// Stateful regional bus journey coordinator.
// This is the serializable boundary between the ride UI and save/resume flows.
// A reservation is keyed by the directed visit (stop index), never by its label alone.
function stopKey(stop) {
  if (!stop || typeof stop !== 'object') return null;
  return {
    name: String(stop.name || stop.edge?.sn || '다음 정류장'),
    raw: stop.raw ?? stop.edge?.sn ?? null,
    at: Number.isFinite(stop.at) ? stop.at : null,
    index: Number.isInteger(stop.index) ? stop.index : (Number.isInteger(stop.visit) ? stop.visit : null),
    next: !!stop.next,
  };
}

function sameVisit(a, b) {
  if (!a || !b) return false;
  if (a.next || b.next) return !!a.next && !!b.next;
  if (Number.isInteger(a.index) && Number.isInteger(b.index)) return a.index === b.index;
  return a.raw === b.raw && a.at === b.at && a.name === b.name;
}

function tripKey(trip) {
  if (!trip || typeof trip !== 'object') return null;
  return trip.spawn ?? trip.id ?? trip.bus?.spawnN ?? trip;
}

export function createBusJourneyState({ now = () => Date.now() } = {}) {
  let phase = 'off';
  let trip = null;
  let reservation = null;
  let lastArrival = null;
  let arrivalHistory = [];
  let eventLog = [];
  let eventSeq = 0;
  let reboardCount = 0;

  function record(action, payload = {}) {
    eventLog = [...eventLog, { id: ++eventSeq, action, at: now(), ...payload }].slice(-48);
  }

  function board(nextTrip) {
    if (!nextTrip || typeof nextTrip !== 'object') return { ok: false, action: 'invalid' };
    if (trip === nextTrip && phase === 'riding') return { ok: true, action: 'noop' };
    trip = nextTrip;
    phase = 'riding';
    reservation = null;
    record('board', { trip: tripKey(nextTrip) });
    return { ok: true, action: 'board' };
  }

  function reserve(nextTrip, stop) {
    if (!nextTrip || phase !== 'riding' || trip !== nextTrip) return null;
    const key = stopKey(stop);
    if (!key) return null;
    reservation = key;
    record('reserve', { stop: { ...key } });
    return { ...key };
  }

  function cancel(nextTrip) {
    if (nextTrip !== trip || phase !== 'riding' || !reservation) return false;
    reservation = null;
    record('cancel');
    return true;
  }

  // Replace the directed visit atomically. The old reservation remains intact
  // when the new stop is stale or ambiguous after a route re-plan.
  function change(nextTrip, stop, stops = []) {
    if (nextTrip !== trip || phase !== 'riding' || !stop) return { ok: false, action: 'ignored' };
    const key = stopKey(stop);
    if (!key) return { ok: false, action: 'invalid' };
    const candidates = Array.isArray(stops) && stops.length
      ? stops.filter(candidate => sameVisit(key, stopKey(candidate))) : [stop];
    if (candidates.length !== 1) return { ok: false, action: 'ambiguous' };
    reservation = stopKey(candidates[0]);
    record('change', { stop: { ...reservation } });
    return { ok: true, action: 'change', stop: { ...reservation } };
  }

  function arrive(nextTrip, stop) {
    if (nextTrip !== trip || phase !== 'riding' || !reservation) return { ok: false, action: 'ignored' };
    const actual = stopKey(stop);
    if (!actual || !sameVisit(reservation, actual)) return { ok: false, action: 'ignored' };
    const result = { ok: true, action: 'alight', stop: { ...reservation }, at: now() };
    lastArrival = result;
    arrivalHistory = [...arrivalHistory, { ...result, stop: { ...result.stop } }].slice(-24);
    record('alight', { stop: { ...result.stop } });
    reservation = null;
    phase = 'alighted';
    return result;
  }

  function reboard(nextTrip) {
    if (!nextTrip || typeof nextTrip !== 'object') return { ok: false, action: 'invalid' };
    if (phase === 'riding' && trip === nextTrip) return { ok: true, action: 'noop' };
    trip = nextTrip;
    phase = 'riding';
    reservation = null;
    reboardCount++;
    record('reboard', { trip: tripKey(nextTrip), count: reboardCount });
    return { ok: true, action: 'reboard', count: reboardCount };
  }

  function end(nextTrip) {
    if (nextTrip && nextTrip !== trip) return false;
    trip = null;
    phase = 'off';
    reservation = null;
    return true;
  }

  function snapshot() {
    return {
      version: 2,
      trip: tripKey(trip),
      phase,
      reservation: reservation ? { ...reservation } : null,
      lastArrival: lastArrival ? { ...lastArrival, stop: { ...lastArrival.stop } } : null,
      arrivalHistory: arrivalHistory.map(item => ({ ...item, stop: { ...item.stop } })),
      events: eventLog.map(item => ({ ...item, stop: item.stop ? { ...item.stop } : undefined })),
      reboardCount,
    };
  }

  function restore(nextTrip, stops, saved) {
    if (!nextTrip || !saved || !Array.isArray(stops)) return { ok: false, action: 'invalid' };
    if (saved.trip != null && saved.trip !== tripKey(nextTrip)) return { ok: false, action: 'different-trip' };
    trip = nextTrip;
    phase = saved.phase === 'alighted' ? 'alighted' : 'riding';
    reservation = null;
    lastArrival = saved.lastArrival || null;
    arrivalHistory = Array.isArray(saved.arrivalHistory)
      ? saved.arrivalHistory.filter(item => item && item.stop).slice(-24).map(item => ({ ...item, stop: { ...item.stop } }))
      : (lastArrival ? [{ ...lastArrival, stop: { ...lastArrival.stop } }] : []);
    eventLog = Array.isArray(saved.events) ? saved.events.filter(item => item && item.action).slice(-48).map(item => ({ ...item, stop: item.stop ? { ...item.stop } : undefined })) : [];
    eventSeq = eventLog.reduce((max, item) => Math.max(max, Number.isInteger(item.id) ? item.id : max), 0);
    reboardCount = Number.isInteger(saved.reboardCount) && saved.reboardCount >= 0 ? saved.reboardCount : 0;
    record('restore', { phase, reserved: !!reservation });
    if (phase === 'alighted') return { ok: true, action: 'restore', reserved: false, alighted: true };
    if (saved.reservation) {
      const matches = stops.filter(stop => sameVisit(saved.reservation, stopKey(stop)));
      if (matches.length !== 1) {
        trip = null;
        phase = 'off';
        return { ok: false, action: 'ambiguous' };
      }
      reservation = stopKey(matches[0]);
    }
    return { ok: true, action: 'restore', reserved: !!reservation };
  }

  function replan(nextTrip, stops) {
    if (nextTrip !== trip || phase !== 'riding' || !reservation || !Array.isArray(stops)) return false;
    const matches = stops.filter(stop => sameVisit(reservation, stopKey(stop)));
    if (matches.length !== 1) {
      reservation = null;
      record('replan-invalid');
      return false;
    }
    reservation = stopKey(matches[0]);
    record('replan', { stop: { ...reservation } });
    return true;
  }

  return {
    board, reserve, cancel, change, arrive, reboard, end, snapshot, restore, replan,
    current: () => reservation ? { ...reservation } : null,
    arrivals: () => arrivalHistory.map(item => ({ ...item, stop: { ...item.stop } })),
    events: () => eventLog.map(item => ({ ...item, stop: item.stop ? { ...item.stop } : undefined })),
    phase: () => phase,
  };
}
