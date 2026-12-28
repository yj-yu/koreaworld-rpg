#!/usr/bin/env node
// Free places in the centres of the eup and myeon towns outside Seoul -> public/data/country/towns.json, drawn by public/countryside/town
//   Centres: the offices of the towns, or where the lists do not know one its health post, police box or school, and the machine rentals and monuments that bus stops are
//   named after (scripts/lib/country/town-anchors.mjs). Additional estimates use the national machinery register.
//   Ground: the buildings and roads the game draws (V-World, KOGL Type 1; Overture Maps and OpenStreetMap,
//   ODbL). Names: town anchors, checked against SGIS boundaries after placement.
//   ESTIMATED: every single place. It is the best free ground at a kerb near the anchor, not a survey of where these things stand.
// Usage: node scripts/bake-country-towns.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { encodeTowns } from '../public/countryside/town/places.js';
import { anchorsOf } from './lib/country/town-anchors.mjs';
import { boundaryTowns } from './lib/country/town-boundaries.mjs';
import { withMachinery } from './lib/country/town-rentals.mjs';
import { labelServices } from './lib/country/town-labels.mjs';
import { placesOf } from './lib/country/town-places.mjs';
import { createTowns } from './lib/country/towns.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'public/data/country/towns.json');
const SPREAD = 350; // metres: a monument or rental further from the rest is a town of its own in the file

function names() {
  const { sido, names: list } = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/kr-dong-points.json'), 'utf8'));
  return list.map(n => n.replace(/^\d+/, i => sido[i]));
}

/** Places that belong together: the file keeps them as steps from one middle */
function groups(places) {
  const out = [];
  for (const p of places) {
    const g = out.find(([q]) => Math.hypot(q.x - p.x, q.z - p.z) < SPREAD);
    if (g) g.push(p); else out.push([p]);
  }
  return out;
}

export function bake() {
  const towns = [];
  const registry = names();
  for (const [name, anchors] of [...anchorsOf(createTowns(), registry)].sort(([a], [b]) => (a < b ? -1 : 1))) {
    for (const places of groups(placesOf(anchors))) towns.push({ name, places });
  }
  const known = new Set(registry), locate = boundaryTowns();
  return withMachinery(labelServices(towns, known, locate), known, locate);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const towns = bake();
  const text = JSON.stringify({
    v: 1, estimated: true,
    registerEstimates: towns.filter(t => t.origin === 'machinery').length,
    source: 'Overture Maps places 2026-11-18.0 (CDLA-Permissive-2.0, parts ODbL), national bus stops and machinery register 15017325 (data.go.kr, no restrictions), ground of the game (V-World KOGL Type 1, OpenStreetMap ODbL); scripts/bake-country-towns.mjs',
    towns: encodeTowns(towns),
  }) + '\n';
  if (!process.argv.includes('--check')) {
    fs.writeFileSync(OUT, text);
    const count = {};
    for (const { places } of towns) for (const p of places) count[p.role] = (count[p.role] || 0) + 1;
    console.log(`${new Set(towns.map(t => t.name)).size} towns, ${text.length} bytes`, count);
  } else if (fs.readFileSync(OUT, 'utf8').replaceAll('\r\n', '\n') !== text) throw Error('run node scripts/bake-country-towns.mjs');
  else console.log('[OK] towns.json');
}
