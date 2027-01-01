import { adjacent, directions, shortest, transition } from './route.js';

// Re-evaluate the actual walk, not a geometric shortcut. Arriving earlier at
// a red light can absorb an apparent detour. Attribute only irreversible time
// losses: the change in best achievable finish time after taking each step.
export function analyse(path) {
  if (!path.complete()) return null;
  const { trail, map, options } = path;
  const moves = [];
  let bound = path.best;
  let largest = null;
  let stairs = 0;
  let previous = trail[0];
  for (let i = 1; i < trail.length; i++) {
    const step = trail[i];
    const dir = directions.findIndex((_, d) => adjacent(previous.index, d) === step.index);
    const onward = shortest(map, step, options);
    const loss = onward.elapsed - bound;
    const move = { dir, loss, from: i - 1, seen: step.seen, elapsed: step.elapsed, wait: step.wait };
    if (loss > 0 && (!largest || loss > largest.loss)) largest = move;
    if (map.tiles[step.index] === ':') stairs++;
    moves.push(move);
    bound = onward.elapsed;
    previous = step;
  }
  return {
    moves, largest, stairs,
    total: previous.elapsed,
    lost: previous.elapsed - path.best,
    waiting: path.wait(),
  };
}

// Compare the identical route at every possible signal offset. The fastest
// route is recomputed for each offset because a different fork may now win.
export function compareSignals(path, moves) {
  return [0, 1, 2, 3].map(phase => {
    const options = { ...path.options, phase };
    const start = path.trail[0];
    const best = shortest(path.map, start, options);
    let state = start;
    let wait = 0;
    for (const move of moves) {
      state = transition(path.map, state, move.dir, options);
      wait += state.wait;
    }
    return { phase, elapsed: state.elapsed, wait, best: best.elapsed };
  });
}

// Branching at a fork retains the original signal and assistance count.
export function retryFrom(path, cursor) {
  if (!Number.isInteger(cursor) || cursor < 0 || cursor >= path.trail.length - 1) return false;
  while (path.trail.length > cursor + 1) path.undo();
  return true;
}
