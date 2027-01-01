import { choices, initial } from './engine.js';
import { pathfinder } from './floor.js';

// Memoise the cheapest continuation at each seating arrangement.
// Each move consumes one event, so there are no cycles. Door choices
// can lead to the same arrangement with different travel times.
export function fastest(scene, origin = initial(scene)) {
  const route = pathfinder();
  const memo = new Map();
  function visit(state) {
    if (state.turn === scene.events.length) return { seconds: 0, commands: [] };
    const key = [state.turn, ...state.places].join(',');
    if (memo.has(key)) return memo.get(key);
    let best = null;
    for (const move of choices(scene, state, route)) {
      const tail = visit(move.next);
      if (!tail) continue;
      const seconds = tail.seconds + move.duration;
      if (!best || seconds < best.seconds) best = { seconds, commands: [move.command, ...tail.commands] };
    }
    memo.set(key, best);
    return best;
  }
  return visit(origin);
}

export function guide(scene, record) {
  for (let index = record.moves.length; index >= 0; index--) {
    const state = index ? record.moves[index - 1].next : initial(scene);
    const best = fastest(scene, state);
    if (best && state.elapsed + best.seconds <= scene.target) {
      return { ...best, undo: record.moves.length - index };
    }
  }
  return null;
}
