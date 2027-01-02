// A route is transient match state. Store the path behind a piece in
// travel order, excluding the square occupied now. This distinguishes
// D2 from A2 at C and E2 from O14 at O15 even after two back-dos.
// No route is ever persisted to the city record.
export function advanceTrail(piece, n, route) {
  if (route.to === 'OUT') return [];
  const before = piece.trail;
  const trail = before && before.at(-1) === piece.prev
    ? before
    : piece.prev ? [piece.prev] : [];
  if (n < 0) return trail.slice(0, -1);
  return [...trail, piece.pos ?? 'O0', ...route.path.slice(0, -1)];
}

export function arrive(pieces, moving, n, route) {
  const start = moving.pos;
  const trail = advanceTrail(moving, n, route);
  let moved = 0, stacked = 0;
  for (const piece of pieces) {
    if (piece === moving || (start !== null && piece.pos === start)) {
      piece.pos = route.to;
      moved++;
    } else if (route.to !== 'OUT' && piece.pos === route.to) {
      stacked++;
    } else continue;
    // The arriving rider determines the way back for the entire
    // stack. Do not let the token's array index decide at a fork.
    piece.trail = trail;
    piece.prev = trail.at(-1) ?? null;
  }
  return { moved, stacked };
}
