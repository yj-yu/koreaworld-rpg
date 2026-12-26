// The map of the ice round the player: distance to the shore of inland water, turned into centimetres of ice. A generator, so that it is worked off in slices.
import { read } from './ice-plan.js';

export const SIZE = 192; // cells
export const CELL = 30; // metres
export const MOST_CM = 50; // brightest value of the map

const { round, min, max, SQRT2 } = Math;

/** Distance in cells of every wet cell to the nearest dry one, in two sweeps. Cells outside the map count as wet: a lake may go on there */
export function shores(wet, n) {
  const d = new Float32Array(n * n);
  for (let q = 0; q < d.length; q++) d[q] = wet[q] ? 1e4 : 0;
  const take = (q, i, j, di, dj, w) => {
    const [a, b] = [i + di, j + dj];
    if (a >= 0 && b >= 0 && a < n && b < n) d[q] = min(d[q], d[b * n + a] + w);
  };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const q = j * n + i;
    if (d[q]) for (const [a, b, w] of [[-1, 0, 1], [0, -1, 1], [-1, -1, SQRT2], [1, -1, SQRT2]]) take(q, i, j, a, b, w);
  }
  for (let j = n - 1; j >= 0; j--) for (let i = n - 1; i >= 0; i--) {
    const q = j * n + i;
    if (d[q]) for (const [a, b, w] of [[1, 0, 1], [0, 1, 1], [1, 1, SQRT2], [-1, 1, SQRT2]]) take(q, i, j, a, b, w);
  }
  return d;
}

/**
 * cover(x, z): land cover, 3 is water, -1 not known. line: thickness by distance from ice-plan.js.
 * Returns { data, box: [x, z of the first cell, 1 / cell], wet: number of cells with water, most: cm }
 */
export function* iceMap(px, pz, cover, line, data = new Uint8Array(SIZE * SIZE * 4)) {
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
  if (count) {
    const d = shores(wet, SIZE);
    yield;
    for (let q = 0; q < d.length; q++) {
      // dry cells keep the ice of the bank, so that it runs right up to the shore between two cells
      const cm = read(line, max(0, d[q] - .5) * CELL);
      if (wet[q]) most = max(most, cm);
      data[q * 4] = round(min(1, cm / MOST_CM) * 255);
      data[q * 4 + 1] = min(255, round(d[q] * CELL / 4));
      data[q * 4 + 3] = 255;
    }
  }
  return { data, box: [X, Z, 1 / CELL], wet: count, most };
}
