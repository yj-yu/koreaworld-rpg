import { ground } from './route.js';
import { loadSize, isComplete, preview, ready, pick } from './game.js';

// Evaluate the remaining moves of one trip. An empty vehicle always
// brings back the next number. For a load started by the player a safe
// return still counts, even if some parcels must wait in the yard.
export function suggest(scene, state) {
  if (isComplete(scene, state)) return null;
  const idle = state.cell === ground(state.bay) && !state.cargo.length;
  const queue = [{ state, keys: [] }];
  if (idle) queue.push({ state: preview(scene, state, 'shift').next, keys: ['shift'] });
  let best;
  for (let i = 0; i < queue.length; i++) {
    const node = queue[i], curr = node.state;
    const down = preview(scene, curr, 'unload').next;
    if (down && (down.delivered > state.delivered || !idle)) {
      const transferred = down.delivered - state.delivered;
      const slots = loadSize(scene, curr.cargo);
      const time = down.clock - state.clock;
      const value = (slots + 2 * transferred) / time;
      if (!best || value > best.value) {
        best = { commands: [...node.keys, 'unload'], value, time, transferred };
      }
    }
    for (const item of scene.boxes) {
      if (!ready(curr, item.id)) continue;
      const key = pick(item.id);
      const next = preview(scene, curr, key).next;
      if (!next) continue;
      // If the next item no longer fits, this branch cannot improve an
      // empty truck's handover. Running lifts remain free to drop early.
      if (idle && !next.cargo.includes(state.delivered) &&
          loadSize(scene, next.cargo) + scene.boxes[state.delivered].size > scene.slots) continue;
      queue.push({ state: next, keys: [...node.keys, key] });
    }
  }
  return best;
}

export function plannedTrip(scene, state) {
  const suggestion = suggest(scene, state);
  if (!suggestion) return [];
  const moves = [];
  for (const key of suggestion.commands) {
    const { next, waiting } = preview(scene, state, key);
    moves.push({ key, time: next.clock - state.clock, waiting, at: next.clock });
    state = next;
  }
  return moves;
}
