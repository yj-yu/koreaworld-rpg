#!/usr/bin/env node
// Surveyed service areas and rest stops outside Seoul: public/props/rest-survey/tiles/*.bin (format: ../codec.js there).
// In: survey-3d of the data-hdmap branch (NGII HD road map, KOGL Type 1): A4 outlines with names and facility flags, A2 lanes into,
//     through and out of them, B2 and B3 paint; public/korea (roads, buildings), public/data/fuel-*.bin, public/props/rest-areas.json.
// Measured and estimated parts: see the codec. After it run node scripts/bake-regional-rest-areas.mjs, which lists new service areas.
// Use: node scripts/build-rest-survey.mjs [--root=survey-3d] [--check]
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { surveyFeatures, surveyReader } from './lib/survey-features.mjs';
import { frame, thin } from './lib/regional-tolls/plane.mjs';
import { boxOf, inside, LANES, restSites, STOP, travel } from './lib/regional-rests/sites.mjs';
import { around, mainRoad } from './lib/regional-rests/surroundings.mjs';
import { ramps, strips } from './lib/regional-rests/paving.mjs';
import { bayRuns, BIG, CAR, EV } from './lib/regional-rests/bays.mjs';
import { placeBuildings, FUEL, HALL, TOILET } from './lib/regional-rests/buildings.mjs';
import { seoulChunk } from './lib/korea-cells.mjs';
import { landmarkPlaces } from './lib/landmark-places.mjs';
import { decodeFuel } from '../public/traffic-ext/fuel-stations.js';
import { encodeRests, TILE, tileOf } from '../public/props/rest-survey/codec.js';

const root = new URL('../', import.meta.url), OUT = new URL('public/props/rest-survey/tiles/', root), { hypot, floor } = Math;
const reader = surveyReader({ root: process.argv.find(a => a.startsWith('--root='))?.slice(7) }), areas = [], lanes = [];
for (const f of surveyFeatures(reader, { A2: () => true, A4: () => true })) {
  if (f.layer === 'A4') { if (f.p.subtype === '1' || f.p.subtype === '2') areas.push({ p: f.p, R: f.parts[0] }); } else if (LANES[f.p.linktype]) lanes.push({ p: f.p, P: f.parts[0] });
}
const all = restSites(areas, lanes).filter(s => !seoulChunk(floor(s.ring[0][0] / 500), floor(s.ring[0][1] / 500)));
for (const s of all) s.box = boxOf(s.ring, 5);
const touch = b => all.some(s => b[0] < s.box[2] && b[2] > s.box[0] && b[1] < s.box[3] && b[3] > s.box[1]), paint = [...surveyFeatures(reader, { B2: touch, B3: touch })];

// Sites of the present list keep their id: it is what the landmark halls, the visits and the people go by.
const listed = JSON.parse(readFileSync(new URL('public/props/rest-areas.json', root))).sites.filter(s => !s.survey), fuel = ['fuel-stations', 'fuel-osm'].flatMap(f => { const { n, s } = decodeFuel(new Uint8Array(readFileSync(new URL(`public/data/${f}.bin`, root))).buffer); return Array.from({ length: n }, (_, i) => [s[i * 7], s[i * 7 + 1], s[i * 7 + 6]]); });
const halls = landmarkPlaces(/^rest-/).flatMap(l => l.boxes);
const count = { service: 0, stops: 0, listed: 0, noRoad: 0, noHeading: 0, cars: 0, big: 0, ev: 0, halls: 0, toilets: 0, fuel: 0 }, tiles = new Map(), claimed = new Set();
for (const s of all) {
  const stop = s.kind === STOP, u = travel(s), cx = (s.box[0] + s.box[2]) / 2, cz = (s.box[1] + s.box[3]) / 2; if (!u) { count.noHeading++; continue; }
  const r = hypot(s.box[2] - s.box[0], s.box[3] - s.box[1]) / 2, near = around(cx, cz, r + 420, halls), road = mainRoad(near, cx, cz, u); if (!road) { count.noRoad++; continue; }
  const f = s.f = frame(road.x, road.z, road.ux, road.uz);
  // Sites of the old list name a point on the road and a side of it. The survey decides the side.
  let id = -1, bd = 260; if (!stop) for (const q of listed) { const px = q.o[0] + q.n[0] * Math.max(60, q.d), pz = q.o[1] + q.n[1] * Math.max(60, q.d), on = inside(px, pz, s.ring) ? 0 : hypot(px - cx, pz - cz); if (on < bd && !claimed.has(q.id)) { bd = on; id = q.id; } }
  if (id >= 0) { claimed.add(id); count.listed++; }
  const mine = paint.filter(p => p.box[0] < s.box[2] && p.box[2] > s.box[0] && p.box[1] < s.box[3] && p.box[3] > s.box[1]);
  const lines = mine.filter(p => p.layer === 'B2' && ['501', '503', '505', '506', '515', '531'].includes(p.p.kind)), P = lines.map(l => l.parts[0]);
  const { runs, taken } = bayRuns(s, near, { lines: P, areas: mine.filter(p => p.layer === 'B3' && p.p.type === '5').map(p => p.parts[0]) }, stop);
  // Chargers take the last bays of the longest row, an estimate like the bays.
  if (s.ev) { const row = runs.filter(q => q.kind === CAR).sort((p, q) => q.n - p.n)[0], n = row && Math.min(stop ? 2 : 4, row.n); if (n) { runs.push({ ...row, kind: EV, x: row.x + row.dx * 2.5 * (row.n - n), z: row.z + row.dz * 2.5 * (row.n - n), n }); row.n -= n; if (!row.n) runs.splice(runs.indexOf(row), 1); } }
  s.fuelNear = fuel.some(([x, z, ev]) => !ev && (inside(x, z, s.ring) || hypot(x - cx, z - cz) < r));
  const buildings = placeBuildings(s, f, near, taken), key = tileOf(road.x, road.z), has = k => buildings.some(b => b.kind === k);
  const kept = lines.map(l => ({ yellow: l.p.type?.[0] === '1', P: thin(l.parts[0], .25) })).filter(l => l.P.length > 1 && l.P.filter(p => inside(...p, s.ring)).length * 2 > l.P.length);
  if (!tiles.has(key)) tiles.set(key, []);
  tiles.get(key).push({ kind: s.kind, id, name: s.name, toward: s.toward, gas: s.gas, lpg: s.lpg, ev: s.ev, toilet: s.toilet, x: road.x, z: road.z, ux: road.ux, uz: road.uz, hw: road.half, ring: thin(s.ring, .25), lines: kept,
    paths: s.paths.map(p => ({ role: p.role, P: thin(p.P, .25) })), ramps: ramps(s, near).map(p => thin(p, .25)), strips: strips(s, f, near, stop), runs, buildings });
  count[stop ? 'stops' : 'service']++; for (const q of runs) count[q.kind === BIG ? 'big' : q.kind === EV ? 'ev' : 'cars'] += q.n;
  count.halls += has(HALL); count.toilets += has(TOILET); count.fuel += has(FUEL);
}
const files = new Map([...tiles].sort().map(([k, l]) => [k + '.bin', Buffer.from(encodeRests(l.sort((a, b) => a.x - b.x || a.z - b.z)))]));
files.set('index.json', Buffer.from(JSON.stringify({ size: TILE, source: 'NGII HD road map (KOGL Type 1), survey-3d 2026-12-13', tiles: [...tiles.keys()].sort() }) + '\n'));
console.log(JSON.stringify({ ...count, tiles: tiles.size, bytes: [...files.values()].reduce((s, b) => s + b.length, 0) }));
if (process.argv.includes('--check')) {
  const bad = [...files].filter(([f, b]) => !existsSync(new URL(f, OUT)) || Buffer.compare(b, readFileSync(new URL(f, OUT)))).map(([f]) => f);
  if (bad.length) { console.error('Out of date: ' + bad.slice(0, 5) + '. Run node scripts/build-rest-survey.mjs'); process.exit(1); }
} else { mkdirSync(OUT, { recursive: true }); for (const f of readdirSync(OUT)) if (!files.has(f)) rmSync(new URL(f, OUT)); for (const [f, b] of files) writeFileSync(new URL(f, OUT), b); }
