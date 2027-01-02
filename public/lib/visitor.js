// A subway round trip can restore the same person and position without
// changing tpFrom. Invalidate pending actions even if the place stays loaded.
const trips = new WeakMap();
// A new destination takes priority over a pending doorway even while
// the phone is still looking up the destination and no trip exists.
export const activityStarts = new WeakMap();
export function interruptVisitors(st) {
  if (st) trips.set(st, (trips.get(st) || 0) + 1);
}

// Pass purchases and earned progress share a single quest record.
// Keep the critical section synchronous, before any animation or travel.
export function withPassLock(write) {
  const locks = globalThis.navigator?.locks;
  return locks?.request ? locks.request('koop-day-pass', write) : write();
}

export function playerId(g) {
  return (typeof g.npc === 'function' ? g.npc() : g.npc)?.life?.n?.uuid;
}

// Completed rewards survive travel but must not follow a switch of bodies.
export function samePlayer(ctx) {
  const g = ctx.G(), state = g.st;
  const id = playerId(g);
  return () => ctx.G() === g && g.st === state && playerId(g) === id;
}

// An E-key candidate can live longer than a character, a teleport or a payment dialog.
export function visitor(ctx) {
  const st = ctx.st ?? ctx.G().st, from = st.tpFrom, trip = trips.get(st), owns = samePlayer(ctx);
  return () => !ctx.signal?.aborted && !st.metro && trips.get(st) === trip && owns() && (ctx.st ?? ctx.G().st) === st && st.tpFrom === from;
}

// A walk-up ticket has no activityTrip. Both the city scan and the
// action picker must still guard the gap after accepting its offer.
export function visitOffer(c) {
  return !!(c && (c.activity || c.placeId || c.board || c.kind === 'ride' || c.rideGate));
}
