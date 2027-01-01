import { remainingStops } from './distances.js';
import { remaining } from './escort.js';
import { choice, possible } from './day.js';

// Time cannot be collapsed across turns. A sunny pad may cool or become
// available and a pedestrian may move. Within one turn, the cat with the
// most energy has every option that its less rested counterpart has.
function key(state) {
  if (state.exposure !== undefined) return [state.at, state.found, state.exposure].join('/');
  if (state.pump !== undefined) return [state.at, state.found, state.trust, state.pump, state.used].join('/');
  return state.at + '/' + state.found + '/' + state.trust + '/' + (state.kitten ?? '');
}

function unwind(node) {
  const steps = [];
  while (node.prev) {
    steps.push(node.action);
    node = node.prev;
  }
  return steps.reverse();
}

// The suffix of an optimal walk is optimal from the exact same state.
// Only retain one route per street. A rewind, a different energy level,
// or an edited layout can never reuse a hint from another situation.
const routes = new WeakMap();
function signature(state) {
  return state.turn + '/' + state.energy + '/' + key(state);
}

export function trail(block, state) {
  if (state.result) return state.result === 'home' ? [] : null;
  const cached = routes.get(block);
  const offset = cached?.indices.get(signature(state));
  if (offset !== undefined) return cached.steps.slice(offset);
  const steps = solve(block, state);
  if (!steps) return null;
  const indices = new Map();
  for (const [i, action] of steps.entries()) {
    indices.set(signature(state), i);
    state = choice(block, state, action).next;
  }
  routes.set(block, { steps, indices });
  return steps.slice();
}

function solve(block, state) {
  if (state.result) return state.result === 'home' ? [] : null;
  if (block.post || block.flood || block.search) return guided(block, state, remainingStops(block));
  if (block.kitten) {
    const lower = remaining(block);
    // Iterative deepening preserves shortest hints even when a lamp
    // forces a wait, without expanding the full board at every turn.
    for (let limit = state.turn + lower(state); limit <= block.turns; limit++) {
      const path = search(block, state, lower, limit);
      if (path) return path;
    }
    return null;
  }
  return search(block, state);
}

function search(block, state, lower, limit) {
  let front = [{ state, prev: null }];
  while (front.length) {
    const later = new Map();
    for (const node of front) {
      for (const { key: action, next } of possible(block, node.state)) {
        if (next.result === 'home') return unwind({ action, prev: node });
        if (next.result === 'night') continue;
        if (lower && next.turn + lower(next) > limit) continue;
        const id = key(next);
        const known = later.get(id);
        if (known && known.state.energy >= next.energy) continue;
        const branch = { action, state: next, prev: node };
        later.set(id, branch);
      }
    }
    front = [...later.values()];
  }
  return null;
}

// Integer buckets avoid sorting the open set on every move. A later
// discovery of the same state with more energy reopens it, so the search
// also works when waiting for a shy animal changes the lower bound.
function guided(block, state, lower, accept = null) {
  const buckets = Array.from({ length: block.turns + 1 }, () => []);
  const best = new Map();
  let priority = Infinity;
  function push(next, prev, action) {
    if (next.result === 'night' || (next.result && accept && !accept(next))) return;
    const estimate = next.turn + (next.result ? 0 : lower(next));
    if (estimate > block.turns) return;
    const id = next.turn + '/' + key(next) + '/' + (next.result ?? '');
    if (best.get(id) >= next.energy) return;
    best.set(id, next.energy);
    buckets[estimate].push({ id, state: next, prev, action });
    priority = Math.min(priority, estimate);
  }
  push(state, null, null);
  while (priority <= block.turns) {
    const node = buckets[priority].pop();
    if (!node) {
      priority++;
      continue;
    }
    if (node.state.result === 'home') return unwind(node);
    if (best.get(node.id) > node.state.energy) continue;
    for (const move of possible(block, node.state)) push(move.next, node, move.key);
  }
  return null;
}

// Optional relay objectives depend on pump use, clue count or sightings.
// These are all part of the search key, so a qualifying path is never
// pruned in favour of a non-qualifying arrival with more energy.
export function bonusTrail(block, state, accept) {
  if (!block.leg || !(block.post || block.flood || block.search)) return null;
  if (state.result) return state.result === 'home' && accept(state) ? [] : null;
  if (block.post && state.exposure) return null;
  return guided(block, state, remainingStops(block), accept);
}
