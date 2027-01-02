// Recovery coordinator for a reservation that becomes unreachable after a route
// shortens, terminates, or the player is dropped at the wrong loop visit.
// It deliberately has no DOM or traffic dependency so the ride UI and save adapter
// can share exactly the same transitions.
function key(stop) {
  if (!stop || typeof stop !== 'object') return null;
  return {
    name: String(stop.name || stop.raw || '목적지'),
    raw: stop.raw ?? null,
    at: Number.isFinite(stop.at) ? stop.at : null,
    index: Number.isInteger(stop.index) ? stop.index : null,
    next: !!stop.next,
  };
}
function same(a, b) {
  if (!a || !b) return false;
  if (a.next || b.next) return !!a.next && !!b.next;
  if (Number.isInteger(a.index) && Number.isInteger(b.index)) return a.index === b.index;
  return a.raw === b.raw && a.at === b.at && a.name === b.name;
}

export function createBusJourneyRecovery({ now = () => Date.now() } = {}) {
  let phase = 'idle';
  let trip = null;
  let target = null;
  let actual = null;
  let reason = null;
  let choice = null;
  let walk = null;
  let reboardCount = 0;

  function reserve(nextTrip, stop) {
    if (!nextTrip || !stop) return { ok: false, action: 'invalid' };
    trip = nextTrip; target = key(stop); actual = null; reason = null;
    choice = null; walk = null; phase = target ? 'reserved' : 'idle';
    return target ? { ok: true, action: 'reserve', target: { ...target } } : { ok: false, action: 'invalid' };
  }
  function change(nextTrip, stop) {
    if (nextTrip !== trip || !target || !stop) return { ok: false, action: 'ignored' };
    const next = key(stop);
    if (!next) return { ok: false, action: 'invalid' };
    target = next; choice = null; walk = null; phase = 'reserved';
    return { ok: true, action: 'change', target: { ...target } };
  }
  function cancel(nextTrip) {
    if (nextTrip && nextTrip !== trip) return false;
    phase = 'idle'; trip = null; target = actual = null; reason = choice = walk = null;
    return true;
  }
  // Called when the reserved directed visit is no longer reachable. This is the
  // important branch for terminal/shortened routes: never silently discard the
  // player's destination.
  function interrupted(nextTrip, where, why = 'route-ended') {
    if (nextTrip && trip && nextTrip !== trip) return { ok: false, action: 'different-trip' };
    if (!target) return { ok: false, action: 'no-target' };
    actual = key(where) || actual || { name: '현재 정류장', raw: null, at: null, index: null, next: false };
    reason = String(why);
    choice = null; walk = null; phase = 'recovery';
    return { ok: true, action: 'recover', reason, actual: { ...actual }, target: { ...target } };
  }
  function choose(mode, route = null) {
    if (phase !== 'recovery') return { ok: false, action: 'not-recovering' };
    if (mode !== 'walk' && mode !== 'reboard') return { ok: false, action: 'invalid-choice' };
    choice = mode;
    if (mode === 'walk') {
      phase = 'walking'; walk = { startedAt: now(), from: actual ? { ...actual } : null, to: { ...target }, progress: 0 };
      return { ok: true, action: 'walk', walk: { ...walk, to: { ...walk.to } } };
    }
    phase = 'awaiting-reboard';
    return { ok: true, action: 'await-reboard', route: route || null, target: { ...target } };
  }
  function advanceWalk(progress = 0) {
    if (phase !== 'walking') return { ok: false, action: 'not-walking' };
    const p = Math.max(0, Math.min(1, Number(progress) || 0));
    walk = { ...walk, progress: p, updatedAt: now() };
    if (p >= 1) { phase = 'completed'; return { ok: true, action: 'arrive-by-walk', target: { ...target } }; }
    return { ok: true, action: 'walk-progress', progress: p };
  }
  function reboard(nextTrip, boardingStop = null) {
    if (phase !== 'awaiting-reboard' || !nextTrip) return { ok: false, action: 'not-awaiting-reboard' };
    trip = nextTrip; actual = key(boardingStop) || actual; reboardCount++;
    phase = 'reserved'; choice = null;
    return { ok: true, action: 'reboard', count: reboardCount, target: { ...target } };
  }
  function arrive(nextTrip, stop) {
    if (nextTrip !== trip || !target || !same(target, key(stop))) return { ok: false, action: 'ignored' };
    actual = key(stop); phase = 'completed'; choice = 'bus';
    return { ok: true, action: 'arrive-by-bus', at: now(), target: { ...target } };
  }
  function snapshot() {
    return { version: 1, phase, trip: trip?.spawn ?? trip?.id ?? null, target: target ? { ...target } : null,
      actual: actual ? { ...actual } : null, reason, choice, walk: walk ? { ...walk, from: walk.from && { ...walk.from }, to: walk.to && { ...walk.to } } : null, reboardCount };
  }
  function restore(nextTrip, saved) {
    if (!nextTrip || !saved || typeof saved !== 'object') return { ok: false, action: 'invalid' };
    const id = nextTrip.spawn ?? nextTrip.id ?? null;
    if (saved.trip != null && saved.trip !== id) return { ok: false, action: 'different-trip' };
    trip = nextTrip; target = key(saved.target); actual = key(saved.actual); reason = saved.reason || null;
    choice = saved.choice || null; walk = saved.walk || null;
    reboardCount = Number.isInteger(saved.reboardCount) && saved.reboardCount >= 0 ? saved.reboardCount : 0;
    phase = ['reserved','recovery','walking','awaiting-reboard','completed'].includes(saved.phase) ? saved.phase : (target ? 'reserved' : 'idle');
    return { ok: true, action: 'restore', phase, target: target ? { ...target } : null };
  }
  return { reserve, change, cancel, interrupted, choose, advanceWalk, reboard, arrive, snapshot, restore,
    phase: () => phase, target: () => target ? { ...target } : null, current: () => ({ phase, reason, choice, reboardCount }) };
}
