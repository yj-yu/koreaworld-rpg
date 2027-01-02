import { repeats } from '../blueprint.js';
import { deltas, x, y } from './course.js';

// Stamp every crossed tile back onto its original rod and band. The
// direction and stage of the journey determine the depth of the cut.
export function imprint(game, moves) {
  const state = game.trace(moves);
  if (!state?.done) return null;
  return carve(game, moves.map((dir, i) => ({
    dir, cell: state.frames[i].cell, phase: state.frames[i].phase, end: state.frames[i + 1].cell,
  })));
}

export function carve(game, tracks) {
  const layers = game.bands.map(strip => Array.from(strip, Number));
  const track = new Set();
  tracks.forEach(({ cell, end, phase, dir }) => {
    if (!deltas[dir] || (end - cell) / deltas[dir] < 1 || (end - cell) % deltas[dir] ||
        !Number.isInteger(end) || end < 0 || end >= 48 || !Number.isInteger(cell) || cell < 0 || cell >= 48) {
      throw Error('Invalid bead track');
    }
    for (let i = cell; i !== end;) {
      i += deltas[dir];
      track.add(i);
      const row = y(i) < 3 ? y(i) : 5 - y(i);
      layers[row][x(i)] = (layers[row][x(i)] + 1 + (dir + phase) % 3) % 4;
    }
  });
  let seams = 0;
  const bands = layers.map(strip => {
    if (repeats(strip.join(''))) {
      strip[7] = (strip[7] + 1) % 4;
      seams++;
    }
    return strip.join('');
  });
  return { bands, seams, tiles: track.size };
}
