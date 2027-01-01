#!/usr/bin/env node
// Heights of the ground round the mapped dams, and the level the running game gives to the waters beside them -> data/grounds/dam-relief.json.gz, for the bake and the
//   tests of the dams. The elevation was measured in 2000 on a grid of 30 m: a dam is a soft ridge in it, lower than its real crest.
//   { source, unit, rows, levels }    rows: as in relief.json.gz (scripts/fetch-grounds-relief.mjs)    levels: { id: [metres for each water of dam-waters.json.gz] }
// Run: node scripts/fetch-dam-relief.mjs     after fetch-dam-waters.py; needs the network
import { writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { readWaters } from './lib/grounds/dams/waters.mjs';
import { readGrounds } from './lib/grounds/source.mjs';
import { lengthOf } from './lib/grounds/shapes.mjs';
import { SOURCE as source, gridRow, height } from './lib/grounds/terrarium.mjs';

const STEP = 20;
const UNIT = .2;
const MARGIN = 120;
const LONGEST = 5000; // metres. The sea dike of Saemangeum has its own model (public/waterworks)

/** computeLakeLevel of public/app-ext/korea-stream.js */
function lakeLevel(samples) {
  const v = samples.filter(h => h > .25 && h < 2500).sort((a, b) => a - b);
  if (!v.length) return 1.6;
  const n = v.length;
  const [q25, q50] = [v[Math.floor(n * .25)], v[Math.floor(n * .5)]];
  const low = q25 - Math.max(2.2, (q50 - q25) * 1.4);
  let s = 0;
  while (s < n - 1 && v[s] < low) s++;
  return Math.round(Math.max(.6, v[Math.min(n - 1, s + Math.floor((n - s) * .25))] - .15) * 10) / 10;
}

const waters = readWaters();
const rows = {};
const levels = {};
for (const { id, points } of readGrounds('dams').items.sort((a, b) => a.points[0][1] - b.points[0][1])) {
  if (points.length < 2 || lengthOf(points) > LONGEST) continue;
  rows[id] = await gridRow(points, STEP, UNIT, MARGIN);
  levels[id] = [];
  for (const { probes } of waters[id].waters) {
    const h = [];
    for (const [x, z] of probes) h.push(await height(x, z));
    levels[id].push(lakeLevel(h));
  }
}
const sorted = o => Object.fromEntries(Object.keys(o).sort().map(k => [k, o[k]]));
const bytes = gzipSync(JSON.stringify({ source, unit: UNIT, rows: sorted(rows), levels: sorted(levels) }), { level: 9, mtime: 0 });
writeFileSync(new URL('../data/grounds/dam-relief.json.gz', import.meta.url), bytes);
console.log(Object.keys(rows).length, 'dams,', bytes.length, 'bytes');
