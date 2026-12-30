// The map of the ice round the player: distance to the shore of inland water, turned into centimetres of ice. A generator, so that it is worked off in slices.
import { read } from './ice-plan.js';

export const SIZE = 192; // cells
export const CELL = 30; // metres
export const MOST_CM = 50; // brightest value of the map

const { round, min, max, SQRT2 } = Math;

// Each sweep reads only the preceding cell and the preceding row. Count
// from the start of the sweep so neither diagonal wraps at a map edge.
// Missing neighbours are open water, not an artificial shore.
function* distances(wet, n) {
  const d = new Float32Array(n * n);
  for (const step of [1, -1]) {
    let q = step === 1 ? 0 : d.length - 1;
    for (let row = 0; row < n; row++) {
      for (let col = 0; col < n; col++, q += step) {
        if (!wet[q]) continue;
        let best = step === 1 ? 1e4 : d[q];
        if (col) best = min(best, d[q - step] + 1);
        if (row) {
          const prev = q - step * n;
          best = min(best, d[prev] + 1);
          if (col) best = min(best, d[prev - step] + SQRT2);
          if (col + 1 < n) best = min(best, d[prev + step] + SQRT2);
        }
        d[q] = best;
      }
      if ((row & 31) === 31) yield;
    }
  }
  return d;
}

/** Distance in cells to the nearest dry cell, for synchronous callers. */
export function shores(wet, n) {
  const steps = distances(wet, n);
  let turn;
  do turn = steps.next(); while (!turn.done);
  return turn.value;
}

/**
 * cover(x, z): land cover, 3 is water, -1 not known. line: thickness by distance from ice-plan.js.
 * Returns { data, box: [x, z of the first cell, 1 / cell], wet: number of cells with water, most: cm }.
 * The live shader and collision only sample thickness. Keep the RGBA shore
 * channel for analysis, but skip even the thickness buffer on dry land.
 */
export function* iceMap(px, pz, cover, line, data, thicknessOnly = false) {
  const X = (round(px / CELL) - SIZE / 2) * CELL;
  const Z = (round(pz / CELL) - SIZE / 2) * CELL;
  const wet = new Uint8Array(SIZE * SIZE);
  let count = 0;
  for (let j = 0; j < SIZE; j++) {
    for (let i = 0; i < SIZE; i++) {
      const w = cover(X + i * CELL, Z + j * CELL) === 3;
      wet[j * SIZE + i] = w ? 1 : 0;
      count += w;
    }
    if ((j & 7) === 7) yield;
  }
  let most = 0;
  const stride = thicknessOnly ? 1 : 4;
  if (count || !thicknessOnly) data ??= new Uint8Array(SIZE * SIZE * stride);
  if (count) {
    const d = yield* distances(wet, SIZE);
    // Dry cells keep the ice of the bank for interpolation. Compute it
    // once, especially for maps with just a narrow river or small pond.
    const bank = round(min(1, read(line, 0) / MOST_CM) * 255);
    for (let j = 0; j < SIZE; j++) {
      for (let q = j * SIZE; q < (j + 1) * SIZE; q++) {
        if (wet[q]) {
          const cm = read(line, (d[q] - .5) * CELL);
          most = max(most, cm);
          data[q * stride] = round(min(1, cm / MOST_CM) * 255);
          if (!thicknessOnly) data[q * 4 + 1] = min(255, round(d[q] * CELL / 4));
        } else {
          data[q * stride] = bank;
          if (!thicknessOnly) data[q * 4 + 1] = 0;
        }
        if (!thicknessOnly) data[q * 4 + 3] = 255;
      }
      if ((j & 31) === 31 && j + 1 < SIZE) yield;
    }
  }
  return { data, box: [X, Z, 1 / CELL], wet: count, most };
}
