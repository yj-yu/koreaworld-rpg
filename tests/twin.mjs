// Digital twin panel (public/twin) contract: sun times vs KASI almanac, PM grades, chunk decoder parity with
// src/chunk-decode.js, GeoJSON export with provenance, provenance ids exist in the source registry,
// validation table freshness, and zero start-up cost (nothing in src imports the panel).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import * as T from '../public/twin/twin-core.js';
import { decodeChunk } from '../src/chunk-decode.js';

const SEOUL = [37.5665, 126.978];
const min = (d, hh, mm) => { const k = new Date(d.valueOf() + 9 * 36e5); return Math.abs(k.getUTCHours() * 60 + k.getUTCMinutes() - (hh * 60 + mm)); };

// KASI almanac, Seoul: 2026-12-11 rise 07:37 set 17:14; 2026-06-21 rise 05:11 set 19:57 (tolerance 3 min)
{
  const w = T.sunTimes(new Date('2026-12-11T03:00:00Z'), ...SEOUL), s = T.sunTimes(new Date('2026-06-21T03:00:00Z'), ...SEOUL);
  assert.ok(min(w.rise, 7, 37) <= 3 && min(w.set, 17, 14) <= 3, `winter ${T.kst(w.rise)} ${T.kst(w.set)}`);
  assert.ok(min(s.rise, 5, 11) <= 3 && min(s.set, 19, 57) <= 3, `summer ${T.kst(s.rise)} ${T.kst(s.set)}`);
  const noon = T.sunPosition(new Date('2026-06-21T03:30:00Z'), ...SEOUL);
  assert.ok(Math.abs(noon.alt - 75.9) < 1 && noon.az > 160 && noon.az < 200, 'summer noon altitude ' + noon.alt);
  assert.equal(T.sceneForSun(T.sunPosition(new Date('2026-12-11T14:00:00Z'), ...SEOUL)), 'night');
  assert.equal(T.sceneForSun(T.sunPosition(new Date('2026-12-11T03:30:00Z'), ...SEOUL)), 'noon');
  assert.equal(T.sceneForSun(T.sunPosition(new Date('2026-12-11T07:50:00Z'), ...SEOUL)), 'sunset');
  assert.equal(T.sceneForSun(T.sunPosition(new Date('2026-12-10T23:00:00Z'), ...SEOUL)), 'morning');
}

// Ministry of Environment grades and game weather mapping
assert.deepEqual([15, 16, 35, 36, 75, 76].map(v => T.pmGrade(v, 'pm25')), [0, 1, 1, 2, 2, 3]);
assert.deepEqual([30, 31, 80, 81, 150, 151].map(v => T.pmGrade(v, 'pm10')), [0, 1, 1, 2, 2, 3]);
assert.equal(T.weatherModeFor({ code: 61, wind: 1 }, { pm25: 80 }), 'rain');
assert.equal(T.weatherModeFor({ code: 73 }, null), 'snow');
assert.equal(T.weatherModeFor({ code: 1, wind: 2 }, { pm25: 40, pm10: 20 }), 'haze');
assert.equal(T.weatherModeFor({ code: 0, wind: 9 }, { pm25: 5 }), 'wind');
assert.equal(T.weatherModeFor({ code: 0, wind: 2 }, { pm25: 5, pm10: 10 }), 'clear');
const met = T.parseMeteo({ current: { time: '2026-12-11T12:00', temperature_2m: 3.2, weather_code: 3, wind_speed_10m: 2.1 } });
assert.equal(met.temp, 3.2); assert.ok(Number.isNaN(met.rh));
assert.ok(T.meteoUrl(37.5, 127).startsWith('https://api.open-meteo.com/') && T.airUrl(37.5, 127).includes('pm2_5'));

// Chunk decoder parity and GeoJSON export
const M = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const files = ['0,0', '-9,9', '13,10'].map(k => M.chunks[k]).filter(Boolean);
assert.ok(files.length >= 2, 'test chunks exist');
let est = 0;
for (const c of files) {
  const b = fs.readFileSync('public/chunks/' + c.file), ab = b.buffer.slice(b.byteOffset, b.byteOffset + b.length);
  const a = T.decodeChunk(ab), r = decodeChunk(ab);
  assert.equal(a.buildings.length, r.buildings.length); assert.equal(a.roads.length, r.roads.length);
  a.buildings.forEach((x, i) => { const y = r.buildings[i]; assert.ok(Math.abs(x.h - y.h) < 1e-6 && x.k === y.k && x.hEst === y.hEst && x.flags === y.flags && x.pts.length === y.pts.length && Math.abs(x.pts[0] - y.pts[0]) < 1e-3); });
  a.roads.forEach((x, i) => { const y = r.roads[i]; assert.ok(x.c === y.c && Math.abs(x.w - y.w) < 1e-6 && x.pts.length === y.pts.length); });
  const g = T.chunkGeoJSON(a, M.origin, M);
  assert.equal(g.features.length, a.buildings.length + a.roads.length);
  assert.equal(new Set(g.features.map(f => f.id)).size, g.features.length, 'unique ids');
  for (const f of g.features) {
    const c0 = f.geometry.type === 'Polygon' ? f.geometry.coordinates[0][0] : f.geometry.coordinates[0];
    assert.ok(c0[0] > 126.6 && c0[0] < 127.3 && c0[1] > 37.3 && c0[1] < 37.8, 'inside Seoul ' + c0);
    if (f.geometry.type === 'Polygon') { const ring = f.geometry.coordinates[0]; assert.deepEqual(ring[0], ring.at(-1)); assert.ok(f.properties.height_sources && f.properties.footprint_sources); if (f.properties.height_estimated) est++; }
  }
  assert.ok(g.metadata.license.includes('ODbL') && g.metadata.attribution.includes('OpenStreetMap'));
  if (a.buildings.length) {
    const b0 = a.buildings[0]; let cx = 0, cz = 0; const n = b0.pts.length / 2; for (let i = 0; i < n; i++) { cx += b0.pts[i * 2] / n; cz += b0.pts[i * 2 + 1] / n; }
    if (T.inRing(b0.pts, cx, cz)) assert.equal(T.pickBuilding(a.buildings, cx, cz, 1, 0), 0);
  }
}
assert.ok(est >= 0);

// Provenance ids used by the core all exist in the registry; every source has a license
const SRC = JSON.parse(fs.readFileSync('public/data/twin/sources.json', 'utf8')), ids = new Set(SRC.sources.map(s => s.id));
const pv = T.buildingProvenance({ hEst: 1, k: 3 }, M), pv2 = T.buildingProvenance({ hEst: 0, k: 1 }, M);
for (const id of [...pv.footprint, ...pv.height, ...pv2.height, ...T.roadProvenance().geometry]) assert.ok(ids.has(id), 'registry has ' + id);
for (const s of SRC.sources) assert.ok(s.license && s.name && s.en && ['live', 'static', 'validation', 'model'].includes(s.kind), s.id);

// Validation table is fresh and honest: calibrated rows are labelled, held out rows exist, intervals contain the value
execFileSync(process.execPath, ['scripts/build-twin-validation.mjs', '--check'], { stdio: 'inherit' });
const V = JSON.parse(fs.readFileSync('public/data/twin/validation.json', 'utf8'));
const all = V.groups.flatMap(g => g.rows);
assert.ok(all.length >= 25 && all.some(r => r.type === 'held-out') && all.some(r => r.type === 'emergent') && all.some(r => r.type === 'calibrated'));
for (const r of all) { assert.ok(Number.isFinite(r.sim) && Number.isFinite(r.target), r.name); if (r.lo != null) assert.ok(r.lo <= r.sim + 1e-9 && r.sim <= r.hi + 1e-9, r.name); assert.ok(['good', 'ok', 'weak'].includes(T.rowError(r).cls)); }
assert.ok(V.coverage.buildings > 600000 && V.coverage.heightSurveyedShare > 0.5 && V.coverage.heightSurveyedShare < 1);
assert.ok(V.limits.length >= 3);

// Zero start-up cost: only index.html's tiny loader names the module; no src file imports it
const srcFiles = (d => { const out = []; const walk = p => { for (const e of fs.readdirSync(p, { withFileTypes: true })) e.isDirectory() ? walk(p + '/' + e.name) : out.push(p + '/' + e.name); }; walk(d); return out; })('src');
for (const f of srcFiles) assert.ok(!fs.readFileSync(f, 'utf8').includes('twin/twin'), f + ' must not load the twin panel');
const html = fs.readFileSync('index.html', 'utf8');
assert.ok(html.includes("twin/twin.js") && html.includes('data-sim="twin"'));

console.log('twin ok:', all.length, 'validation rows,', SRC.sources.length, 'sources, sun and chunk parity checked');
