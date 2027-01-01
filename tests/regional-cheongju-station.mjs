// [BLDG-A] V86 Cheongju station hall (gpu-a shots-1215-d: no station near Cheongju; the station is not on a KTX or SRT line and its OSM hall,
// way 445322244, is tagged building=yes, so scripts/bake-station-halls.mjs skipped it).
//  1. the bake lists 청주 in EXTRA with that way id, and --check passes (skipped without raw, as the other OSM bakes)
//  2. public/props-ext/station-halls.json has the 청주 row: that way, within 60 m of the OSM station point 36.647102,127.392339, an area
//     of 300 m2 or more, a front edge 10 m or longer, a forecourt; every other row is the same as before (the EXTRA list grew only)
//  3. buildHalls draws it: a glass front, mullions, a canopy and a name board, all finite, near the row centre
// Run: node tests/regional-cheongju-station.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { execFileSync } from 'node:child_process';

// 1) bake
const BAKE = fs.readFileSync('scripts/bake-station-halls.mjs', 'utf8');
assert.ok(/\['청주', 36\.647102, 127\.392339, 'Chungbuk line', 445322244\]/.test(BAKE), 'EXTRA 청주 with the OSM hall way');
assert.ok(/tg\.building !== 'train_station' && \+m\[1\] !== s\.way/.test(BAKE), 'an EXTRA way id is taken whatever its building tag');
execFileSync(process.execPath, ['scripts/bake-station-halls.mjs', '--check'], { stdio: 'pipe' });
console.log('[PASS] 1. bake');

// 2) row
const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8')), O = manifest.origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const J = JSON.parse(fs.readFileSync('public/props-ext/station-halls.json', 'utf8'));
const r = J.s.find(q => q[0] === '청주');
assert.ok(r, 'the 청주 row');
const [, cx, cz, F, fi, h, , , , depth, , , way] = r;
assert.equal(way, 445322244, 'OSM way');
const [sx, sz] = toXZ(36.647102, 127.392339);
assert.ok(Math.hypot(cx - sx, cz - sz) < 60, `centre ${Math.hypot(cx - sx, cz - sz).toFixed(0)} m from the station point`);
let A = 0; const m = F.length / 2; for (let i = 0, j = m - 1; i < m; j = i++) A += F[2 * j] * F[2 * i + 1] - F[2 * i] * F[2 * j + 1];
assert.ok(Math.abs(A / 2) >= 300, `area ${Math.abs(A / 2).toFixed(0)} m2`);
const j = (fi + 1) % m, L = Math.hypot(F[2 * j] - F[2 * fi], F[2 * j + 1] - F[2 * fi + 1]);
assert.ok(L >= 10, `front ${L.toFixed(1)} m`);
assert.ok(h > 0 && depth.length > 0 && depth.every(d => d >= 0), 'height and forecourt depths');
assert.equal(J.s.length, 30, 'one row more than the 29 halls before');
assert.ok(!manifest.chunks[Math.floor(cx / 500) + ',' + Math.floor(cz / 500)], 'a regional chunk');
console.log(`[info] 청주 hall: area ${Math.abs(A / 2).toFixed(0)} m2, front ${L.toFixed(0)} m, h ${h} m`);
console.log('[PASS] 2. row');

// 3) drawn
{
  const { buildHalls } = await import('../public/props-ext/station-halls.js');
  const SRC = fs.readFileSync('public/props-ext/station-halls.js', 'utf8');
  const col = n => JSON.parse(new RegExp(n + ' = (\\[[^\\]]*\\])').exec(SRC)[1].replace(/(^|[^\d])\./g, '$10.'));
  const b = buildHalls(THREE, [r], cx, cz, () => 40), nv = b.P.length / 3;
  assert.ok(nv > 0 && [...b.P].every(Number.isFinite), 'finite geometry');
  for (let i = 0; i < nv; i++) assert.ok(Math.hypot(b.P[3 * i] - cx, b.P[3 * i + 2] - cz) < 120, 'near the hall');
  const count = c => { let k = 0; for (let i = 0; i < nv; i++) if (c.every((v, q) => Math.abs(b.C[3 * i + q] - v) < 0.02)) k++; return k; };
  const n = Object.fromEntries(['C_GLASS', 'C_MULL', 'C_CAN', 'C_BOARD'].map(k => [k, count(col(k))]));
  for (const k in n) assert.ok(n[k] > 0, `${k} drawn`);
  console.log(`[info] 청주 hall vertices ${nv}: ${JSON.stringify(n)}`);
  console.log('[PASS] 3. buildHalls draws the hall');
}
console.log('=== REGIONAL CHEONGJU STATION TESTS PASSED ===');
