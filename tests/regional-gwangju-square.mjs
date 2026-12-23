// [BLDG-A] V88 civic squares (gpu-a shots-1215-g Gwangju Chungjang-ro cr0 to cr4: the Asia Culture Center landmark 185 to 384 m away
// and never seen; the 5.18 square in front of it an open stone square with no fountain, the old provincial hall a plain block).
// Harness of tests/regional-soyang-skywalk.mjs (copied): real worker-built regional chunks, ground from korea-stream macroHeightAt.
//  1. data: scripts/bake-civic-squares.mjs --check (skipped without raw, as the other OSM bakes); no text in the data; the 5.18 row: the
//     fountain inside the square, the hall outside it, the hall front facing the square
//  2. civic-squares.js on the chunk of the square: a rim piece on every fountain edge, its top over the ground; 20 or more water tiles,
//     all inside the fountain; 13 jets; 4 or more portico columns and 3 steps, off chunk buildings and roads; counts within maxCount;
//     deterministic; finite
//  3. the gpu-a spots: A 35.145528,126.920400 heading 0, south of the gwangju-acc hero landmark (public/data/world-static.json), off
//     buildings and roads, its view to the landmark free of chunk buildings over the eye until the exclusion radius on the middle and
//     5, 10 and 15 m either side; B 35.147555,126.919159 heading 131 on the square (not in the fountain), the fountain and the hall front
//     ahead (from the square the 15 m hall stands between the square and the landmark)
//  4. the module uses only the bundle's L.THREE members and is loaded through the bundle (civicProps chain, after the skywalks group)
// Run: node tests/regional-gwangju-square.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { execFileSync } from 'node:child_process';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ROOF_PALETTE } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { CIVIC_SQUARES } from '../public/props/civic-squares-data.js';
import { mid, frontOf, RIM_H, HALL_OWN } from '../public/props/civic-squares.js';

const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8')), O = manifest.origin;
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const pipF = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if ((P[i + 1] > z) !== (P[j + 1] > z) && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c; return c; };

// 1) data
execFileSync(process.execPath, ['scripts/bake-civic-squares.mjs', '--check'], { stdio: 'pipe' });
{ const t = fs.readFileSync('public/props/civic-squares-data.js', 'utf8'); assert.ok(!/[가-힣]/.test(t), 'no text in the data'); }
const row = CIVIC_SQUARES.find(r => r[0] === 'gwangju-518');
assert.ok(row, 'the 5.18 square row');
const [, SQ, F, HA] = row, [CX, CZ] = mid(SQ), [FX, FZ] = mid(F), [HX, HZ] = mid(HA);
assert.ok(pipF(FX, FZ, SQ), 'fountain inside the square');
assert.ok(!pipF(HX, HZ, SQ), 'hall outside the square');
{ const [ax, az, , , FL, ux, uz, nx, nz] = frontOf(row), mx = ax + ux * FL / 2, mz = az + uz * FL / 2, d = Math.hypot(CX - mx, CZ - mz); assert.ok((nx * (CX - mx) + nz * (CZ - mz)) / d > 0.8 && FL >= 10, 'hall front faces the square'); }
console.log('[PASS] 1. data');

// 2) worker chunks
const siteKeys = [[Math.floor(CX / 500), Math.floor(CZ / 500)].join(',')];
const keys = [...new Set(siteKeys.flatMap(k => { const [tx, tz] = k.split(',').map(Number), o = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) o.push(`${tx + a},${tz + b}`); return o; }))].sort();
const origFetch = globalThis.fetch;
globalThis.fetch = async url => {
  const s = String(url);
  if (s.endsWith('korea-overview.bin')) { const b = fs.readFileSync('public/data/korea-overview.bin'); return { ok: true, arrayBuffer: async () => ab(b) }; }
  if (s.endsWith('korea-atlas.json')) return { ok: true, json: async () => JSON.parse(fs.readFileSync('public/data/korea-atlas.json', 'utf8')) };
  const i = s.indexOf('korea/');
  if (i >= 0) { const fp = path.join('public', s.slice(i)); if (!fs.existsSync(fp)) return { ok: false, status: 404 }; const b = fs.readFileSync(fp); return { ok: true, status: 200, arrayBuffer: async () => ab(b) }; }
  return new Response(null, { status: 404 });
};
const raws = [];
let kr;
try {
  kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() }); await kr.readyP;
  for (const k of keys) { const [tx, tz] = k.split(',').map(Number); if (manifest.chunks[k]) continue; raws.push({ tx, tz, buf: (await kr.buildChunk(tx, tz)).raw }); }
} finally { globalThis.fetch = origFetch; }
let last, rr;
const ready = new Promise(r => { rr = r; });
globalThis.self = { location: { href: 'https://example.test/src/chunk-worker.js' }, postMessage(v) { last = v; if (v.type === 'ready') rr(); } };
globalThis.postMessage = (...a) => globalThis.self.postMessage(...a);
globalThis.fetch = async () => ({ json: async () => ({ circles: [] }) });
const built = [];
try {
  await import('../src/chunk-worker.js');
  self.onmessage({ data: { type: 'init', grid: { x0: -25000, z0: -25000, nx: 2, nz: 2, cell: 50000 }, tables: WORKER_TABLES, roofPalette: ROOF_PALETTE } });
  await ready;
  for (const r of raws) { last = null; self.onmessage({ data: { type: 'build', lod: 'near', buffer: r.buf.slice(0) } }); assert.equal(last?.type, 'built'); built.push({ ...r, coll: last.coll, roadSegs: last.roadSegs }); }
} finally { delete globalThis.self; globalThis.fetch = origFetch; }
const sp = await import('../src/street-props.js');
const bundleSrc = fs.readFileSync('src/street-props-bundle.js', 'utf8');
const LT = /const L = \{ THREE: \{ ([^}]*) \}/.exec(bundleSrc)?.[1].split(',').map(s => s.trim());
const L = { THREE: Object.fromEntries(LT.map(k => [k, THREE[k]])), createStreetProps: sp.createStreetProps, pip: sp.pip, hash: sp.hash, run: sp.run, ring: sp.ring, edge: sp.edge, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg };
const CM = (await import('../public/props/civic-squares.js')).make(L);
const byKey = new Map(built.map(c => [`${c.tx},${c.tz}`, c]));
const H = (x, z) => kr.macroHeightAt(x, z);
const ctxOf = c => {
  const nb = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const q = byKey.get(`${c.tx + a},${c.tz + b}`); if (q) nb.push(q); }
  const blds = nb.flatMap(q => q.coll.filter(b => sp.isBldg(b) && b.pts)), roads = nb.flatMap(q => q.roadSegs || []);
  const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
  return { tx: c.tx, tz: c.tz, bAt, rd, H };
};
const c = byKey.get(siteKeys[0]); assert.ok(c, 'regional chunk');
// The old provincial office has its own model, so by default only the fountain is drawn; `hallOwn` empty checks the generic hall front.
{ const o = CM.civic(ctxOf(c)), s = CM.civicSteps.last; assert.ok(HALL_OWN.has('gwangju-518') && !o.round.length && !s.columns && !s.steps && s.jets === 13 && s.rim === F.length / 2, 'fountain only beside the modelled hall'); }
const ctx = { ...ctxOf(c), own: [], hallOwn: new Set() }, out = CM.civic(ctx), st = CM.civicSteps.last;
assert.deepEqual(CM.civic(ctx), out, 'deterministic');
for (const it of [...out.boxes, ...out.round]) assert.ok([it.x, it.y, it.z, it.yaw, ...it.s, ...it.col].every(Number.isFinite) && it.s.every(v => v > 0), 'finite');
console.log(`[info] civic items ${JSON.stringify(st)}`);
assert.equal(st.rim, F.length / 2, 'a rim piece on every fountain edge');
assert.ok(st.water >= 20 && st.jets === 13 && st.columns >= 4 && st.steps === 3, 'every part drawn');
let hi = -Infinity; for (let i = 0; i < F.length; i += 2) hi = Math.max(hi, H(F[i], F[i + 1]));
const water = out.boxes.filter(b => Math.abs(b.s[1] - 0.1) < 1e-6);
assert.equal(water.length, st.water);
for (const b of water) assert.ok(pipF(b.x, b.z, F), 'water inside the fountain');
const rim = out.boxes.filter(b => Math.abs(b.s[0] - 0.6) < 1e-6);
for (const b of rim) assert.ok(Math.abs(b.y + b.s[1] / 2 - (hi + RIM_H)) < 1e-6, 'rim top over the ground');
const cols = out.round.filter(r => r.s[0] > 0.3 && r.s[1] > 5);
assert.equal(cols.length, st.columns);
const inBld = (x, z) => ctx.bAt(x, z).some(o => sp.isBldg(o) && o.pts && sp.pip(x, z, o.pts));
for (const r of cols) assert.ok(!inBld(r.x, r.z) && !ctx.rd(r.x, r.z, 0.4, 6), 'columns off buildings and roads');
const MC = [...fs.readFileSync('public/props/civic-squares.js', 'utf8').matchAll(/maxCount: (\d+)/g)].map(m => +m[1]);
assert.ok(MC.length === 2 && out.boxes.length <= MC[0] && out.round.length <= MC[1], `${out.boxes.length} boxes, ${out.round.length} round within maxCount ${MC}`);
console.log(`[info] ${out.boxes.length} boxes, ${out.round.length} round (maxCount ${MC.join(', ')})`);
console.log('[PASS] 2. civic-squares.js on the real chunk');

// 3) the gpu-a spots
{
  const ws = JSON.parse(fs.readFileSync('public/data/world-static.json', 'utf8')), lm = ws.heroLandmarks.find(l => l.id === 'gwangju-acc');
  assert.ok(lm, 'gwangju-acc landmark');
  const allB = built.flatMap(q => q.coll.filter(b => sp.isBldg(b) && b.pts)), bA = sp.gridIndex(allB, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
  const rdAll = sp.run(sp.roadIndex(built.flatMap(q => q.roadSegs || []), 9, undefined, 0.3));
  const inB = (x, z) => bA(x, z).some(b => sp.pip(x, z, b.pts));
  const brgOf = (sx, sz, tx, tz) => (Math.atan2(tx - sx, -(tz - sz)) * 180 / Math.PI + 360) % 360, near = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
  // A: south of the landmark, the view to it free of chunk buildings over the eye on 7 lines (0, 5, 10, 15 m either side at the landmark)
  //   until its exclusion radius
  const [lx, lz] = toXZ(lm.lat, lm.lon), [ax, az] = toXZ(35.145528, 126.9204), eye = H(ax, az) + 1.7, d = Math.hypot(lx - ax, lz - az), ux = (lx - ax) / d, uz = (lz - az) / d;
  assert.ok(!inB(ax, az) && !rdAll(ax, az, 0.3, 5), 'spot A off buildings and roads');
  for (const o of [-15, -10, -5, 0, 5, 10, 15]) for (let s = 1; s < d - lm.exclusionRadius; s += 1) {
    const x = ax + ux * s - uz * o * s / d, z = az + uz * s + ux * o * s / d;
    assert.ok(!bA(x, z).some(b => b.top + H(x, z) > eye && sp.pip(x, z, b.pts)), `spot A view line ${o} clear at ${s} m`);
  }
  assert.ok(near(brgOf(ax, az, lx, lz), 0) < 15, 'spot A heading 0 faces the landmark');
  // B: on the square, the fountain ahead and the hall front beyond it within 20 degrees of heading 131
  const [bx, bz] = toXZ(35.147555, 126.919159), [, , , , FL, fux, fuz] = frontOf(row), hx = HA[2 * row[4]] + fux * FL / 2, hz = HA[2 * row[4] + 1] + fuz * FL / 2;
  assert.ok(pipF(bx, bz, SQ) && !pipF(bx, bz, F) && !inB(bx, bz), 'spot B on the square, off the fountain and buildings');
  assert.ok(near(brgOf(bx, bz, FX, FZ), 131) < 20 && near(brgOf(bx, bz, hx, hz), 131) < 20, 'spot B faces the fountain and the hall front');
  console.log(`[info] spot A ${d.toFixed(0)} m from the landmark; spot B ${Math.hypot(FX - bx, FZ - bz).toFixed(0)} m from the fountain, ${Math.hypot(hx - bx, hz - bz).toFixed(0)} m from the hall front`);
  console.log('[PASS] 3. the gpu-a spots');
}

// 4) bundle
const used = [...new Set([...fs.readFileSync('public/props/civic-squares.js', 'utf8').matchAll(/THREE\.(\w+)/g)].map(m => m[1]))];
assert.deepEqual(used.filter(u => !LT.includes(u)), [], `THREE members in the bundle L.THREE (${used.join(', ')})`);
assert.ok(/ext\(o, 'skywalks\.js'\)\), ext\(o, 'civic-squares\.js'\)\)/.test(bundleSrc), 'loaded through the bundle after the skywalks group');
console.log('[PASS] 4. bundle');
console.log('=== REGIONAL GWANGJU SQUARE TESTS PASSED ===');
process.exit(0);
