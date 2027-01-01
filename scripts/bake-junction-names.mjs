#!/usr/bin/env node
// Junction names outside Seoul for the plates under the signals: public/data/junction-names/{gx}_{gz}.json (16 km tiles) and
// index.json, which lists the tiles there are.
// In: raw/osm/junction-names/box-*.json (scripts/fetch-osm-junction-names.mjs; OpenStreetMap contributors, ODbL-1.0), the junction
//     registers raw/bus/*.csv of three local governments (scripts/lib/junction-names/registers.mjs), the regional road packs public/korea/r_*.bin and the signal survey public/data/regional-signals/ (where a light can stand:
//     scripts/lib/junction-names/match.mjs) and public/chunks/manifest.json (the Seoul map keeps intersections.json).
// Names and positions are map data. The English line is romanised by the rule of the Seoul plates. Nothing is guessed: a junction
// without a mapped name has no plate.
// Use: node scripts/bake-junction-names.mjs [--check] [--report]
import fs from 'node:fs';
import path from 'node:path';
import { REGIONAL_TAIL, romanizeJunction } from './lib/junction-roman.mjs';
import { GAP, mergeNodes, parseOsm } from './lib/junction-names/parse.mjs';
import { matchNames } from './lib/junction-names/match.mjs';
import { decodeText, newJunctions, parseRegister, REGISTERS } from './lib/junction-names/registers.mjs';
import { restoreNational } from './lib/junction-names/national.mjs';
import { surveyedJunctions } from './lib/junction-names/survey.mjs';
import { gameRoads } from './lib/road-signs/game-roads.mjs';
import { provinceOf } from './lib/road-signs/report.mjs';
import { encodeTile, tileError, tileOf, LONGEST_EN, TILE } from '../public/traffic-ext/junction-names/codec.js';

const ROOT = path.resolve(import.meta.dirname, '..'), RAW = path.join(ROOT, 'raw/osm/junction-names'), OUT = path.join(ROOT, 'public/data/junction-names');
const files = fs.existsSync(RAW) ? fs.readdirSync(RAW).filter(f => /^box-\d+\.json$/.test(f)).sort() : [];
const lists = REGISTERS.map(r => path.join(ROOT, 'raw/bus', r.id + '.csv'));
if (!files.length || !lists.every(f => fs.existsSync(f))) {
  console.log('[junction-names] sources missing (skipped). First: node scripts/fetch-osm-junction-names.mjs && node scripts/bus/get.mjs ' + REGISTERS.map(r => r.id).join(' '));
  process.exit(0);
}
const boxes = files.map(f => JSON.parse(fs.readFileSync(path.join(RAW, f), 'utf8')));
const { origin: O, chunks } = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8'));

const { rows, left } = parseOsm(boxes);
const place = r => ({ ko: r.ko, x: (r.lon - O.lon) * O.kx, z: (O.lat - r.lat) * O.kz });
const named = mergeNodes(rows.map(place)), added = {};
for (const [i, register] of REGISTERS.entries()) {
  const more = newJunctions(named, mergeNodes(parseRegister(register, decodeText(fs.readFileSync(lists[i]))).map(place)), GAP);
  for (const r of more) r.register = register.id;
  named.push(...more);
}
const outside = named.filter(r => !chunks[Math.floor(r.x / 500) + ',' + Math.floor(r.z / 500)]);
const kept = matchNames(outside, surveyedJunctions(ROOT), gameRoads(ROOT).near);

const tiles = new Map();
for (const r of kept) {
  if (r.register) added[r.register] = (added[r.register] || 0) + 1;
  const en = romanizeJunction(r.ko, REGIONAL_TAIL), id = tileOf(r.x, r.z);
  r.en = en.length <= LONGEST_EN && /^[\x20-\x7e]*$/.test(en) ? en : ''; // too long for the plate: Korean only, as in Seoul
  (tiles.get(id) || tiles.set(id, []).get(id)).push(r);
}
const national = restoreNational(tiles);
const ids = [...tiles.keys()].sort((a, b) => { const [p, q] = a.split('_'), [r, s] = b.split('_'); return p - r || q - s; }), out = new Map();
for (const id of ids) {
  const t = encodeTile(id, tiles.get(id)), bad = tileError(t);
  if (bad) throw Error(`tile ${id}: ${bad}`);
  out.set(id + '.json', JSON.stringify(t) + '\n');
}
out.set('index.json', JSON.stringify({
  size: TILE, source: 'OpenStreetMap contributors, Overpass API', license: 'ODbL-1.0', fetched: boxes.map(b => String(b.osm).slice(0, 10)).sort().pop(),
  registers: REGISTERS.map(r => ({ source: `data.go.kr ${r.id} ${r.title}`, license: '이용허락범위 제한 없음', version: r.version, names: added[r.id] || 0 })), tiles: ids, national,
}) + '\n');

const sizes = [...out.values()].map(s => Buffer.byteLength(s));
console.log(JSON.stringify({
  elements: left.elements, notAJunctionName: left.other, namedNodes: rows.length, junctionsOutsideSeoul: outside.length, kept: kept.length,
  registers: added, surveyed: kept.filter(r => r.by === 'surveyed').length, estimated: kept.filter(r => r.by === 'estimated').length,
  tiles: ids.length, bytes: sizes.reduce((a, b) => a + b, 0), largest: Math.max(...sizes),
}));
if (process.argv.includes('--report')) {
  const of = provinceOf(ROOT, O), table = {};
  for (const r of outside) (table[of(r.x, r.z)] ||= { named: 0, kept: 0 }).named++;
  for (const r of kept) table[of(r.x, r.z)].kept++;
  console.table(table);
}

if (process.argv.includes('--check')) {
  const old = fs.existsSync(OUT) ? fs.readdirSync(OUT) : [];
  const bad = [...out].filter(([f, s]) => !old.includes(f) || fs.readFileSync(path.join(OUT, f), 'utf8') !== s).map(([f]) => f).concat(old.filter(f => !out.has(f)));
  if (bad.length) { console.error('[junction-names] out of date: ' + bad.slice(0, 5)); process.exit(1); }
  console.log('[junction-names] up to date');
} else {
  fs.mkdirSync(OUT, { recursive: true });
  for (const f of fs.readdirSync(OUT)) if (!out.has(f)) fs.rmSync(path.join(OUT, f));
  for (const [f, s] of out) fs.writeFileSync(path.join(OUT, f), s);
}
