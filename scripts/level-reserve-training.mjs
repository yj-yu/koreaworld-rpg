#!/usr/bin/env node
/**
 * level-reserve-training.mjs, the ground of the reserve forces training site in Naegok-dong, Seocho (heights and cover only, no JS of its own).
 *   The mock town stands on a terrace whose survey points differ by up to 3 m. Its yard is levelled to TOWN.level, the banks round it stay.
 *   Cover: wood in the yard, on the path to it and on the drill ground -> 4, the sandy earth of school grounds (12 is drawn as city paving where it meets grass). Every value here is an estimate made for the game.
 *   Input: public/visit/reserve/grounds/plan.js. Idempotent. Usage: node scripts/level-reserve-training.mjs [--check]
 */
import fs from 'node:fs';
import path from 'node:path';
import { decodeTerrainTile, encodeTerrainTile } from '../src/chunk-format.js';
import { TOWN, DRILL, PATH } from '../public/visit/reserve/grounds/plan.js';

const DIR = path.resolve(import.meta.dirname, '../public/chunks'), CHECK = process.argv.includes('--check'), EARTH = 4, LAWN = 2;
const within = (x, z, r, m) => x > r.x0 - m && x < r.x1 + m && z > r.z0 - m && z < r.z1 + m;
const onPath = (x, z) => PATH.some((q, i) => {
  if (!i) return false;
  const p = PATH[i - 1], dx = q[0] - p[0], dz = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - p[0] - t * dx, z - p[1] - t * dz) < 7;
});
let points = 0;
for (const f of ['height_9_12.bin']) {
  const file = path.join(DIR, f), b = fs.readFileSync(file), t = decodeTerrainTile(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
  let n = 0;
  for (let k = 0; k < t.heights.length; k++) {
    const x = t.x0 + k % t.n * t.cell, z = t.z0 + Math.floor(k / t.n) * t.cell;
    // a triangle of the terrain reaches one step past the yard, so the points round it are levelled too
    if (within(x, z, TOWN, t.cell) && Math.abs(t.heights[k] - TOWN.level) > .02) { t.heights[k] = TOWN.level; n++; }
    if ((within(x, z, TOWN, 4) || within(x, z, DRILL, 4) || onPath(x, z)) && t.cover[k] !== EARTH) { t.cover[k] = EARTH; n++; }
    else if (t.cover[k] === 0 && x > TOWN.x0 - 32 && x < TOWN.x1 + 20 && z > TOWN.z0 - 12 && z < TOWN.z1 + 40) { t.cover[k] = LAWN; n++; } // the bank round the yard is grass, not city paving
  }
  points += n;
  if (n && !CHECK) fs.writeFileSync(file, Buffer.from(encodeTerrainTile(t)));
}
console.log(`[level-reserve-training] ${points} values ${CHECK ? 'off' : 'set'}`);
if (CHECK && points) process.exit(1);
