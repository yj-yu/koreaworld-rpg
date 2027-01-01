#!/usr/bin/env node
// Craft museums, villages and training centres outside Seoul -> public/data/country/crafts.json, drawn by public/workshops-kr
//   List with a source for every row: data/workshops/places.csv, see its README. Ground: buildings, roads and land cover of the game.
//   A row is refused when the map contradicts it: no building within 80 m of the hall.
//   ESTIMATED: every single spot of a piece, scripts/lib/workshops-kr/layout.mjs.
// Usage: node scripts/bake-workshops-kr.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { encode } from '../public/workshops-kr/places.js';
import { readCsv } from './heritage-kr/csv.mjs';
import { toWorld } from './heritage-kr/ground.mjs';
import { buildings } from './lib/retreats/ground.mjs';
import { layout, SETS } from './lib/workshops-kr/layout.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'public/data/country/crafts.json');
const HERO = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/world-static.json'), 'utf8')).heroLandmarks
  .map(h => { const [x, z] = toWorld(h.lat, h.lon); return { x, z, r: Math.min(60, h.exclusionRadius || 20) }; });
const span = text => (text ? text.split('-').map(Number) : null);

export function bake() {
  const places = [];
  const refused = [];
  for (const row of readCsv(path.join(ROOT, 'data/workshops/places.csv'))) {
    const [x, z] = toWorld(+row.lat, +row.lon).map(Math.round);
    const crafts = row.crafts.split(' ');
    for (const c of crafts) if (!SETS[c]) throw Error(`${row.name}: ${c}`);
    if (!buildings(x, z, 80).length) { refused.push(`${row.name}: no building`); continue; }
    const { pieces, missing } = layout({ x, z, crafts }, HERO.filter(h => Math.hypot(h.x - x, h.z - z) < 500));
    if (missing.length) refused.push(`${row.name}: no room for ${missing.join(', ')}`);
    places.push({
      name: row.name, crafts, x, z, hours: span(row.hours), winter: span(row.winter), closed: row.closed ? row.closed.split(' ') : null, ...(row.ware && { ware: row.ware }),
      wide: Math.ceil(Math.max(...pieces.map(p => Math.hypot(p.x - x, p.z - z) + p.r))), at: encode(pieces, x, z),
    });
  }
  return { places, refused };
}

if (process.argv[1] === import.meta.filename) {
  const { places, refused } = bake();
  const text = `{"v":1,"estimated":"every single spot","source":"data/workshops/README.md","places":[\n${places.map(p => JSON.stringify(p)).join(',\n')}\n]}\n`;
  console.log(`${places.length} places, ${places.reduce((n, p) => n + p.at.length, 0)} pieces, ${text.length} bytes`, refused);
  if (!process.argv.includes('--check')) fs.writeFileSync(OUT, text);
  else if (fs.readFileSync(OUT, 'utf8') !== text) throw Error('run node scripts/bake-workshops-kr.mjs');
}
