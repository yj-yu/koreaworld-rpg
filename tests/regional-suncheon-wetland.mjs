// [BLDG-A] V84 Suncheonman wetland (gpu-a shots-1214-z 34.8870,127.5090: open grass, no reeds, mud flat, boardwalk or entrance).
// Harness of tests/regional-gimhae-sites.mjs (copied): real worker-built regional chunks.
//  1. data: scripts/bake-wetlands.mjs --check (skipped without raw, as the other OSM bakes); no text in the data; 500 m or more of
//     boardwalk; the booth within 20 m of the main car park ring and outside every car park; 20 or more plaza tiles, none inside a car park
//  2. wetlands.js on the chunks around the site (as the runtime: regional chunks within 900 m of the site box): boardwalk pieces, one
//     booth, plaza tiles, car park asphalt and stall lines; no plaza or car park tile centre inside a chunk building or on a road; the
//     boxes fit the layer's maxCount over the 3 x 3 chunks around the shot spot; deterministic; finite. The reeds: tests/regional-reed-beds.mjs
//  3. the module uses only the bundle's L.THREE members and is loaded through the bundle (civicProps chain, after royal-tombs.js)
// Run: node tests/regional-suncheon-wetland.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { execFileSync } from 'node:child_process';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ROOF_PALETTE } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { WETLANDS } from '../public/props/wetlands-data.js';

const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8')), O = manifest.origin;
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const pipF = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if ((P[i + 1] > z) !== (P[j + 1] > z) && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c; return c; };
const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz, t = L ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)) : 0; return Math.hypot(ax + dx * t - x, az + dz * t - z); };
const ringD = (x, z, P) => { let m = Infinity; for (let i = 0, n = P.length / 2; i < n; i++) { const j = (i + 1) % n; m = Math.min(m, segD(x, z, P[2 * i], P[2 * i + 1], P[2 * j], P[2 * j + 1])); } return m; };
const area = P => { let a = 0; for (let i = 0, n = P.length / 2; i < n; i++) { const j = (i + 1) % n; a += P[2 * i] * P[2 * j + 1] - P[2 * j] * P[2 * i + 1]; } return Math.abs(a / 2); };

// 1) data
execFileSync(process.execPath, ['scripts/bake-wetlands.mjs', '--check'], { stdio: 'pipe' });
{ const t = fs.readFileSync('public/props/wetlands-data.js', 'utf8'); assert.ok(!/[가-힣]/.test(t.slice(t.indexOf('export const'))), 'no text in the data'); }
const row = WETLANDS.find(r => r[0] === 'suncheonman');
assert.ok(row, 'the Suncheonman site');
const [, marsh, flats, , , , boards, [BX, BZ], pave, lots] = row;
const len = L => { let s = 0; for (let i = 2; i < L.length; i += 2) s += Math.hypot(L[i] - L[i - 2], L[i + 1] - L[i - 1]); return s; };
const boardM = boards.reduce((s, L) => s + len(L), 0);
assert.ok(boardM >= 500, `boardwalks ${boardM.toFixed(0)} m`);
const lot = lots.slice().sort((a, b) => area(b) - area(a))[0];
assert.ok(ringD(BX, BZ, lot) <= 20 && !lots.some(P => pipF(BX, BZ, P)), 'booth just out of the main car park');
assert.ok(pave.length / 2 >= 20, `plaza tiles ${pave.length / 2}`);
for (let i = 0; i < pave.length; i += 2) assert.ok(!lots.some(P => pipF(pave[i], pave[i + 1], P)), 'plaza off the car parks');
const [SX, SZ] = toXZ(34.8870, 127.5090);
console.log(`[info] Suncheonman: ${boardM.toFixed(0)} m boardwalk, booth ${Math.hypot(BX - SX, BZ - SZ).toFixed(0)} m from the shot spot`);
console.log('[PASS] 1. data');

// 2) worker chunks: every regional chunk within 900 m of the site box (the module's near()), plus one ring for road and building context
let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
for (const L of [marsh, flats, lots]) for (const f of L) for (let i = 0; i < f.length; i += 2) { x0 = Math.min(x0, f[i]); x1 = Math.max(x1, f[i]); z0 = Math.min(z0, f[i + 1]); z1 = Math.max(z1, f[i + 1]); }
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
  for (const k of keys) { const [tx, tz] = k.split(',').map(Number); assert.ok(!manifest.chunks[k], 'regional chunk'); raws.push({ tx, tz, buf: (await kr.buildChunk(tx, tz)).raw }); }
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
const WM = (await import('../public/props/wetlands.js')).make(L);
const byKey = new Map(built.map(c => [`${c.tx},${c.tz}`, c]));
const ctxOf = c => {
  const nb = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const q = byKey.get(`${c.tx + a},${c.tz + b}`); if (q) nb.push(q); }
  const blds = nb.flatMap(q => q.coll.filter(b => sp.isBldg(b) && b.pts)), roads = nb.flatMap(q => q.roadSegs || []);
  const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
  return { tx: c.tx, tz: c.tz, bAt, rd, H: (x, z) => kr.macroHeightAt(x, z) };
};
const S = { board: 0, booth: 0, plaza: 0, lot: 0, lines: 0, skipped: 0 }, per = new Map();
for (const k of siteKeys) {
  const c = byKey.get(k), ctx = ctxOf(c), out = WM.wet(ctx), st = WM.wetSteps.last;
  assert.deepEqual(WM.wet(ctx), out, 'deterministic');
  for (const it of out.boxes) assert.ok([it.x, it.y, it.z, it.yaw, ...it.s, ...it.col].every(Number.isFinite) && it.s.every(v => v > 0), 'finite');
  // ground tiles (flat, 0.36 m with the sink): plaza and car park asphalt
  for (const it of out.boxes.filter(b => b.s[1] < 0.4 && b.s[0] > 3.9)) assert.ok(!ctx.bAt(it.x, it.z).some(o => sp.isBldg(o) && o.pts && sp.pip(it.x, it.z, o.pts)) && !ctx.rd(it.x, it.z, 0.3, 6), 'tiles off buildings and roads');
  per.set(k, out.boxes.length);
  for (const q in S) S[q] += st[q];
}
console.log(`[info] wetland items ${JSON.stringify(S)}`);
assert.ok(S.board >= 150 && S.booth === 1 && S.plaza >= 20 && S.lot >= 500 && S.lines >= 200, 'every part drawn');
// layers' maxCount over the 3 x 3 chunks around the shot spot (the near ring of radius 600 m holds at most those)
const sk = [Math.floor(SX / 500), Math.floor(SZ / 500)];
let b9 = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const v = per.get(`${sk[0] + a},${sk[1] + b}`); if (v) b9 += v; }
const MC = [...fs.readFileSync('public/props/wetlands.js', 'utf8').matchAll(/maxCount: (\d+)/g)].map(m => +m[1]);
assert.ok(MC.length === 1 && b9 <= MC[0], `3 x 3 around the spot: ${b9} boxes within maxCount ${MC}`);
console.log(`[info] 3 x 3 chunks around the shot spot: ${b9} boxes (maxCount ${MC.join(', ')})`);
console.log('[PASS] 2. wetlands.js on the real chunks');

// 3) bundle
const used = [...new Set([...fs.readFileSync('public/props/wetlands.js', 'utf8').matchAll(/THREE\.(\w+)/g)].map(m => m[1]))];
assert.deepEqual(used.filter(u => !LT.includes(u)), [], `THREE members in the bundle L.THREE (${used.join(', ')})`);
assert.ok(/both\(ext\(o, 'royal-tombs\.js'\), ext\(o, 'wetlands\.js'\)\)/.test(bundleSrc), 'loaded through the bundle after royal-tombs.js');
console.log('[PASS] 3. bundle');
console.log('=== REGIONAL SUNCHEON WETLAND TESTS PASSED ===');
process.exit(0);
