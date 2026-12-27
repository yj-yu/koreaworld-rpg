#!/usr/bin/env node
// Surveyed toll plazas outside Seoul: public/data/toll-gates.bin (format: public/traffic-ext/toll-gates/codec.js).
// In: survey-3d of the data-hdmap branch (NGII HD road map, KOGL Type 1): A2 toll lanes, A1 booths, B2 kerb lines;
//     public/korea (carriageways, stop and shop names), public/data/korea-highway.json (mapped booth clusters).
// Measured: place and heading, number, order and spacing of the lanes, which are Hi-Pass, the islands between them, blue lines.
// Estimated: names taken from stops and shops near by, the booths, islands the survey has no lines for (measured = false).
// Use: node scripts/build-toll-gates.mjs [--root=survey-3d] [--check]
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { surveyFeatures, surveyReader } from './lib/survey-features.mjs';
import { isTollLane, tollLanes } from './lib/regional-tolls/lanes.mjs';
import { laneRows, plazas, realRows } from './lib/regional-tolls/rows.mjs';
import { blue, boothOf, hasBlue, isKerbLine, islands } from './lib/regional-tolls/islands.mjs';
import { carriageways, clearOf } from './lib/regional-tolls/game-roads.mjs';
import { mapped, namedPoints, nameNear, townNames } from './lib/regional-tolls/known-places.mjs';
import { landmarkPlaces } from './lib/landmark-places.mjs';
import { crossings } from './lib/regional-tolls/plane.mjs';
import { seoulChunk } from './lib/korea-cells.mjs';
import { encodeGates, SECTIONS } from '../public/traffic-ext/toll-gates/codec.js';

const root = new URL('../', import.meta.url), OUT = new URL('public/data/toll-gates.bin', root), json = f => JSON.parse(readFileSync(new URL('public/data/' + f, root)));
const reader = surveyReader({ root: process.argv.find(a => a.startsWith('--root='))?.slice(7) }), SPAN = 75, BESIDE = 8;

const links = [], booths = [];
for (const f of surveyFeatures(reader, { A1: () => true, A2: () => true })) {
  if (f.layer === 'A1') { if (f.p.nodetype === '9') booths.push(f.parts[0][0]); } else if (isTollLane(f.p)) links.push({ p: f.p, P: f.parts[0] });
}
const all = plazas(realRows(laneRows(tollLanes(links, booths)))).filter(p => !seoulChunk(Math.floor(p.f.x / 500), Math.floor(p.f.z / 500)));
const over = (b, p) => b[0] < p.f.x + SPAN && b[2] > p.f.x - SPAN && b[1] < p.f.z + SPAN && b[3] > p.f.z - SPAN;
const lines = [...surveyFeatures(reader, { B2: b => all.some(p => over(b, p)) })].filter(l => isKerbLine(l.p));

const { tolls } = json('korea-highway.json');
const towns = townNames(json('kr-dong-points.json').names.flatMap(n => n.split('|').slice(1)), json('regional-names.json').names.map(n => n[0]));
const named = namedPoints(new URL('public/korea', root).pathname, towns);
// A plaza that a landmark model already shows keeps its fee and its slow approach, and is not drawn a second time.
const models = landmarkPlaces(/^toll-/), MODEL = 130;
const count = { plazas: 0, own: 0, replaced: 0, named: 0, lanes: 0, hipass: 0, islands: 0, measured: 0, onRoad: 0, noRoad: 0 }, gates = [];
for (const p of all) {
  const { f, lanes } = p, L = lines.filter(l => over(l.box, p)), roads = carriageways(f, 95, Array.from({ length: 13 }, (_, i) => (i - 6) * 4));
  let lo = lanes[0].o - 1.9, hi = lanes.at(-1).o + 1.9;
  const here = roads.filter(r => r.v === 0 && r.o > lo - BESIDE && r.o < hi + BESIDE);
  // No carriageway of the game comes through: nobody could drive there.
  if (!here.length) { count.noRoad++; continue; }
  for (const r of here) { lo = Math.min(lo, r.o - r.half); hi = Math.max(hi, r.o + r.half); }
  const built = islands(p, L.map(l => l.parts[0])), kept = built.map(s => clearOf(s, roads)).filter(Boolean).map(s => ({ ...s, booths: boothOf(p, s) }));
  const i = mapped(p, tolls), was = i < 0 ? '' : tolls[i][1] + ',' + tolls[i][2], name = i >= 0 && tolls[i][0] || nameNear(named, f.x, f.z), B = L.filter(l => blue(l.p)).map(l => l.parts[0]);
  const own = models.some(m => Math.hypot(m.x - f.x, m.z - f.z) < MODEL); count.own += own ? 1 : 0;
  gates.push({ name, own, x: f.x, z: f.z, angle: p.angle, lo, hi, express: lanes.some(l => l.rank === 1), bridge: here.some(r => r.bridge), was, islands: kept,
    lanes: lanes.map(l => ({ ...l, blue: l.hipass && hasBlue(l, p, B), path: SECTIONS.map(v => { const o = [...crossings(l.P, f, v)].sort((a, b) => Math.abs(a - l.o) - Math.abs(b - l.o))[0]; return o === undefined || Math.abs(o - l.o) > 14 ? null : o; }) })) });
  count.plazas++; count.replaced += was ? 1 : 0; count.named += name ? 1 : 0; count.lanes += lanes.length; count.hipass += lanes.filter(l => l.hipass).length;
  count.islands += kept.length; count.measured += kept.filter(s => s.measured).length; count.onRoad += built.length - kept.length;
}
gates.sort((a, b) => a.x - b.x || a.z - b.z);
const bytes = Buffer.from(encodeGates(gates));
console.log(JSON.stringify({ ...count, bytes: bytes.length }));
if (process.argv.includes('--check')) {
  if (!existsSync(OUT) || Buffer.compare(bytes, readFileSync(OUT))) { console.error('toll-gates.bin is out of date: run node scripts/build-toll-gates.mjs'); process.exit(1); }
} else writeFileSync(OUT, bytes);
