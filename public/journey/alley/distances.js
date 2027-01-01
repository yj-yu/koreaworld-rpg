import { suspects } from './tracking.js';

// Relax the street by allowing a jump in either weather at no energy
// cost. Keep directions: a long drop does not imply a climb back up.
// Distances count actions, not metres, and never include the interaction
// that takes place at a destination.
function distances(block) {
  const rows = new Map();
  for (const start of block.byId.keys()) {
    const hops = new Map([[start, 0]]);
    rows.set(start, hops);
    for (const [id, n] of hops) {
      for (const [next, move] of block.edges[0].get(id)) {
        if (hops.has(next)) continue;
        if (move.path || block.edges[1].get(id).get(next).path) hops.set(next, n + 1);
      }
    }
  }
  return (a, b) => rows.get(a).get(b) ?? Infinity;
}

const bounds = new WeakMap();
export function remainingStops(block) {
  if (bounds.has(block)) return bounds.get(block);
  const distance = distances(block);
  const tasks = block.post?.letters ?? block.search?.stations ?? block.flood.animals;
  const goal = block.post ? block.guest.at : block.search?.hidden ?? block.flood.boat;
  const full = (1 << tasks.length) - 1;
  const costs = Array.from({ length: full + 1 }, () => new Map());
  // Each recursive transition collects a new clue or passenger. At
  // most five stations are allowed, so this table has <= 32 rows.
  function visit(at, mask) {
    const row = costs[mask];
    if (row.has(at)) return row.get(at);
    const done = block.search ? suspects(block, mask).length === 1 : mask === full;
    let best = done ? distance(at, goal) + 1 : Infinity;
    if (!done) {
      for (const [i, task] of tasks.entries()) {
        const bit = 1 << i;
        if (mask & bit) continue;
        const travel = distance(at, task.at);
        if (travel === Infinity) continue;
        const then = visit(task.at, mask | bit);
        best = Math.min(best, travel + (task.shy ? 2 : 1) + then);
      }
    }
    row.set(at, best);
    return best;
  }
  // Shy passengers can have one call already paid for. Subtracting it
  // even on a route that would lose trust is an optimistic lower bound.
  const bound = state => visit(state.at, state.found) - (state.trust ? 1 : 0);
  bounds.set(block, bound);
  return bound;
}
