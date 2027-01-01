// A subway round trip can restore the same person and position without
// changing tpFrom. Invalidate pending actions even if the place stays loaded.
const trips = new WeakMap();
export function interruptVisitors(st) {
  if (st) trips.set(st, (trips.get(st) || 0) + 1);
}

// Completed rewards survive travel but must not follow a switch of bodies.
export function samePlayer(ctx) {
  const g = ctx.G(), state = g.st;
  const who = () => (typeof g.npc === 'function' ? g.npc() : g.npc)?.life?.n?.uuid;
  const id = who();
  return () => ctx.G() === g && g.st === state && who() === id;
}

// An E-key candidate can live longer than a character, a teleport or a payment dialog.
export function visitor(ctx) {
  const st = ctx.st ?? ctx.G().st, from = st.tpFrom, trip = trips.get(st), owns = samePlayer(ctx);
  return () => !ctx.signal?.aborted && !st.metro && trips.get(st) === trip && owns() && (ctx.st ?? ctx.G().st) === st && st.tpFrom === from;
}
