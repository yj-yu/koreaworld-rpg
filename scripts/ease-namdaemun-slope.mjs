#!/usr/bin/env node
/**
 * ease-namdaemun-slope.mjs: even ground under the covered street of Namdaemun market and the alleys beside it (heights only, runtime JS 0 B).
 *   The 10 m elevation data dips by 2 m in the middle of the market and then climbs 9 m within 60 m, up to 3 m from one node to the next.
 *   Road view of June 2026 inside the street shows hardly any slope, and the free surface model Copernicus GLO-30 shows no such climb.
 *   The nodes inside AREA take the calmest surface that meets the untouched nodes round it (each the mean of its four neighbours), so
 *   nothing tears at the edge and a second run changes nothing. The street still climbs about 4 in 100, because the ground of the
 *   whole district south of it stands higher in the data. estimated: these heights follow no survey.
 * Usage: node scripts/ease-namdaemun-slope.mjs [--check]
 *   Then resnap-baked-ground --from=<rev before>.
 */
import fs from 'node:fs';
import path from 'node:path';
import { decodeTerrainTile, encodeTerrainTile } from '../src/chunk-format.js';

const DIR = path.resolve(import.meta.dirname, '../public/chunks'), CHECK = process.argv.includes('--check'), CELL = 10;
const AREA = { x0: -120, x1: 40, z0: 710, z1: 930 }; // world metres, the rim itself stays as it is
const nx = (AREA.x1 - AREA.x0) / CELL + 1, nz = (AREA.z1 - AREA.z0) / CELL + 1, tiles = [], H = new Float64Array(nx * nz).fill(NaN);
const at = (t, k) => [(t.x0 + k % t.n * CELL - AREA.x0) / CELL, (t.z0 + Math.floor(k / t.n) * CELL - AREA.z0) / CELL];
for (const f of fs.readdirSync(DIR).filter(f => /^height_-?[01]_-?[01]\.bin$/.test(f))) {
  const b = fs.readFileSync(path.join(DIR, f)), t = decodeTerrainTile(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); let hit = false;
  for (let k = 0; k < t.heights.length; k++) { const [i, j] = at(t, k); if (i >= 0 && j >= 0 && i < nx && j < nz) { H[j * nx + i] = t.heights[k]; hit = true; } }
  if (hit) tiles.push([f, t]);
}
if (H.some(Number.isNaN)) throw new Error('height tiles are missing');
for (let step = 1, n = 0; step > 1e-6 && n < 2e4; n++) {
  step = 0;
  for (let j = 1; j < nz - 1; j++) for (let i = 1; i < nx - 1; i++) { const q = j * nx + i, d = (H[q - 1] + H[q + 1] + H[q - nx] + H[q + nx]) / 4 - H[q]; H[q] += d; step = Math.max(step, Math.abs(d)); }
}
let points = 0, most = 0;
for (const [f, t] of tiles) {
  let n = 0;
  for (let k = 0; k < t.heights.length; k++) {
    const [i, j] = at(t, k); if (i < 1 || j < 1 || i > nx - 2 || j > nz - 2) continue;
    const d = Math.abs(t.heights[k] - H[j * nx + i]); if (d < .06) continue; // tiles keep steps of 0.1 m
    t.heights[k] = H[j * nx + i]; n++; most = Math.max(most, d);
  }
  points += n;
  if (n && !CHECK) fs.writeFileSync(path.join(DIR, f), Buffer.from(encodeTerrainTile(t)));
}
console.log(`[ease-namdaemun-slope] ${points} points ${CHECK ? 'off the even ground' : 'eased'}, at most ${most.toFixed(1)} m`);
if (CHECK && points) process.exit(1);
