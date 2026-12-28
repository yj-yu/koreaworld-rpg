// Writes ground classes into public/korea/sg_*.bin, the 10 m ground of the game outside Seoul (format: scripts/build-korea-school-grounds.py).
// Points on roads, rails and buildings stay as they are, and so do classes that the painter does not name.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { isFree } from './clear.mjs';

const ROOT = path.resolve(import.meta.dirname, '../../..');
const N = 1600;
const MACRO = 16000;
const MAGIC = 0x47534b53;
export const CELL = 10;

/** f(i, j) for the points x = 10 i, z = 10 j of the ground in the box of an outline and margin metres round it */
export function eachPoint(P, margin, f) {
  const [xs, zs] = [0, 1].map(k => P.map(p => p[k]));
  const [i1, j1] = [xs, zs].map(a => Math.floor((Math.max(...a) + margin) / CELL));
  for (let i = Math.ceil((Math.min(...xs) - margin) / CELL); i <= i1; i++) {
    for (let j = Math.ceil((Math.min(...zs) - margin) / CELL); j <= j1; j++) f(i, j);
  }
}

/**
 * points: Map 'i,j' -> class. over(class, i, j): the set of classes that it may replace there. check: only count.
 * Answers { counts: { class: points that may have it }, changed, 'something else', taken, missing, tiles }
 */
export function paintGround(points, over, { check = false } = {}) {
  const tiles = new Map();
  const out = { counts: {}, changed: 0, 'something else': 0, taken: 0, missing: 0 };
  const tile = k => {
    if (!tiles.has(k)) {
      const file = path.join(ROOT, `public/korea/sg_${k}.bin`);
      const bytes = fs.existsSync(file) ? zlib.inflateRawSync(fs.readFileSync(file)) : null;
      if (bytes && (bytes.readUInt32LE(0) !== MAGIC || bytes.length !== 8 + N * N)) throw Error(file);
      tiles.set(k, { file, bytes, changed: false });
    }
    return tiles.get(k);
  };
  for (const [k, v] of points) {
    const [i, j] = k.split(',').map(Number);
    const [gx, gz] = [i, j].map(q => Math.floor(q * CELL / MACRO));
    const t = tile(gx + '_' + gz);
    if (!t.bytes) out.missing++;
    else if (!isFree(i * CELL, j * CELL, 0)) out.taken++;
    else {
      const o = 8 + (j - gz * N) * N + i - gx * N;
      const old = t.bytes[o];
      const may = old !== v && over(v, i, j).has(old);
      if (old !== v && !may) out['something else']++;
      else out.counts[v] = (out.counts[v] || 0) + 1;
      if (!may) continue;
      t.bytes[o] = v;
      t.changed = true;
      out.changed++;
    }
  }
  const changed = [...tiles.values()].filter(t => t.changed);
  if (!check) for (const t of changed) fs.writeFileSync(t.file, zlib.deflateRawSync(t.bytes, { level: 9 }));
  return { ...out, tiles: changed.length };
}
