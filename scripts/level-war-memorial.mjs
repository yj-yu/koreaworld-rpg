#!/usr/bin/env node
/**
 * level-war-memorial.mjs, even ground under the forecourt and the round plaza of the War Memorial (heights only, runtime JS 0 B).
 *   The 10 m elevation data has humps of up to .8 m there, which stood through the paving, and falls 5 m under the east lawn.
 *   Really the lawns and the plaza lie on one level in front of the hall, and the bank falls to the ponds outside them (satellite picture).
 *   Input: place, turn and plaza of the model (heroLandmarks, WAR_MEMORIAL_SPEC). Idempotent.
 * Usage: node scripts/level-war-memorial.mjs [--check]
 *   Then resnap-baked-ground --from=<rev before>, build-playgrounds --dir public/chunks. estimated: the level is the model's ground floor.
 */
import fs from 'node:fs';
import path from 'node:path';
import { decodeTerrainTile, encodeTerrainTile } from '../src/chunk-format.js';

const ROOT = path.resolve(import.meta.dirname, '..'), CHECK = process.argv.includes('--check');
const read = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const { origin: O } = read('public/chunks/manifest.json'), world = read('public/data/world-static.json');
const { ry, plaza } = read('public/data/landmarks-meta.json').specs.WAR_MEMORIAL_SPEC;
const site = world.heroLandmarks.find(l => l.id === 'war-memorial'), X = (site.lon - O.lon) * O.kx, Z = (O.lat - site.lat) * O.kz;
const c = Math.cos(ry), s = Math.sin(ry), level = world.landmarkDemY['war-memorial'];
/** true where the paving or the lawn lies, in world metres */
const paved = (x, z) => {
  const lx = (x - X) * c - (z - Z) * s, lz = (x - X) * s + (z - Z) * c;
  return Math.abs(lx) < 62 && lz > 2 && lz < 58 || Math.hypot(lx, lz - plaza.z) < plaza.r - 5;
};

const DIR = path.join(ROOT, 'public/chunks');
let points = 0;
for (const f of fs.readdirSync(DIR).filter(f => /^height_-?\d+_-?\d+\.bin$/.test(f))) {
  const b = fs.readFileSync(path.join(DIR, f)), t = decodeTerrainTile(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), side = (t.n - 1) * t.cell;
  if (Math.abs(t.x0 + side / 2 - X) > side / 2 + 150 || Math.abs(t.z0 + side / 2 - Z) > side / 2 + 150) continue;
  let n = 0;
  for (let k = 0; k < t.heights.length; k++) {
    if (Math.abs(t.heights[k] - level) < .02 || !paved(t.x0 + k % t.n * t.cell, t.z0 + Math.floor(k / t.n) * t.cell)) continue;
    t.heights[k] = level; n++;
  }
  points += n;
  if (n && !CHECK) fs.writeFileSync(path.join(DIR, f), Buffer.from(encodeTerrainTile(t)));
}
console.log(`[level-war-memorial] ${points} points ${CHECK ? 'off the level' : 'levelled'}`);
if (CHECK && points) process.exit(1);
