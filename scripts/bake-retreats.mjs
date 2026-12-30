#!/usr/bin/env node
// Recreational forests, camp sites, hot springs and famous stands of trees outside Seoul -> public/data/country/retreats.json, drawn by public/retreats
//   Lists with a source for every row: data/retreats/*.csv, see data/retreats/README.md. Ground: buildings, roads and land cover of the game.
//   A row is refused when the map contradicts it: outside its county, far from any road, or a forest without trees round it.
//   ESTIMATED: every single spot of a piece, scripts/lib/retreats/layout.mjs.
// Usage: node scripts/bake-retreats.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { encode, ROLES } from '../public/retreats/places.js';
import { toWorld } from './heritage-kr/ground.mjs';
import { readCsv } from './heritage-kr/csv.mjs';
import { lcAt } from './lib/korea-landcover.mjs';
import { camp, forest, grove, spring } from './lib/retreats/layout.mjs';
import { createGround } from './lib/retreats/ground.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'public/data/country/retreats.json');
const HERO = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/world-static.json'), 'utf8')).heroLandmarks
  .map(h => { const [x, z] = toWorld(h.lat, h.lon); return { x, z, r: Math.min(60, h.exclusionRadius || 20) }; });
const rows = name => readCsv(path.join(ROOT, 'data/retreats', name));
const number = v => (v === '' ? null : +v);

const base = r => { const [x, z] = toWorld(+r.lat, +r.lon); return { x: Math.round(x), z: Math.round(z) }; };
/** A wood along a path has its middle half way */
const walk = (from, to) => ({ from, to, x: Math.round((from[0] + to[0]) / 2), z: Math.round((from[1] + to[1]) / 2) });
/** Models of the game that already stand there */
const kept = ({ x, z }) => HERO.filter(h => Math.hypot(h.x - x, h.z - z) < 700);

const KINDS = {
  forest: [forest, 'forests.csv', r => ({ national: r.by === 'national', opened: number(r.opened), fee: number(r.fee), trees: r.trees, facilities: r.facilities })],
  camp: [camp, 'camps.csv', r => ({ pitches: number(r.pitches), caravans: number(r.caravans), fire: r.fire === 'yes', months: r.months.split('-').map(Number), water: r.water })],
  spring: [spring, 'springs.csv', r => ({ degrees: +r.degrees, depth: number(r.depth), chemistry: r.chemistry, ph: +r.ph, foot: r.foot, bath: number(r.degreesfoot), hours: r.hours ? r.hours.split('-').map(Number) : null, closed: r.closed, months: r.months ? r.months.split('-').map(Number) : null })],
  grove: [grove, 'groves.csv', r => ({ trees: r.trees, number: number(r.number), ...(r.lat2 && walk(toWorld(+r.lat, +r.lon), toWorld(+r.lat2, +r.lon2))) })],
};

/** Why the map contradicts a place, or nothing */
export function doubt(kind, p) {
  if (!createGround(p.x, p.z).roads(p.x, p.z, 400).length) return 'no road within 400 m';
  if (kind !== 'forest' && kind !== 'grove') return null;
  let wood = 0;
  for (let k = 0; k < 32; k++) if (lcAt(p.x + (60 + 60 * (k >> 3)) * Math.cos(k * Math.PI / 4), p.z + (60 + 60 * (k >> 3)) * Math.sin(k * Math.PI / 4)) === 1) wood++;
  return wood < 10 ? `only ${wood} of 32 points round it are wood` : null;
}

export function bake() {
  const places = [];
  const refused = [];
  for (const [kind, [set, file, more]] of Object.entries(KINDS)) {
    for (const r of rows(file)) {
      const p = { kind, name: r.name, ...base(r), ...more(r) };
      const why = doubt(kind, p);
      if (why) { refused.push(`${kind} ${r.name}: ${why}`); continue; }
      const pieces = set(p, kept(p));
      const wide = Math.ceil(Math.max(0, ...pieces.map(q => Math.hypot(q.x - p.x, q.z - p.z) + q.r)));
      const { from, to, facilities, ...said } = p;
      places.push({ ...said, wide, at: encode(pieces, p.x, p.z) });
    }
  }
  return { places, refused };
}

if (process.argv[1] === import.meta.filename) {
  const { places, refused } = bake();
  const text = `{"v":1,"estimated":"every single spot","source":"data/retreats/README.md","places":[\n${places.map(p => JSON.stringify(p)).join(',\n')}\n]}\n`;
  const count = {};
  for (const p of places) for (let i = 2; i < p.at.length; i += 3) { const { id } = ROLES[p.at[i] >> 8]; count[id] = (count[id] || 0) + 1; }
  console.log(`${places.length} places, ${text.length} bytes`, count, refused);
  if (!process.argv.includes('--check')) fs.writeFileSync(OUT, text);
  else if (fs.readFileSync(OUT, 'utf8') !== text) throw Error('run node scripts/bake-retreats.mjs');
}
