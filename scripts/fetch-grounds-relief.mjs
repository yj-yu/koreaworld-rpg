#!/usr/bin/env node
// Heights of the ground in and round the mapped quarries, landfills, driving schools and dog parks -> data/grounds/relief.json.gz, so that their bakes can tell a rock
//   face from a working floor without the network. The same elevation tiles as the running game (AWS elevation-tiles-prod, Terrarium, zoom 14, public data
//   gathered by Mapzen: SRTM, GMTED and others), read at points of the game's own 10 m grid. Most of it was measured in 2000: a pit dug since then is not in it.
//   { source, unit, rows: { id: [step, i0, j0, wide, heights ...] } }: height in units of metres at x = (i0 + i) * step, z = (j0 + j) * step, row by row,
//   the first as it is and each other one as the difference to the one before
// Run: node scripts/fetch-grounds-relief.mjs     needs the network
import { writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { readGrounds } from './lib/grounds/source.mjs';
import { SOURCE as source, gridRow } from './lib/grounds/terrarium.mjs';

const UNIT = .2;
const STEP = { quarry: 20, landfill: 20, driving_school: 10, dog_park: 10 }; // metres; brownfields are level ground and need none

const rows = {};
let count = 0;
for (const { id, kind, points } of [...readGrounds('pits').items, ...readGrounds('yards').items]) {
  const step = STEP[kind];
  if (!step) continue;
  rows[id] = await gridRow(points, step, UNIT);
  count += rows[id].length - 4;
}
const bytes = gzipSync(JSON.stringify({ source, unit: UNIT, rows }), { level: 9, mtime: 0 });
writeFileSync(new URL('../data/grounds/relief.json.gz', import.meta.url), bytes);
console.log(Object.keys(rows).length, 'places,', count, 'heights,', bytes.length, 'bytes');
