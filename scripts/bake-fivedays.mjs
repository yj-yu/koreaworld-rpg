#!/usr/bin/env node
// The five-day markets of the country -> public/data/country/fivedays.json (names, days, places, closed streets) and fivedays-pitches.json (where the stalls stand),
// read by public/fivedays.
//   Which markets and on which days: data/fivedays/markets.tsv, with the source of every row. Where: scripts/lib/fivedays/anchors.mjs. Stalls: pitches.mjs.
//   ESTIMATED: the ground of every market, and the number of its stalls where the list of South Chungcheong does not give one.
// Usage: node scripts/bake-fivedays.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { createPlaces } from '../public/countryside/town/places.js';
import { packPitches } from '../public/fivedays/format.js';
import { createAnchors } from './lib/fivedays/anchors.mjs';
import { FAR, choose } from './lib/fivedays/pitches.mjs';
import { readMarkets } from './lib/fivedays/sources.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const DATA = path.join(ROOT, 'public/data/country');
const SOURCE = 'TourAPI (Korea Tourism Organization), standard data of traditional markets (data.go.kr 15012894), South Chungcheong and North Gyeongsang Province;'
  + ' national bus stops (data.go.kr); ground of the game (V-World KOGL Type 1, Overture Maps and OpenStreetMap ODbL); scripts/bake-fivedays.mjs';
const LEAST = 6;  // pitches: a market with less room is left out
const MOST = 60;  // stalls the game shows of the largest
const APART = 250;

const read = f => JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data', f), 'utf8'));

function names() {
  const { sido, names: list } = read('kr-dong-points.json');
  return list.map(n => n.replace(/^\d+/, i => sido[i]));
}

/** Stalls to look for: the count of the province, or what is usual for a village, a town and a city */
function wanted(m) {
  if (m.stalls) return Math.min(MOST, Math.max(LEAST, m.stalls));
  if (!m.town) return 48;
  return m.town.endsWith('읍') ? 36 : 18;
}

export function bake(tell = () => {}) {
  const find = createAnchors(names());
  const towns = createPlaces(read('country/towns.json').towns);
  const taken = (x, z, r) => towns.near(x, z, r).length > 0;
  const out = [];
  for (const m of readMarkets()) {
    const at = find(m);
    if (!at) { tell(m.name, 'no place found'); continue; }
    if (out.some(q => Math.hypot(q.at.x - at.x, q.at.z - at.z) < APART)) { tell(m.name, 'on top of another'); continue; }
    let plan = choose(at, wanted(m), taken);
    if (plan.pitches.length < LEAST) { // the nearest street with room, and what is round it
      const [first] = choose(at, 1, taken, FAR).pitches;
      if (first) plan = choose(first, wanted(m), taken);
    }
    const { pitches, closed, lorries } = plan;
    if (pitches.length < LEAST) { tell(m.name, `room for ${pitches.length}`, at.by, at.stop || ''); continue; }
    out.push({ m, at, pitches, closed, lorries });
  }
  return out;
}

function files(markets) {
  const index = { v: 1, estimated: true, source: SOURCE, markets: [] };
  const ground = [];
  for (const { m, at, pitches, closed, lorries } of markets) {
    const x = Math.round(pitches.reduce((s, p) => s + p.x, 0) / pitches.length);
    const z = Math.round(pitches.reduce((s, p) => s + p.z, 0) / pitches.length);
    index.markets.push([m.name, [m.sido, m.county, m.town].join('|'), m.days, x, z, m.stalls || pitches.length, at.by === 'town' ? 0 : 1, closed.flat()]);
    ground.push([packPitches(x, z, pitches), packPitches(x, z, lorries)]);
  }
  const text = (head, key, rows) => JSON.stringify({ ...head, [key]: 0 }).replace(`"${key}":0`, `"${key}":[\n${rows.map(r => JSON.stringify(r)).join(',\n')}\n]`) + '\n';
  const { markets: rows, ...head } = index;
  return { 'fivedays.json': text(head, 'markets', rows), 'fivedays-pitches.json': text({ v: 1, estimated: true }, 'pitches', ground) };
}

const check = process.argv.includes('--check');
const left = [];
const markets = bake((...why) => left.push(why.join(': ')));
for (const [name, text] of Object.entries(files(markets))) {
  const f = path.join(DATA, name);
  if (!check) fs.writeFileSync(f, text);
  else if (fs.readFileSync(f, 'utf8') !== text) throw new Error('run node scripts/bake-fivedays.mjs');
}
if (!check) {
  console.log(`left out ${left.length}\n` + left.join('\n'));
  const by = {};
  for (const { at } of markets) by[at.by] = (by[at.by] || 0) + 1;
  console.log(`${markets.length} markets`, by, markets.reduce((n, q) => n + q.pitches.length, 0), 'pitches', markets.reduce((n, q) => n + q.closed.length, 0), 'closed streets');
} else console.log(`[OK] fivedays.json (${markets.length} markets)`);
