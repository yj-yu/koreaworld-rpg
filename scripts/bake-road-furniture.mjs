#!/usr/bin/env node
// Stop signs, height bars, parking entrances and speed humps outside Seoul: data/road-furniture/points.json
// (OpenStreetMap contributors, ODbL-1.0) -> public/data/road-furniture/index.json and <gx>_<gz>.bin, 16 km tiles
// (format: public/props-ext/road-furniture-core.js). Read by public/props-ext/road-furniture.js near the player, never in Seoul.
// The points come from: node scripts/road-furniture/fetch.mjs && node scripts/road-furniture/points.mjs
// Use: node scripts/bake-road-furniture.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { KINDS, encodeTile, tileOf } from '../public/props-ext/road-furniture-core.js';
import { releaseCare } from './road-furniture/care.mjs';
import { pointProblems } from './road-furniture/schema.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), OUT = path.join(ROOT, 'public/data/road-furniture');
const src = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/road-furniture/points.json'), 'utf8'));
const bad = pointProblems(src);
if (bad.length) { console.error(bad.slice(0, 20).join('\n')); process.exit(1); }

const tiles = new Map();
for (const k of KINDS) for (const row of src.points[k]) { const id = tileOf(row[0], row[1]); (tiles.get(id) || tiles.set(id, {}).get(id))[k] ||= []; tiles.get(id)[k].push(row); }
const care = releaseCare(src.points);
for (const row of care) {
  const id = tileOf(row[0], row[1]);
  if (!tiles.has(id)) tiles.set(id, {});
  (tiles.get(id).care ||= []).push(row);
}
const ids = [...tiles.keys()].sort();
const index = { source: `${src.source}. Points: data/road-furniture/points.json`, license: src.license, osmBase: src.osmBase, kinds: KINDS, count: src.kept, estimated: 'the side a stop or parking sign faces, and all shapes and sizes', care: { source: 15034532, count: care.length }, tiles: ids };
const want = new Map([['index.json', Buffer.from(JSON.stringify(index) + '\n')], ...ids.map(id => [id + '.bin', Buffer.from(encodeTile(id, tiles.get(id)))])]);
const have = fs.existsSync(OUT) ? fs.readdirSync(OUT) : [], extra = have.filter(f => !want.has(f));

if (process.argv.includes('--check')) {
  const stale = [...want].filter(([f, b]) => !have.includes(f) || !fs.readFileSync(path.join(OUT, f)).equals(b)).map(([f]) => f);
  if (stale.length || extra.length) { console.error(`[road-furniture] stale ${stale.length}, extra ${extra.length}: ${[...stale, ...extra].slice(0, 5).join(' ')}`); process.exit(1); }
  console.log(`[road-furniture] ${ids.length} tiles: up to date`);
} else {
  fs.mkdirSync(OUT, { recursive: true });
  for (const f of extra) fs.rmSync(path.join(OUT, f));
  for (const [f, b] of want) fs.writeFileSync(path.join(OUT, f), b);
  const sizes = [...want.values()].map(b => b.length);
  console.log(`[road-furniture] ${ids.length} tiles, ${sizes.reduce((a, b) => a + b)} B, largest tile ${Math.max(...sizes.slice(1))} B, index ${sizes[0]} B`);
}
