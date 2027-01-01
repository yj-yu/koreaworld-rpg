#!/usr/bin/env node
// Writes [[tile x, tile z, direction], ...] as JSON for 250 m tiles: the direction of most wall metres of the buildings from
// 20 m up, modulo 90 degrees, as 0 to 255. Used by scripts/build-estate-green.py, so that beds lie along the slabs.
// Usage: node scripts/lib/estate-walls.mjs out.json
import fs from 'node:fs';
import path from 'node:path';
import { decodeChunk } from '../../src/chunk-format.js';

const DIR = path.resolve(import.meta.dirname, '../../public/chunks'), TILE = 250, BINS = 45, tiles = new Map();
for (const f of fs.readdirSync(DIR).filter(f => /^c_-?\d+_-?\d+\.bin$/.test(f))) {
  const buf = fs.readFileSync(path.join(DIR, f));
  for (const { pts, h } of decodeChunk(Uint8Array.from(buf).buffer).buildings) {
    if (h < 20) continue;
    const key = Math.floor(pts[0] / TILE) + ',' + Math.floor(pts[1] / TILE);
    if (!tiles.has(key)) tiles.set(key, new Float64Array(BINS));
    for (let i = 0; i < pts.length; i += 2) {
      const dx = pts[(i + 2) % pts.length] - pts[i], dz = pts[(i + 3) % pts.length] - pts[i + 1];
      const turn = (Math.atan2(dz, dx) / (Math.PI / 2) + 4) % 1;
      tiles.get(key)[Math.floor(turn * BINS) % BINS] += Math.hypot(dx, dz);
    }
  }
}
const best = bins => {
  const sum = i => bins[(i + BINS - 1) % BINS] + bins[i] + bins[(i + 1) % BINS];
  let top = 0;
  for (let i = 1; i < BINS; i++) if (sum(i) > sum(top)) top = i;
  return Math.round((top + .5) / BINS * 255);
};
fs.writeFileSync(process.argv[2], JSON.stringify([...tiles].map(([key, bins]) => [...key.split(',').map(Number), best(bins)])));
