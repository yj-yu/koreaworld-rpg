#!/usr/bin/env node
// Apartment block numbers and tower names outside Seoul -> public/data/building-names/
//   In:  raw/overture/korea-building-names.json (scripts/fetch-overture-korea-names.py, OpenStreetMap building names, ODbL-1.0)
//        public/korea/m_*.bin (the buildings the game draws), public/data/world-static.json (landmark grounds)
//   Out: t_{gx}_{gz}.json  block numbers by 16 km tile (format: public/props-ext/building-names/codec.js)
//        towers.json       tower names, rows as in public/data/tower-names.json
//        index.json        the tiles that exist, source, licence, counts by province and why the other names stayed off
// What counts as a number or a name: scripts/lib/building-names/rules.mjs. How it finds its building: scripts/lib/building-names/match.mjs.
// Usage: node scripts/bake-regional-names.mjs [--check]
import fs from 'node:fs';
import { SEOUL_HERO_LANDMARKS, heroLandmarkExclusion, heroExclusionIndex } from '../src/districts.js';
import './lib/world-static.mjs'; // fills SEOUL_HERO_LANDMARKS
import { makeInRegion, toXZ } from './patch-korea-buildings-overture.mjs';
import { blockNumber, regionalTowerName, TALL } from './lib/building-names/rules.mjs';
import { regionalBlocks } from './lib/building-names/blocks.mjs';
import { matchNumbers, matchTowers } from './lib/building-names/match.mjs';
import { encodeTiles, TILE } from '../public/props-ext/building-names/codec.js';

const at = p => new URL('../' + p, import.meta.url), json = p => JSON.parse(fs.readFileSync(at(p), 'utf8'));
const RAW = 'raw/overture/korea-building-names.json', OUT = 'public/data/building-names/';
if (!fs.existsSync(at(RAW))) { console.log(`[building-names] ${RAW} is missing, run scripts/fetch-overture-korea-names.py first (skipped)`); process.exit(0); }

const { release, fetched, rows: raw } = json(RAW), { chunks } = json('public/chunks/manifest.json');
const inRegion = makeInRegion(json('data/overture-korea-cores.json').region);
const blocks = regionalBlocks(at('public/korea/'), chunks);
// A landmark model stands there instead of the tile's building and carries its own lettering
const landmark = heroExclusionIndex(SEOUL_HERO_LANDMARKS.map(l => heroLandmarkExclusion(l, lon => toXZ(0, lon)[0], lat => toXZ(lat, 0)[1])));
const regions = json('public/data/korea-atlas.json').regions.map(([sido, , lat, lon]) => [sido, ...toXZ(lat, lon)]);
// Province of the nearest region centre, the rule of the game's own detectRegion: approximate near a border
const sidoOf = (x, z) => regions.reduce((m, r) => { const d = Math.hypot(r[1] - x, r[2] - z); return d < m[0] ? [d, r[0]] : m; }, [Infinity, ''])[1];

const numbers = [], towers = [], sources = {}, models = { numbers: 0, towers: 0 };
for (const r of raw) {
  const [x, z] = toXZ(r.lat, r.lon);
  if (!inRegion(r.lon, r.lat) || chunks[Math.floor(x / 500) + ',' + Math.floor(z / 500)]) continue;
  const num = blockNumber(r), name = num || !TALL(r) ? null : regionalTowerName(r);
  if (!num && !name) continue;
  if (landmark(x, z)) { models[num ? 'numbers' : 'towers']++; continue; }
  sources[r.src] = (sources[r.src] || 0) + 1;
  (num ? numbers : towers).push({ x, z, num, name });
}
const n = matchNumbers(numbers, blocks), t = matchTowers(towers, blocks), sido = {};
const count = (list, k) => { for (const { x, z } of list) (sido[sidoOf(x, z)] ||= { mapped: 0, numbers: 0, towers: 0 })[k]++; };
count(numbers, 'mapped'); count(n.rows, 'numbers'); count(t.rows, 'towers');

const tiles = encodeTiles(n.rows), files = new Map([...tiles].map(([id, d]) => [`t_${id}.json`, d]));
files.set('towers.json', t.rows.map(r => r.row));
files.set('index.json', {
  source: 'Overture Maps Foundation, buildings theme: building names of OpenStreetMap contributors', license: 'ODbL-1.0', release, fetched, sources,
  size: TILE, tiles: [...tiles.keys()], sido: Object.fromEntries(Object.entries(sido).sort(([a], [b]) => a < b ? -1 : 1)),
  numbers: { mapped: numbers.length, model: models.numbers, ...n.tally }, towers: { mapped: towers.length, model: models.towers, ...t.tally },
});

const text = new Map([...files].map(([f, d]) => [f, JSON.stringify(d) + '\n'])), dir = at(OUT);
const old = fs.existsSync(dir) ? fs.readdirSync(dir) : [];
if (process.argv.includes('--check')) {
  const bad = [...old.filter(f => !text.has(f)), ...[...text].filter(([f, s]) => !old.includes(f) || fs.readFileSync(new URL(f, dir), 'utf8') !== s).map(([f]) => f)];
  console.log(`[building-names] ${text.size} files, ${bad.length ? 'different: ' + bad.slice(0, 5).join(', ') : 'same'}`);
  process.exit(bad.length ? 1 : 0);
}
fs.mkdirSync(dir, { recursive: true });
for (const f of old) if (!text.has(f)) fs.rmSync(new URL(f, dir));
for (const [f, s] of text) fs.writeFileSync(new URL(f, dir), s);
const sizes = [...text.values()].map(s => Buffer.byteLength(s));
console.log(`[building-names] ${text.size} files, ${sizes.reduce((a, b) => a + b, 0)} B, largest ${Math.max(...sizes)} B`);
console.log(JSON.stringify(files.get('index.json').numbers), JSON.stringify(files.get('index.json').towers));
console.table(sido);
