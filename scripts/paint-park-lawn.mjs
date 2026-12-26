#!/usr/bin/env node
/**
 * paint-park-lawn.mjs, lawn instead of farmland inside Seoul's parks (cover bytes only, runtime JS 0 B).
 *
 * The satellite land cover reads mown river meadows as cropland (cover 11). In a park that colour
 * makes the terrain shader draw a leaf-covered forest floor. Points of cover 11 inside a park
 * outline become lawn without sown trees (32). Heights and every other cover stay.
 *
 * Usage: node scripts/paint-park-lawn.mjs [--check], afterwards node scripts/build-playgrounds.mjs --dir public/chunks and build-han-park-trees.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { decodeTerrainTile } from '../src/chunk-format.js';

const PUB = path.resolve(import.meta.dirname, '../public'), CHECK = process.argv.includes('--check');
const FIELD = 11, LAWN = 32;
const read = name => JSON.parse(fs.readFileSync(path.join(PUB, name), 'utf8'));
const { terrain, origin: O } = read('chunks/manifest.json');

// Outlines in metres: river parks (rings of lat, lon with holes) and the small parks (one ring of x, z).
const parks = [];
for (const { o } of read('data/han-parks.json').parks) parks.push(o.map(r => r.map((v, i) => i % 2 ? (O.lat - r[i - 1]) * O.kz : (r[i + 1] - O.lon) * O.kx)));
for (const [, , ring] of read('data/seoul-small-parks.json').p) parks.push([ring]);

// Baengma island at Singok weir: open grass in the satellite picture, no park and no field. Outline read off the picture by eye.
parks.push([[-16889, -4982, -16845, -5035, -16789, -5046, -16712, -5010, -16578, -4957, -16492, -4896, -16467, -4854, -16592, -4671, -16662, -4682, -16778, -4754, -16806, -4796, -16856, -4887]]);

const inside = (rings, x, z) => {
  let hit = false;
  for (const r of rings) for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
    if ((r[i + 1] > z) !== (r[j + 1] > z) && x < (r[j] - r[i]) * (z - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) hit = !hit;
  }
  return hit;
};
const boxed = parks.map(rings => {
  let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
  for (const r of rings) for (let i = 0; i < r.length; i += 2) { x0 = Math.min(x0, r[i]); x1 = Math.max(x1, r[i]); z0 = Math.min(z0, r[i + 1]); z1 = Math.max(z1, r[i + 1]); }
  return { rings, x0, z0, x1, z1 };
});

let tiles = 0;
const done = new Set();
for (const key of terrain.tiles) {
  const [tx, tz] = key.split(',').map(Number);
  const file = path.join(PUB, terrain.template.replace('{tx}', tx).replace('{tz}', tz)), buf = fs.readFileSync(file);
  const { n, cell, x0, z0, cover } = decodeTerrainTile(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length));
  const size = (n - 1) * cell, near = boxed.filter(b => b.x1 >= x0 && b.x0 <= x0 + size && b.z1 >= z0 && b.z0 <= z0 + size);
  if (!near.length) continue;
  const at = 16 + n * n * 2;
  let changed = false;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    if (cover[j * n + i] !== FIELD) continue;
    const x = x0 + i * cell, z = z0 + j * cell;
    if (!near.some(b => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && inside(b.rings, x, z))) continue;
    buf[at + j * n + i] = LAWN; done.add(x + ',' + z); changed = true;
  }
  if (!changed) continue;
  tiles++;
  if (!CHECK) fs.writeFileSync(file, buf);
}
console.log(`[paint-park-lawn] ${tiles} tiles, ${done.size} points of farmland to lawn` + (CHECK ? ' (check)' : ''));
if (CHECK && done.size) process.exit(1);
