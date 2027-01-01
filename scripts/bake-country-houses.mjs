#!/usr/bin/env node
// Yards of glasshouses, strawberry, mushroom and flower farms and of cattle barns outside Seoul -> public/data/country/houses.json, drawn by public/countryside/houses
//   Which county has what: scripts/lib/country/houses-evidence.mjs. Ground: free rectangles beside the greenhouses and long sheds of the map, on built or bare land
//   or between the fields, off roads and all that stands there (scripts/lib/country/houses-ground.mjs).
//   ESTIMATED: every single yard. It is no register of farms.
// Usage: node scripts/bake-country-houses.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { KINDS, encodeHouses } from '../public/countryside/houses/places.js';
import { cattleOf, coversOf, knownFor } from './lib/country/houses-evidence.mjs';
import { coverBuildings, yardBeside } from './lib/country/houses-ground.mjs';
import { createTowns } from './lib/country/towns.mjs';
import { hash } from './lib/korea-cells.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'public/data/country/houses.json');
const SIZE = Object.fromEntries(KINDS.map(k => [k.id, k]));
const SMALLER = { glass: 'bay2', cattle: 'calf' }; // where the large yard finds no room
const APART = 170;   // metres between any two yards
const GREEN = new Set(['quilt', 'berry', 'flower']); // beside greenhouses first; the others beside any shed
const TRIES = 60;    // buildings looked at for every yard wanted

function cattleShares() {
  const { names, at, cols } = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/nature/farmland.json'), 'utf8'));
  return new Map(names.map((name, i) => [name, at[i * cols.length + cols.indexOf('cattle')]]));
}

export function bake() {
  const towns = createTowns();
  const byArea = new Map();
  for (const b of coverBuildings()) {
    const town = towns.at(b.x, b.z);
    if (!town || town.startsWith('서울')) continue;
    const [sido, county, dong] = town.split('|');
    const area = sido + '|' + county.split(' ')[0];
    if (!byArea.has(area)) byArea.set(area, []);
    byArea.get(area).push({ ...b, rural: /[읍면]$/.test(dong), draw: hash(Math.round(b.x), Math.round(b.z)) });
  }
  const shares = cattleShares();
  const out = [];
  const busy = (x, z, r) => out.some(p => Math.hypot(p.x - x, p.z - z) < Math.max(APART, r + Math.hypot(p.w, p.d) / 2));
  for (const area of [...byArea.keys()].sort()) {
    const all = byArea.get(area).sort((a, b) => a.draw - b.draw || a.x - b.x);
    const green = all.filter(b => b.green);
    const sheds = all.filter(b => !b.green && b.rural);
    const wanted = knownFor(area);
    wanted.push({ kind: 'quilt', most: coversOf(green.length) });
    if (sheds.length) wanted.push({ kind: 'cattle', most: cattleOf(shares.get(area.split('|')[1]) ?? .05) });
    for (const { kind, most } of wanted) {
      const list = kind === 'cattle' ? sheds : GREEN.has(kind) ? [...green, ...(kind === 'quilt' ? [] : sheds)] : [...sheds, ...green];
      let n = 0;
      for (const b of list.slice(0, most * TRIES)) {
        if (n >= most) break;
        for (const id of [kind, SMALLER[kind]]) {
          const yard = id && yardBeside(b, SIZE[id], busy);
          if (!yard) continue;
          out.push({ ...yard, kind: id, area });
          n++;
          break;
        }
      }
    }
  }
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const yards = bake();
  const text = JSON.stringify({
    v: 1, estimated: true,
    source: 'ground of the game (V-World KOGL Type 1, Overture Maps and OpenStreetMap ODbL, ESA WorldCover CC BY 4.0); scripts/bake-country-houses.mjs',
    houses: encodeHouses(yards),
  }) + '\n';
  if (process.argv.includes('--check')) {
    if (fs.readFileSync(OUT, 'utf8') !== text) throw Error('run node scripts/bake-country-houses.mjs');
    console.log('[OK] houses.json');
  } else {
    fs.writeFileSync(OUT, text);
    const count = {};
    for (const p of yards) count[p.kind] = (count[p.kind] || 0) + 1;
    console.log(`${yards.length} yards, ${text.length} bytes`, count);
  }
}
