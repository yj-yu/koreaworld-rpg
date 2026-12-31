#!/usr/bin/env node
/**
 * fill-han-parks.mjs: lifts the ground of the Hangang river parks that lay below the water of the river (terrain data only, runtime JS 0 B).
 * Cells and heights: data/han-park-low-ground.json (how they were chosen is written there). Ground that is higher already, water, the levee and
 * the river expressways stay as they are. Baked props that stand on the lifted ground go up with it (bake.json and the bake_{tx}_{tz}.json tiles).
 * Idempotent.
 * Usage: node scripts/fill-han-parks.mjs [--check], afterwards node scripts/build-playgrounds.mjs and the bakes that stand on the ground of the parks
 */
import fs from 'node:fs';
import path from 'node:path';
import { decodeTerrainTile } from '../src/chunk-format.js';
import { hanGround } from './lib/han-ground.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), PUB = path.join(ROOT, 'public'), CHECK = process.argv.includes('--check'), WATER = 3;
const want = new Map(JSON.parse(fs.readFileSync(path.join(ROOT, 'data/han-park-low-ground.json'), 'utf8')).cells.map(([x, z, h]) => [x + ',' + z, Math.round(h * 10)]));
const { terrain } = JSON.parse(fs.readFileSync(path.join(PUB, 'chunks/manifest.json'), 'utf8')), points = new Set(), lifted = []; let tiles = 0;
for (const key of terrain.tiles) {
  const [tx, tz] = key.split(',').map(Number), file = path.join(PUB, terrain.template.replace('{tx}', tx).replace('{tz}', tz)), buf = fs.readFileSync(file);
  const { n, cell, x0, z0 } = decodeTerrainTile(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length)); let any = false;
  for (let q = 0; q < n * n; q++) { // heights in 0.1 m, then the cover; neighbouring tiles share their edge points
    const k = Math.round(x0 + (q % n) * cell) + ',' + Math.round(z0 + Math.floor(q / n) * cell), h = want.get(k);
    if (h === undefined || buf[16 + n * n * 2 + q] === WATER || buf.readInt16LE(16 + q * 2) >= h) continue;
    buf.writeInt16LE(h, 16 + q * 2); points.add(k); any = true;
  }
  if (any) { tiles++; lifted.push([file, buf]); }
}
console.log(`[fill-han-parks] ${points.size} of ${want.size} points on ${tiles} tiles lifted${CHECK ? ' (check)' : ''}`);
if (CHECK) process.exit(points.size ? 1 : 0);
if (points.size) {
  const near = (x, z) => [-1, 0, 1].some(a => [-1, 0, 1].some(b => points.has((Math.round(x / 10) + a) * 10 + ',' + (Math.round(z / 10) + b) * 10)));
  const at = f => path.join(PUB, 'chunks', f), bake = JSON.parse(fs.readFileSync(at('bake.json'), 'utf8')), rows = bake.filter(r => near(r[1], r[3]));
  const before = hanGround(ROOT), was = rows.map(r => before.ground(r[1], r[3])); for (const [file, buf] of lifted) fs.writeFileSync(file, buf);
  const { ground } = hanGround(ROOT), touched = new Map(); let moved = 0;
  rows.forEach((r, i) => { // what stood on the ground before (up to 0.6 m over it: kerbs and rounding) keeps its place on it
    const up = ground(r[1], r[3]) - was[i], off = r[2] - was[i]; if (!(up > .05) || off < -.3 || off > .6) return;
    r[2] = Math.round((r[2] + up) * 10) / 10; moved++; touched.set(Math.floor(r[1] / 1e3) + '_' + Math.floor(r[3] / 1e3), []);
  });
  const bare = r => typeof r.at(-1) === 'string' ? r.slice(0, -1) : r; for (const r of bake) touched.get(Math.floor(r[1] / 1e3) + '_' + Math.floor(r[3] / 1e3))?.push(bare(r));
  if (moved) { fs.writeFileSync(at('bake.json'), JSON.stringify(bake)); for (const [k, list] of touched) fs.writeFileSync(at(`bake_${k}.json`), JSON.stringify(list)); }
  console.log(`[fill-han-parks] ${moved} props went up with the ground`);
}
