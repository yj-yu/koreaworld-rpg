// [BLDG-A] V85 Yeosu Expo (gpu-a shots-1215-b ex0 to ex4 around 34.7530,127.7460: the Expo park drawn as empty grass blocks, no plaza,
// no ring by the sea; the station hall not recognised from any spot).
// Harness of tests/regional-suncheon-wetland.mjs (copied): real worker-built regional chunks.
//  1. data: scripts/bake-expo-site.mjs --check (skipped without raw, as the other OSM bakes); no text in the data; expoGrid over the
//     site: 600 or more paving tiles, all on squares; 500 or more shrubs and 400 or more trees, none on a square or a kept shape (building,
//     car park, pitch, water); the ring 100 to 400 m from the park's squares, its face turned to one of them (within 30 m of the line)
//  2. expo-site.js on the chunks within 900 m of the park (the module's near()): paving, shrubs, trees and one ring of RING_N pieces
//     whose centres lie RING_R m from its centre in one upright plane; no tile, trunk or shrub centre inside a chunk building or on a
//     road; the boxes and domes in the 3 x 3 chunks around ex2 fit the layers' maxCount; deterministic; finite
//  3. the station hall (public/props-ext/station-halls.js buildHalls, the 여수엑스포 row): glass on the edges next to the front, up to
//     WRAP m from each front corner, and none farther along
//  4. the module uses only the bundle's L.THREE members and is loaded through the bundle (civicProps chain, after the royal-tombs and wetlands pair)
// Run: node tests/regional-yeosu-expo.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { execFileSync } from 'node:child_process';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ROOF_PALETTE } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { EXPO_SITES } from '../public/props/expo-site-data.js';
import { expoGrid, RING_R, RING_N } from '../public/props/expo-site.js';

const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8')), O = manifest.origin;
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const pipF = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if ((P[i + 1] > z) !== (P[j + 1] > z) && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c; return c; };
const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz, t = L ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)) : 0; return Math.hypot(ax + dx * t - x, az + dz * t - z); };
const mid = P => { let x = 0, z = 0; for (let i = 0; i < P.length; i += 2) { x += P[i]; z += P[i + 1]; } return [x / (P.length / 2), z / (P.length / 2)]; };

// 1) data
execFileSync(process.execPath, ['scripts/bake-expo-site.mjs', '--check'], { stdio: 'pipe' });
{ const t = fs.readFileSync('public/props/expo-site-data.js', 'utf8'); assert.ok(!/[가-힣]/.test(t.slice(t.indexOf('export const'))), 'no text in the data'); }
const row = EXPO_SITES.find(r => r[0] === 'yeosu-expo');
assert.ok(row, 'the Yeosu Expo site');
const [, park, squares, , keep, , [RX, RZ, RYAW]] = row;
const n = [0, 0, 0];
for (const [x, z, , k] of expoGrid(row, -Infinity, -Infinity, Infinity, Infinity)) {
  n[k]++;
  if (k === 0) assert.ok(squares.some(P => pipF(x, z, P)), 'paving on a square');
  else assert.ok(!squares.some(P => pipF(x, z, P)) && !keep.some(P => pipF(x, z, P)) && pipF(x, z, park), 'planting in the park, off squares and kept shapes');
}
assert.ok(n[0] >= 600 && n[1] >= 500 && n[2] >= 400, `paving ${n[0]}, shrubs ${n[1]}, trees ${n[2]}`);
const sq = squares.map(mid), dSq = Math.min(...sq.map(([x, z]) => Math.hypot(x - RX, z - RZ)));
const fx = Math.sin(RYAW * Math.PI / 180), fz = Math.cos(RYAW * Math.PI / 180);
assert.ok(dSq >= 100 && dSq <= 400, `ring ${dSq.toFixed(0)} m from the nearest square`);
assert.ok(sq.some(([x, z]) => (x - RX) * fx + (z - RZ) * fz > 0 && Math.abs(-(x - RX) * fz + (z - RZ) * fx) < 30), 'the ring faces a square');
console.log(`[info] Yeosu Expo: ${n[0]} paving tiles, ${n[1]} shrubs, ${n[2]} trees; ring ${dSq.toFixed(0)} m from the nearest square`);
console.log('[PASS] 1. data');

// 2) worker chunks
let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
for (let i = 0; i < park.length; i += 2) { x0 = Math.min(x0, park[i]); x1 = Math.max(x1, park[i]); z0 = Math.min(z0, park[i + 1]); z1 = Math.max(z1, park[i + 1]); }
const nearC = (tx, tz) => { const cx = (tx + 0.5) * 500, cz = (tz + 0.5) * 500; return Math.hypot(Math.max(x0 - cx, 0, cx - x1), Math.max(z0 - cz, 0, cz - z1)) < 900; };
const siteKeys = [];
for (let tx = Math.floor((x0 - 900) / 500); tx <= Math.floor((x1 + 900) / 500); tx++) for (let tz = Math.floor((z0 - 900) / 500); tz <= Math.floor((z1 + 900) / 500); tz++) if (nearC(tx, tz)) siteKeys.push(`${tx},${tz}`);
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
const XM = (await import('../public/props/expo-site.js')).make(L);
const byKey = new Map(built.map(c => [`${c.tx},${c.tz}`, c]));
const ctxOf = c => {
  const nb = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const q = byKey.get(`${c.tx + a},${c.tz + b}`); if (q) nb.push(q); }
  const blds = nb.flatMap(q => q.coll.filter(b => sp.isBldg(b) && b.pts)), roads = nb.flatMap(q => q.roadSegs || []);
  const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
  return { tx: c.tx, tz: c.tz, bAt, rd, H: (x, z) => kr.macroHeightAt(x, z) };
};
const S = { pave: 0, shrubs: 0, trees: 0, ring: 0, skipped: 0 }, per = new Map(), ringP = [];
for (const k of siteKeys) {
  const c = byKey.get(k); if (!c) continue;
  const ctx = ctxOf(c), out = XM.expo(ctx), st = XM.expoSteps.last;
  assert.deepEqual(XM.expo(ctx), out, 'deterministic');
  for (const it of [...out.boxes, ...out.domes]) assert.ok([it.x, it.y, it.z, it.yaw, it.roll || 0, ...it.s, ...it.col].every(Number.isFinite) && it.s.every(v => v > 0), 'finite');
  const off = it => !ctx.bAt(it.x, it.z).some(o => sp.isBldg(o) && o.pts && sp.pip(it.x, it.z, o.pts)) && !ctx.rd(it.x, it.z, 0.3, 6);
  for (const it of out.domes) assert.ok(off(it), 'shrubs and crowns off buildings and roads');
  for (const it of out.boxes.filter(b => b.roll === undefined && Math.hypot(b.x - RX, b.z - RZ) > RING_R + 10)) assert.ok(off(it), 'tiles and trunks off buildings and roads');
  ringP.push(...out.boxes.filter(b => b.roll !== undefined));
  per.set(k, [out.boxes.length, out.domes.length]);
  for (const q in S) S[q] += st[q];
}
console.log(`[info] expo items ${JSON.stringify(S)}`);
assert.ok(S.pave >= 600 && S.shrubs >= 500 && S.trees >= 400 && S.ring === 1, 'every part drawn');
assert.equal(ringP.length, RING_N, 'ring pieces');
const ry = ringP.reduce((s, b) => s + b.y, 0) / RING_N, fxr = Math.sin(RYAW * Math.PI / 180), fzr = Math.cos(RYAW * Math.PI / 180);
for (const b of ringP) {
  const dx = b.x - RX, dz = b.z - RZ, across = dx * fzr - dz * fxr, out = dx * fxr + dz * fzr;
  assert.ok(Math.abs(out) < 0.01 && Math.abs(Math.hypot(across, b.y - ry) - RING_R) < 0.05, 'ring pieces on a circle in one upright plane');
}
const [EX, EZ] = toXZ(34.7523, 127.7468), ek = [Math.floor(EX / 500), Math.floor(EZ / 500)];
let b9 = 0, d9 = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const v = per.get(`${ek[0] + a},${ek[1] + b}`); if (v) { b9 += v[0]; d9 += v[1]; } }
const MC = [...fs.readFileSync('public/props/expo-site.js', 'utf8').matchAll(/maxCount: (\d+)/g)].map(m => +m[1]);
assert.ok(MC.length === 2 && b9 <= MC[0] && d9 <= MC[1], `3 x 3 around ex2: ${b9} boxes, ${d9} domes within maxCount ${MC}`);
console.log(`[info] 3 x 3 chunks around ex2: ${b9} boxes, ${d9} domes (maxCount ${MC.join(', ')}); ring centre ${(ry - kr.macroHeightAt(RX, RZ)).toFixed(1)} m over the ground`);
console.log('[PASS] 2. expo-site.js on the real chunks');

// 3) station hall glass round the front corners
{
  const { buildHalls, WRAP } = await import('../public/props-ext/station-halls.js');
  const SRC = fs.readFileSync('public/props-ext/station-halls.js', 'utf8'), CG = JSON.parse(/C_GLASS = (\[[^\]]*\])/.exec(SRC)[1].replace(/\./g, '0.').replace(/00\./g, '0.'));
  const r = JSON.parse(fs.readFileSync('public/props-ext/station-halls.json', 'utf8')).s.find(q => q[0] === '여수엑스포'), H = () => 40;
  const b = buildHalls(THREE, [r], r[1], r[2], H), F = r[3], m = F.length / 2, fi = r[4];
  const E = i => [F[2 * i], F[2 * i + 1], F[2 * ((i + 1) % m)], F[2 * ((i + 1) % m) + 1]];
  const glass = []; for (let i = 0; i < b.P.length / 3; i++) if (CG.every((v, k) => Math.abs(b.C[i * 3 + k] - v) < 0.02)) glass.push([b.P[i * 3], b.P[i * 3 + 2]]);
  const onFront = ([x, z]) => segD(x, z, ...E(fi)) < 0.5;
  const side = glass.filter(p => !onFront(p));
  // along the outline from either front corner, no side glass farther than WRAP m (+ the 0.2 m offsets)
  const [fax, faz, fbx, fbz] = E(fi);
  const along = ([x, z]) => { let best = Infinity; for (const [dir, cx, cz] of [[-1, fax, faz], [1, fbx, fbz]]) { let walked = 0, px = cx, pz = cz; for (let k = 1; k < m && walked < WRAP + 5; k++) { const j = ((fi + dir * k) % m + m) % m, [a1, a2, b1, b2] = E(j), [sx, sz, ex2, ez2] = dir < 0 ? [b1, b2, a1, a2] : [a1, a2, b1, b2]; if (segD(x, z, sx, sz, ex2, ez2) < 0.5) { best = Math.min(best, walked + Math.hypot(x - sx, z - sz)); } walked += Math.hypot(ex2 - sx, ez2 - sz); px = ex2; pz = ez2; } } return best; };
  assert.ok(side.length >= 8, `glass round the front corners (${side.length} vertices)`);
  for (const p of side) assert.ok(along(p) <= WRAP + 0.5, 'side glass within WRAP m of a front corner');
  console.log(`[info] 여수엑스포 hall: ${glass.length} glass vertices, ${side.length} round the corners`);
  console.log('[PASS] 3. station hall glass turns the front corners');
}

// 4) bundle
const used = [...new Set([...fs.readFileSync('public/props/expo-site.js', 'utf8').matchAll(/THREE\.(\w+)/g)].map(m => m[1]))];
assert.deepEqual(used.filter(u => !LT.includes(u)), [], `THREE members in the bundle L.THREE (${used.join(', ')})`);
assert.ok(/both\(both\(ext\(o, 'royal-tombs\.js'\), ext\(o, 'wetlands\.js'\)\), ext\(o, 'expo-site\.js'\)\)/.test(bundleSrc), 'loaded through the bundle after the royal-tombs and wetlands pair');
console.log('[PASS] 4. bundle');
console.log('=== REGIONAL YEOSU EXPO TESTS PASSED ===');
process.exit(0);
