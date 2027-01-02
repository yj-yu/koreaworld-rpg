#!/usr/bin/env node
// Lays lawn into the terrain cover where public/data/seoul-estate-green.bin lists planted ground of an apartment estate.
// Only plain urban ground (cover 0) becomes estate lawn (32, no sown trees:
// they come from park-planting.js). Heights and every other cover stay. Running it again changes nothing.
//   node scripts/paint-estate-green.mjs [--check]
// Afterwards: node scripts/build-playgrounds.mjs
import fs from 'node:fs';
import path from 'node:path';
import { onPlot } from '../public/lib/imun-range.js';
import { greenAt, readGreen, TILE } from '../public/props-ext/park-planting.js';

const PUBLIC = path.resolve(import.meta.dirname, '../public'), check = process.argv.includes('--check');
// the second list holds the new estates just outside Seoul, which get lawn but no planting
const lists = [path.join(PUBLIC, 'data/seoul-estate-green.bin'), path.join(PUBLIC, '../data/regional-estate-lawn.bin')].map(f => readGreen(Uint8Array.from(fs.readFileSync(f)).buffer));
const { terrain } = JSON.parse(fs.readFileSync(path.join(PUBLIC, 'chunks/manifest.json')));
let tiles = 0, points = 0;
for (const key of terrain.tiles) {
  const [tx, tz] = key.split(',').map(Number);
  const file = path.join(PUBLIC, terrain.template.replace('{tx}', tx).replace('{tz}', tz)), buf = fs.readFileSync(file);
  const cell = buf.readUInt16LE(10), n = buf.readUInt16LE(12), halo = buf.readUInt16LE(14), cover = 16 + n * n * 2;
  let changed = 0;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    if (buf[cover + j * n + i]) continue;
    const x = tx * 1000 + (i - halo) * cell, z = tz * 1000 + (j - halo) * cell, a = Math.floor(x / TILE), b = Math.floor(z / TILE);
    if (onPlot(x, z, x, z)) continue; // these grounds have a plan of their own
    if (!lists.some(l => { const yard = l.get(`e${a},${b}`); return yard && greenAt(yard, x - a * TILE, z - b * TILE); })) continue;
    buf[cover + j * n + i] = 32;
    changed++;
  }
  if (!changed) continue;
  tiles++;
  points += changed;
  if (!check) fs.writeFileSync(file, buf);
}
console.log(`[paint-estate-green] ${points} points of ${tiles} tiles ${check ? 'would become' : 'became'} lawn`);
if (check && tiles) process.exit(1);
