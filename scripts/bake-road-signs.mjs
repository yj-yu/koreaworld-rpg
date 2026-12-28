#!/usr/bin/env node
// Exit boards, direction boards and route number signs outside Seoul: public/data/road-signs/{gx}_{gz}.json (16 km tiles)
// and index.json, which lists the tiles there are so the game asks for no missing one.
// In: raw/osm/road-signs/box-*.json (scripts/fetch-osm-road-signs.mjs; OpenStreetMap contributors, ODbL-1.0), the regional road
//     packs public/korea/r_*.bin (where a sign may stand: scripts/lib/road-signs/match.mjs) and public/chunks/manifest.json
//     (the Seoul map keeps its own exit-signs.json and route-shields.json, so nothing is placed on it).
// Junction names, exit numbers, destinations and route numbers are OpenStreetMap tags. Where a sign stands along the road,
// the 2 km between route signs and the look of the boards are estimates.
// Use: node scripts/bake-road-signs.mjs [--check] [--report]
import fs from 'node:fs';
import path from 'node:path';
import { parseOsm } from './lib/road-signs/osm-parse.mjs';
import { gameRoads } from './lib/road-signs/game-roads.mjs';
import { placeShields } from './lib/road-signs/match.mjs';
import { placeBoards } from './lib/road-signs/boards.mjs';
import { provinceReport } from './lib/road-signs/report.mjs';
import { encodeTile, tileError, tileOf, TILE } from '../public/props-ext/road-signs/codec.js';

const ROOT = path.resolve(import.meta.dirname, '..'), RAW = path.join(ROOT, 'raw/osm/road-signs'), OUT = path.join(ROOT, 'public/data/road-signs');
const files = fs.existsSync(RAW) ? fs.readdirSync(RAW).filter(f => /^box-\d+\.json$/.test(f)).sort((a, b) => a.match(/\d+/)[0] - b.match(/\d+/)[0]) : [];
if (!files.length) { console.log('[road-signs] no raw/osm/road-signs, run scripts/fetch-osm-road-signs.mjs first (skipped)'); process.exit(0); }
const boxes = files.map(f => JSON.parse(fs.readFileSync(path.join(RAW, f), 'utf8')));
const { origin: O, chunks } = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8'));
const xz = ([lon, lat]) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz];
const outsideSeoul = (x, z) => !chunks[Math.floor(x / 500) + ',' + Math.floor(z / 500)];

const osm = parseOsm(boxes);
for (const r of osm.roads) r.xz = r.pts.map(xz);
const near = gameRoads(ROOT).near;
const shields = placeShields(osm.roads, near, outsideSeoul), boards = placeBoards(osm, near, outsideSeoul);

const tiles = new Map(), slot = r => { const id = tileOf(r.x, r.z); let t = tiles.get(id); if (!t) tiles.set(id, t = [[], []]); return t; };
for (const r of shields) slot(r)[0].push(r);
for (const r of boards) slot(r)[1].push(r);
const out = new Map(), ids = [...tiles.keys()].sort((a, b) => { const [p, q] = a.split('_'), [r, s] = b.split('_'); return p - r || q - s; });
for (const id of ids) {
  const t = encodeTile(id, ...tiles.get(id)), bad = tileError(t);
  if (bad) throw Error(`tile ${id}: ${bad}`);
  out.set(id + '.json', JSON.stringify(t) + '\n');
}
const fetched = boxes.map(b => String(b.osm || b.fetched).slice(0, 10)).sort().pop();
out.set('index.json', JSON.stringify({
  size: TILE, source: 'OpenStreetMap contributors, Overpass API', license: 'ODbL-1.0', fetched,
  estimated: 'position along the road, spacing of route signs, board layout', tiles: ids,
}) + '\n');

const sizes = [...out.values()].map(s => Buffer.byteLength(s));
console.log(JSON.stringify({
  junctions: osm.junctions.length, numberedRoads: osm.roads.filter(r => r.route).length, shields: shields.length,
  expressway: shields.filter(r => r.id[0] === 'e').length, national: shields.filter(r => r.id[0] === 'n').length, provincial: shields.filter(r => r.id[0] === 'p').length,
  exitBoards: boards.filter(b => b.name && !b.km).length, advanceBoards: boards.filter(b => b.km).length, directionBoards: boards.filter(b => !b.name).length,
  withDestinations: boards.filter(b => b.name && b.dest).length, tiles: ids.length, bytes: sizes.reduce((a, b) => a + b, 0), largest: Math.max(...sizes),
}));
if (process.argv.includes('--report')) console.table(provinceReport(ROOT, O, shields, boards));

if (process.argv.includes('--check')) {
  const old = fs.existsSync(OUT) ? fs.readdirSync(OUT) : [];
  const bad = [...out].filter(([f, s]) => !old.includes(f) || fs.readFileSync(path.join(OUT, f), 'utf8') !== s).map(([f]) => f).concat(old.filter(f => !out.has(f)));
  if (bad.length) { console.error('[road-signs] out of date: ' + bad.slice(0, 5)); process.exit(1); }
  console.log('[road-signs] up to date');
} else {
  fs.mkdirSync(OUT, { recursive: true });
  for (const f of fs.readdirSync(OUT)) if (!out.has(f)) fs.rmSync(path.join(OUT, f));
  for (const [f, s] of out) fs.writeFileSync(path.join(OUT, f), s);
}
