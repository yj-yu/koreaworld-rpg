// [BLDG-D 85] old-town 인스턴스 예산 검사 (node tests/regional-oldtown-budget.mjs)
//   createStreetProps는 반경 안 항목을 청크 순서로 maxCount까지만 담음(거리 순 아님): 넘치면 가까운 청크 껍질도 빠질 수 있음
//   목포 600 m 안 ~ 7.8만(82 창 디테일 뒤) > 4만이었음 -> 항목별 반경 it.r(창 틀,유리,밤 불 창 WIN_R, 창살,창턱,인방,기둥 DET_R)
//  1. 상수: WIN_R < DET_R 아님(DET_R < WIN_R <= 저사양 반경 380), MAXC 4만
//  2. 목포,군산 구역 가운데와 동서남북 150 m 다섯 점마다: 반경(it.r 또는 600) 안 항목 < MAXC × 0.95, 밤 불 창 < LMAX(old-town-lights)
//  3. 벽 판(두께 0.1),띠,지붕 항목엔 r 없음(층 반경 600), 창 부품은 r = WIN_R 또는 DET_R
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import * as THREE from 'three';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ChunkCollider } from '../src/streamer.js';
import { ROOF_PALETTE, CHUNK_SIZE } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { decodeTerrainTile } from '../src/chunk-decode.js';
const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const O = manifest.origin, toXZ = (lat, lon) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz];
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const SPOTS = [['mokpo', 34.7878, 126.3832], ['gunsan', 35.9868, 126.7105]].map(([id, la, lo]) => { const [x, z] = toXZ(la, lo); return [id, x, z, Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE)]; });
const SITES = SPOTS.map(([id, , , tx, tz]) => [id, tx, tz]);
const origFetch = globalThis.fetch;
globalThis.fetch = async url => { const s = String(url);
  if (s.endsWith('korea-overview.bin')) { const b = fs.readFileSync('public/data/korea-overview.bin'); return { ok: true, arrayBuffer: async () => ab(b) }; }
  if (s.endsWith('korea-atlas.json')) return { ok: true, json: async () => JSON.parse(fs.readFileSync('public/data/korea-atlas.json', 'utf8')) };
  const i = s.indexOf('korea/'); if (i >= 0) { const fp = path.join('public', s.slice(i)); if (!fs.existsSync(fp)) return { ok: false, status: 404 }; const b = fs.readFileSync(fp); return { ok: true, status: 200, arrayBuffer: async () => ab(b) }; }
  return new Response(null, { status: 404 }); };
const raws = new Map();
try {
  const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() }); await kr.readyP;
  for (const [, TX, TZ] of SITES) for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { const k = (TX + dx) + ',' + (TZ + dz); assert.ok(!manifest.chunks[k]); if (!raws.has(k)) raws.set(k, { tx: TX + dx, tz: TZ + dz, buf: (await kr.buildChunk(TX + dx, TZ + dz)).raw }); }
} finally { globalThis.fetch = origFetch; }
let last, rr; const ready = new Promise(r => { rr = r; });
globalThis.self = { location: { href: 'https://example.test/src/chunk-worker.js' }, postMessage(v) { last = v; if (v.type === 'ready') rr(); } };
globalThis.postMessage = (...a) => globalThis.self.postMessage(...a);
globalThis.fetch = async () => ({ json: async () => ({ circles: [] }) });
const built = new Map();
try {
  await import('../src/chunk-worker.js');
  self.onmessage({ data: { type: 'init', grid: { x0: -25000, z0: -25000, nx: 2, nz: 2, cell: 50000 }, tables: WORKER_TABLES, roofPalette: ROOF_PALETTE } }); await ready;
  for (const [k, r] of raws) { last = null; self.onmessage({ data: { type: 'build', lod: 'near', buffer: r.buf.slice(0) } }); assert.equal(last?.type, 'built'); built.set(k, { ...r, coll: last.coll, roads: last.roadSegs, shop: last.shop }); }
} finally { delete globalThis.self; globalThis.fetch = origFetch; }
const sp = await import('../src/street-props.js');
const L = { THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, run: sp.run, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg, ring: sp.ring, hash: sp.hash };
const cc = new ChunkCollider(); for (const [k, c] of built) cc.setChunk(k, c.coll);




// 지형 덮개(런타임 buildTerrain, 오프라인 자료): 1 km 타일을 미리 지어 동기 조회
const ROOT = process.cwd(), f2 = globalThis.fetch, [, X, Z, TX, TZ] = SPOTS[0];
globalThis.fetch = async url => { const s = String(url); if (!/^https?:/.test(s)) { const fp = path.join(ROOT, 'public', s.replace(/^\.?\//, '')); if (fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; } } return { ok: false, status: 404 }; };
const krT = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() }); await krT.readyP;
const TT = new Map();
for (let a = Math.floor((TX * 500 - 560) / 1000); a <= Math.floor((TX * 500 + 1060) / 1000); a++) for (let b = Math.floor((TZ * 500 - 560) / 1000); b <= Math.floor((TZ * 500 + 1060) / 1000); b++) TT.set(a + ',' + b, decodeTerrainTile(await krT.buildTerrain(a, b, undefined, false)));
globalThis.fetch = f2;
const H = (x, z) => { const t = TT.get(Math.floor(x / 1000) + ',' + Math.floor(z / 1000)); const fx = (x - t.x0) / t.cell, fz = (z - t.z0) / t.cell, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, g = (a, b) => t.heights[b * t.n + a]; return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v; };
const OT = await import('../public/props/old-town.js'), M = OT.make(L), zones = M.zonesOf(O);
const H0 = () => 0;
// 1
assert.ok(OT.DET_R < OT.WIN_R && OT.WIN_R <= 380 && OT.MAXC === 40000, 'radii');
const ALL = [];
for (const c of built.values()) ALL.push(...M.place({ tx: c.tx, tz: c.tz, coll: c.coll, H: H0, zones }));
// 3
assert.ok(ALL.filter(it => it.s[2] === 0.1).every(it => it.r === undefined), 'wall panels at layer radius');
assert.ok(ALL.filter(it => it.lw).every(it => it.r === OT.WIN_R), 'lit panes WIN_R');
assert.ok(ALL.every(it => it.r === undefined || it.r === OT.WIN_R || it.r === OT.DET_R), 'radius classes');
// 2
const out = {};
for (const z of zones) {
  const cx = (z.x0 + z.x1) / 2, cz = (z.z0 + z.z1) / 2, rows = [];
  for (const [x, y] of [[cx, cz], [cx + 150, cz], [cx - 150, cz], [cx, cz + 150], [cx, cz - 150]]) {
    const n = ALL.filter(it => Math.hypot(it.x - x, it.z - y) < (it.r || 600));
    const lit = n.filter(it => it.lw).length;
    rows.push([n.length, lit]);
    assert.ok(n.length < OT.MAXC * 0.95 && lit < OT.LMAX, `${z.id} budget ${n.length} lit ${lit}`);
  }
  assert.ok(rows.some(r => r[0] > 5000), `${z.id} has a quarter`);
  out[z.id] = rows;
}
console.log('[PASS] regional-oldtown-budget', JSON.stringify(out));
process.exit(0);
