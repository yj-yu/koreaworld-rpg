// [BLDG-A] V87 river skywalks (gpu-a shots-1215-e Chuncheon Soyang riverside: no glass-floor walkway over the river, no statue).
// Harness of tests/regional-yeosu-expo.mjs (copied): real worker-built regional chunks, ground from korea-stream macroHeightAt.
//  1. data: scripts/bake-skywalks.mjs --check (skipped without raw, as the other OSM bakes); no text in the data; the Soyang row: a deck
//     outline of 8 or more points, the bank end 100 m or more from the viewpoint, the statue point 50 m or more from the deck
//  2. skywalks.js on the chunks of the bank end and the statue: every grid tile drawn (250 or more), all inside the outline and TILE / 2 m from its
//     edges; the deck level at least the bank ground + BANK_UP and every ground under it + CLEAR; rails on the river edges only (no rail
//     panel on an edge whose ends are both within LAND_CLR m of the bank end), 60 or more pieces; 8 or more piers from below the ground up to under the deck; one statue
//     (plinth, figure) off chunk buildings and roads; counts within the layers' maxCount; deterministic; finite
//  3. the module uses only the bundle's L.THREE members and is loaded through the bundle (civicProps chain, after the expo-site group,
//     the royal-tombs, wetlands and expo-site loaders as they are)
// Run: node tests/regional-soyang-skywalk.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { execFileSync } from 'node:child_process';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ROOF_PALETTE } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { SKYWALKS } from '../public/props/skywalks-data.js';
import { deckGrid, TILE, BANK_UP, CLEAR, LAND_CLR, RAIL_H } from '../public/props/skywalks.js';

const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const pipF = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if ((P[i + 1] > z) !== (P[j + 1] > z) && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c; return c; };
const edgeD = (x, z, P) => { let m = Infinity; for (let i = 0, n = P.length / 2; i < n; i++) { const j = (i + 1) % n, ax = P[2 * i], az = P[2 * i + 1], dx = P[2 * j] - ax, dz = P[2 * j + 1] - az, l = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l)); m = Math.min(m, Math.hypot(ax + dx * t - x, az + dz * t - z)); } return m; };

// 1) data
execFileSync(process.execPath, ['scripts/bake-skywalks.mjs', '--check'], { stdio: 'pipe' });
{ const t = fs.readFileSync('public/props/skywalks-data.js', 'utf8'); assert.ok(!/[가-힣]/.test(t), 'no text in the data'); }
const row = SKYWALKS.find(r => r[0] === 'soyang');
assert.ok(row, 'the Soyang row');
const [, P, [LX, LZ], [VX, VZ], [SX, SZ]] = row;
assert.ok(P.length >= 16, 'deck outline');
assert.ok(Math.hypot(VX - LX, VZ - LZ) >= 100, 'bank end to viewpoint');
assert.ok(edgeD(SX, SZ, P) >= 50 && !pipF(SX, SZ, P), 'statue off the deck');
const G = deckGrid(row);
for (const [x, z] of G.tiles) assert.ok(pipF(x, z, P) && edgeD(x, z, P) >= TILE / 2 - 0.02, 'tile inside the outline');
console.log(`[info] Soyang deck ${P.length / 2} points, ${G.tiles.length} tiles, ${G.L.toFixed(0)} m bank end to viewpoint`);
console.log('[PASS] 1. data');

// 2) worker chunks
const ck = (x, z) => [Math.floor(x / 500), Math.floor(z / 500)];
const siteKeys = [...new Set([ck(LX, LZ), ck(SX, SZ)].map(k => k.join(',')))];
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
const SM = (await import('../public/props/skywalks.js')).make(L);
const byKey = new Map(built.map(c => [`${c.tx},${c.tz}`, c]));
const H = (x, z) => kr.macroHeightAt(x, z);
const ctxOf = c => {
  const nb = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const q = byKey.get(`${c.tx + a},${c.tz + b}`); if (q) nb.push(q); }
  const blds = nb.flatMap(q => q.coll.filter(b => sp.isBldg(b) && b.pts)), roads = nb.flatMap(q => q.roadSegs || []);
  const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
  return { tx: c.tx, tz: c.tz, bAt, rd, H };
};
const S = { tiles: 0, rails: 0, piers: 0, statue: 0, skipped: 0 }, boxes = [], round = [];
let Y = 0;
for (const k of siteKeys) {
  const c = byKey.get(k); assert.ok(c, 'regional chunk ' + k);
  const ctx = ctxOf(c), out = SM.sky(ctx), st = SM.skySteps.last;
  assert.deepEqual(SM.sky(ctx), out, 'deterministic');
  for (const it of [...out.boxes, ...out.round]) assert.ok([it.x, it.y, it.z, it.yaw, ...it.s, ...it.col].every(Number.isFinite) && it.s.every(v => v > 0), 'finite');
  boxes.push(...out.boxes); round.push(...out.round);
  for (const q in S) S[q] += st[q];
  if (st.y) Y = st.y;
  if (k === ck(SX, SZ).join(',')) assert.ok(!ctx.bAt(SX, SZ).some(o => sp.isBldg(o) && o.pts && sp.pip(SX, SZ, o.pts)) && !ctx.rd(SX, SZ, 0.3, 6), 'statue off buildings and roads');
}
console.log(`[info] skywalk items ${JSON.stringify(S)}; deck ${Y.toFixed(1)} m (bank ground ${H(LX, LZ).toFixed(1)} m)`);
assert.ok(S.tiles === G.tiles.length && S.tiles >= 250 && S.rails >= 60 && S.piers >= 8 && S.statue === 1, 'every part drawn');
assert.ok(Y >= H(LX, LZ) + BANK_UP - 1e-6, 'deck at least the bank ground');
for (const [x, z] of G.tiles) assert.ok(Y >= H(x, z) + CLEAR - 1e-6, 'deck clear of the ground under it');
const posts = boxes.filter(b => Math.abs(b.s[1] - RAIL_H) < 1e-6 && b.s[0] < 0.1);
assert.ok(posts.length >= 60, 'rail posts');
// the bank-end edges (both ends within LAND_CLR m of the bank end) carry no rail panel
const landE = []; for (let i = 0, n = P.length / 2; i < n; i++) { const j = (i + 1) % n; if (Math.hypot(P[2 * i] - LX, P[2 * i + 1] - LZ) < LAND_CLR && Math.hypot(P[2 * j] - LX, P[2 * j + 1] - LZ) < LAND_CLR) landE.push([P[2 * i], P[2 * i + 1], P[2 * j], P[2 * j + 1]]); }
assert.ok(landE.length >= 1, 'a bank-end edge');
const panels = boxes.filter(b => Math.abs(b.s[1] - 0.9) < 1e-6 && Math.abs(b.s[0] - 0.03) < 1e-6);
for (const b of panels) for (const [ax, az, bx, bz] of landE) assert.ok(edgeD(b.x, b.z, [ax, az, bx, bz]) > 0.3, 'no rail across the bank end');
const piers = round.filter(r => Math.hypot(r.x - SX, r.z - SZ) > 5);
assert.equal(piers.length, S.piers, 'pier count');
for (const r of piers) { const bot = r.y - r.s[1] / 2, top = r.y + r.s[1] / 2; assert.ok(bot <= H(r.x, r.z) + 1e-6 && top < Y, 'pier from the ground to under the deck'); }
const MC = [...fs.readFileSync('public/props/skywalks.js', 'utf8').matchAll(/maxCount: (\d+)/g)].map(m => +m[1]);
assert.ok(MC.length === 2 && boxes.length <= MC[0] && round.length <= MC[1], `${boxes.length} boxes, ${round.length} round within maxCount ${MC}`);
console.log(`[info] ${boxes.length} boxes, ${round.length} round (maxCount ${MC.join(', ')})`);
console.log('[PASS] 2. skywalks.js on the real chunks');

// 3) bundle
const used = [...new Set([...fs.readFileSync('public/props/skywalks.js', 'utf8').matchAll(/THREE\.(\w+)/g)].map(m => m[1]))];
assert.deepEqual(used.filter(u => !LT.includes(u)), [], `THREE members in the bundle L.THREE (${used.join(', ')})`);
assert.ok(/both\(both\(both\(ext\(o, 'royal-tombs\.js'\), ext\(o, 'wetlands\.js'\)\), ext\(o, 'expo-site\.js'\)\), ext\(o, 'skywalks\.js'\)\)/.test(bundleSrc), 'loaded through the bundle after the expo-site group');
console.log('[PASS] 3. bundle');
console.log('=== REGIONAL SOYANG SKYWALK TESTS PASSED ===');
process.exit(0);
