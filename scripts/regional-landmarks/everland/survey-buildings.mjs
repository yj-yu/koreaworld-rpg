#!/usr/bin/env node
// Writes buildings.json: the footprints of the ordinary buildings in quarters.mjs, from an Overpass answer (OpenStreetMap, ODbL).
//   node scripts/regional-landmarks/everland/survey-buildings.mjs <overpass.json>     query: way["building"](37.2886,127.194,37.300,127.208);out geom tags;
import fs from 'node:fs';
import path from 'node:path';
import { FRAME } from './plan.mjs';
import { insideOf } from './kit.mjs';
import { QUARTERS } from './quarters.mjs';

const out = {}, middle = P => [0, 1].map(k => P.reduce((s, p) => s + p[k], 0) / P.length);
for (const { id, tags = {}, geometry } of JSON.parse(fs.readFileSync(process.argv[2], 'utf8')).elements) {
  if (!tags.building || !geometry) continue;
  const P = geometry.slice(0, -1).map(p => [(p.lon - FRAME[1]) * 88237, (FRAME[0] - p.lat) * 110950].map(v => +v.toFixed(1))), q = Object.keys(QUARTERS).find(k => insideOf(QUARTERS[k].outline, ...middle(P)));
  if (q) (out[q] ||= []).push({ way: id, ...(tags.name && { name: tags.name }), pts: P });
}
for (const q in out) out[q].sort((a, b) => a.way - b.way);
fs.writeFileSync(path.join(import.meta.dirname, 'buildings.json'), JSON.stringify(out).replaceAll('{"way"', '\n{"way"') + '\n');
console.log(Object.entries(out).map(([q, l]) => q + ' ' + l.length).join(', '));
