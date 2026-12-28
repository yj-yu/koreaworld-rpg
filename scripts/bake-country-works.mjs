#!/usr/bin/env node
// Yards of workshops, small industrial parks and processing plants outside the cities -> public/data/country/workshops.json, drawn by public/countryside/works
//   Which trade: bus stops named after a plant or a park, and towns known for a trade (scripts/lib/country/works-evidence.mjs). Ground: the open space beside the large
//   plain buildings the game draws, on built or bare land, off roads and all that stands there (scripts/lib/country/works-ground.mjs).
//   ESTIMATED: every single yard and, where neither a stop nor the town says it, the trade. It is no register of firms.
// Usage: node scripts/bake-country-works.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { encodeWorks } from '../public/countryside/workshops/places.js';
import { createTowns } from './lib/country/towns.mjs';
import { sheds } from './lib/country/works-ground.mjs';
import { chooseYards } from './lib/country/works-places.mjs';

const OUT = path.resolve(import.meta.dirname, '../public/data/country/workshops.json');
const SMALLEST = 150; // square metres
const SPREAD = 2000;  // metres: yards of a county further apart are groups of their own in the file

/** Yards of a county that lie close together: the file keeps them as steps from one middle */
function groups(yards) {
  const byArea = new Map();
  for (const p of yards) {
    if (!byArea.has(p.area)) byArea.set(p.area, []);
    const list = byArea.get(p.area);
    const g = list.find(([q]) => Math.hypot(q.x - p.x, q.z - p.z) < SPREAD);
    if (g) g.push(p); else list.push([p]);
  }
  return [...byArea].sort(([a], [b]) => (a < b ? -1 : 1)).flatMap(([area, list]) => list.map(places => ({ area, places })));
}

export const bake = () => chooseYards([...sheds(SMALLEST)], createTowns());

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const yards = bake();
  const text = JSON.stringify({
    v: 1, estimated: true,
    source: 'ground of the game (V-World KOGL Type 1, Overture Maps and OpenStreetMap ODbL), national bus stops (data.go.kr, no restrictions); scripts/bake-country-works.mjs',
    works: encodeWorks(groups(yards)),
  }) + '\n';
  if (process.argv.includes('--check')) {
    if (fs.readFileSync(OUT, 'utf8') !== text) throw Error('run node scripts/bake-country-works.mjs');
    console.log('[OK] workshops.json');
  } else {
    fs.writeFileSync(OUT, text);
    const count = {};
    for (const p of yards) (count[p.kind] ||= { stop: 0, town: 0, sheds: 0 })[p.by]++;
    console.log(`${yards.length} yards, ${text.length} bytes`);
    console.table(count);
  }
}
