#!/usr/bin/env node
// Heights of the ground in and round the mapped farmyards, greenhouse parks and fish farms -> data/grounds/farms-relief.json.gz, so that their bake keeps long houses and
//   ponds off slopes without the network. The same tiles as the running game (scripts/lib/grounds/terrarium.mjs) and the same rows as data/grounds/relief.json.gz
//   (scripts/fetch-grounds-relief.mjs). Farms that lie in the sea have none.
// Run: node scripts/fetch-farms-relief.mjs     needs the network
import { writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { inSea } from './lib/grounds/farms/waters.mjs';
import { readGrounds } from './lib/grounds/source.mjs';
import { SOURCE as source, gridRow } from './lib/grounds/terrarium.mjs';

const UNIT = .2;
const STEP = 20; // metres

// neighbours come one after the other, so that a tile is read once
const items = readGrounds('farms').items.filter(i => i.kind !== 'aquaculture' || !inSea(i.points))
  .map(i => ({ ...i, order: [Math.floor(i.points[0][0] / 2000), Math.floor(i.points[0][1] / 2000)] }))
  .sort((a, b) => a.order[0] - b.order[0] || a.order[1] - b.order[1] || (a.id < b.id ? -1 : 1));
const rows = {};
let count = 0;
for (const { id, points } of items) {
  rows[id] = await gridRow(points, STEP, UNIT);
  count += rows[id].length - 4;
}
const sorted = Object.fromEntries(Object.keys(rows).sort().map(k => [k, rows[k]]));
const bytes = gzipSync(JSON.stringify({ source, unit: UNIT, rows: sorted }), { level: 9, mtime: 0 });
writeFileSync(new URL('../data/grounds/farms-relief.json.gz', import.meta.url), bytes);
console.log(items.length, 'places,', count, 'heights,', bytes.length, 'bytes');
