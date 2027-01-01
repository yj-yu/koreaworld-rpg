// Ground and water of the running game round the mapped piers and breakwaters, from data/grounds/shore.json.gz (scripts/fetch-grounds-shore.mjs)
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';

const FILE = new URL('../../../../data/grounds/shore.json.gz', import.meta.url);
const SIDE = 100;
const WATER = 3;
const FLAT = 9;

let all = null;
export function readShore() {
  if (all) return all;
  const { step, tiles } = JSON.parse(gunzipSync(readFileSync(FILE)));
  const read = new Map();
  const tile = k => {
    if (read.has(k)) return read.get(k);
    const t = tiles[k];
    if (!t) return read.set(k, null).get(k);
    const [h, c] = [new Float32Array(SIDE * SIDE).fill(NaN), new Uint8Array(SIDE * SIDE).fill(255)];
    let [q, n, last, m, left] = [0, 0, 0, -1, 0];
    for (let i = 0; i < t.at.length; i += 2) {
      q += t.at[i];
      for (let j = 0; j < t.at[i + 1]; j++, q++) {
        h[q] = (last += t.h[n++]) / 10;
        if (!left) left = t.c[2 * ++m + 1];
        c[q] = t.c[2 * m];
        left--;
      }
    }
    return read.set(k, { h, c }).get(k);
  };
  const cell = (i, j, what) => {
    const [tx, tz] = [Math.floor(i / SIDE), Math.floor(j / SIDE)];
    const t = tile(tx + '_' + tz);
    return t ? t[what][(j - tz * SIDE) * SIDE + i - tx * SIDE] : NaN;
  };
  /** Cover as the game has it: that of the nearest point of its grid, NaN or 255 where nothing was read */
  const cover = (x, z) => cell(Math.round(x / step), Math.round(z / step), 'c');
  /** Metres over the sea, between the points of the grid */
  const height = (x, z) => {
    const [u, v] = [x / step, z / step];
    const [i, j] = [Math.floor(u), Math.floor(v)];
    const [a, b] = [u - i, v - j];
    const at = (p, q) => cell(i + p, j + q, 'h');
    return (at(0, 0) * (1 - a) + at(1, 0) * a) * (1 - b) + (at(0, 1) * (1 - a) + at(1, 1) * a) * b;
  };
  return all = { cover, height, wet: (x, z) => cover(x, z) === WATER, flat: (x, z) => cover(x, z) === FLAT };
}
