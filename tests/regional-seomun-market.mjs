// [BLDG-D 89] 대구 서문시장 시장 건물 앞면,좌판,이름 판 검사 (node tests/regional-seomun-market.mjs)
//   gpu-a shots-1215-f sm0 ~ sm4(35.8690,128.5810): 시장 건물,아케이드,좌판,차양이 없고 사무 빌딩처럼 읽힘. 골목이 시장 건물 안이라 아케이드 칸 0
//   -> public/props/sokcho-market.js 같은 층을 SEOMUN 원으로(roofs: false, halls: true, gates: false; 문은 market-gates.js)
//  1. SEOMUN = MARKETS 'daegu-seomun'
//  2. 3 × 3 청크(충돌 건물 포함): 결정적, 지붕 항목,문 없음, 시장 건물 ≥ 3, 가게 칸 ≥ 100, 좌판 ≥ 30, 이름 판 ≥ 3(글 판 수 = 이름 판 수),
//     좌판은 건물 밖,차도 밖, 차양 바깥 끝이 차도 밖, 60 m 안 항목 sm0 ≥ 10, sm1,sm4 ≥ 20(시장 안; sm2,sm3은 달구벌대로 건너 시장 밖)
//  3. 속초,죽도 기본(halls 거짓)은 시장 건물 앞면 없음
//  4. market-arcades create가 서문 층을 원 2 km 안에서 만들고(halls: true, gates: false) update,dispose를 잇는다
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
const SPOTS = [['sm', 35.86943, 128.57991]].map(([id, la, lo]) => { const [x, z] = toXZ(la, lo); return [id, x, z, Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE)]; });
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
const ROOT = process.cwd(), f1 = globalThis.fetch;
globalThis.fetch = async url => { const s = String(url); if (!/^https?:/.test(s)) { const fp = path.join(ROOT, 'public', s.replace(/^\.?\//, '')); if (fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; } } return new Response(null, { status: 404 }); };
const krT = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() }); await krT.readyP;
const TT = new Map();
for (const [, , , TX, TZ] of SPOTS) for (let a = Math.floor((TX * 500 - 60) / 1000); a <= Math.floor((TX * 500 + 560) / 1000); a++) for (let b = Math.floor((TZ * 500 - 60) / 1000); b <= Math.floor((TZ * 500 + 560) / 1000); b++) if (!TT.has(a + ',' + b)) TT.set(a + ',' + b, decodeTerrainTile(await krT.buildTerrain(a, b, undefined, false), 1));
globalThis.fetch = f1;
const cover = (x, z) => { const t = TT.get(Math.floor(x / 1000) + ',' + Math.floor(z / 1000)); return t ? t.cover[Math.round((z - t.z0) / t.cell) * t.n + Math.round((x - t.x0) / t.cell)] : 0; };
const BY = (await import('../public/props/block-yards.js')).make(L);
const EX = [...BY.exOf(['public/props-ext/ktx-stations.json', 'public/data/lot-gates.json', 'public/props/rest-areas.json'].map(f => JSON.parse(fs.readFileSync(f, 'utf8'))))];
const MK = (await import('../public/props/apt-lots.js')).make(L).circlesOf({ manifest });



const Hh = (x, z) => { const t = TT.get(Math.floor(x / 1000) + ',' + Math.floor(z / 1000)); if (!t) return 0; const fx = (x - t.x0) / t.cell, fz = (z - t.z0) / t.cell, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, g = (a, b) => t.heights[b * t.n + a]; return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v; };
const A = (await import('../public/props/market-arcades.js')).make(L);
const SMod = await import('../public/props/sokcho-market.js');
const SM = SMod.make(L, A, SMod.SEOMUN, { roofs: false, label: '서문시장', name: 'seomun-market', halls: true, gates: false }), m = SM.circleOf(O);
const [, X0, Z0, TX0, TZ0] = SPOTS[0];
// 1
const { MARKETS } = await import('../public/props/market-arcades.js'), mk = MARKETS.find(q => q[0] === 'daegu-seomun');
assert.ok(mk && mk[1] === SMod.SEOMUN.lat && mk[2] === SMod.SEOMUN.lon && mk[3] === SMod.SEOMUN.r, 'SEOMUN = MARKETS daegu-seomun');
// 2,3
const res = { halls: 0, bays: 0, hallStalls: 0, boards: 0, text: 0 }, items = [];
const JK = SMod.make(L, A, SMod.JUKDO, { roofs: false }), SK = SMod.make(L, A);
for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
  const tx = TX0 + a, tz = TZ0 + b, nb = []; for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { const c = built.get((tx + dx) + ',' + (tz + dz)); if (c) nb.push(c); }
  if (nb.length < 9) continue;
  const blds = nb.flatMap(n => n.coll.filter(q => !q.bx && !q.tank && !q.ledge).flatMap(q => cc.quads(q))), roads = nb.flatMap(n => n.roads);
  const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, q => [q.x0 - 0.4, q.z0 - 0.4, q.x1 + 0.4, q.z1 + 0.4]);
  const inB = (px, pz) => bAt(px, pz).some(o => sp.isBldg(o) && sp.pip(px, pz, o.pts));
  const ctx = { tx, tz, roads, bAt, rd, H: () => 0, m, coll: built.get(tx + ',' + tz).coll };
  const out = SM.place(ctx), R = SM.placeSteps.last;
  assert.equal(JSON.stringify(SM.place(ctx)), JSON.stringify(out), 'deterministic');
  assert.ok(!out.some(i => i.t === 0) && R.gates.length === 0, 'no roof items, no gates');
  for (const k of ['halls', 'bays', 'hallStalls', 'boards']) res[k] += R[k];
  res.text += out.filter(i => i.t === 2).length;
  assert.equal(out.filter(i => i.t === 2).length, R.boards, 'one text plane per board');
  for (const it of out) {
    if (it.t === 1 && it.s[0] === 2.4 && it.s[1] === 0.7) { const c = Math.cos(it.yaw), n = -Math.sin(it.yaw); for (const u of [0, 1.1, -1.1]) assert.ok(!inB(it.x + c * u, it.z + n * u) && !rd(it.x + c * u, it.z + n * u, 0, 5), 'stall clear of buildings and car roads'); }
    if (it.t === 1 && it.s[1] === 0.06 && it.s[2] === 1.3) { const nx = Math.sin(it.yaw), nz = Math.cos(it.yaw); assert.ok([1, -1].every(sd => !rd(it.x + nx * 0.65 * sd, it.z + nz * 0.65 * sd, 0, 5)) || !rd(it.x, it.z, 0, 5), 'awning not over a car road'); }
  }
  items.push(...out);
  const ctx2 = { ...ctx, m: JK.circleOf(O) };
  JK.place(ctx2); assert.equal(JK.placeSteps.last.halls, undefined, 'Jukdo: no halls by default');
  SK.place({ ...ctx, m: SK.circleOf(O) }); assert.equal(SK.placeSteps.last.halls, undefined, 'Sokcho: no halls by default');
}
const nearOf = (la, lo) => { const [qx, qz] = toXZ(la, lo); return items.filter(i => Math.hypot(i.x - qx, i.z - qz) < 60).length; }, nearSm0 = nearOf(35.8690, 128.5810), nearSm1 = nearOf(35.8698, 128.5802), nearSm4 = nearOf(35.8685, 128.5798);
assert.ok(res.halls >= 3 && res.bays >= 100 && res.hallStalls >= 30 && res.boards >= 3 && res.text === res.boards && nearSm0 >= 10 && nearSm1 >= 20 && nearSm4 >= 20, `Seomun ${JSON.stringify(res)} near sm0 ${nearSm0} sm1 ${nearSm1} sm4 ${nearSm4}`);
// 4
const srcA = fs.readFileSync('public/props/market-arcades.js', 'utf8');
assert.ok(/makeSokcho\(L, \{ placeSteps, buildVault \}, SEOMUN, \{ roofs: false, label: '서문시장', name: 'seomun-market', halls: true, gates: false \}\)/.test(srcA) && /sm = SMM\.create\(o\)/.test(srcA) && /sm\?\.update\(t, p\)/.test(srcA) && /sm\?\.dispose\(\); sm = null;/.test(srcA), 'market-arcades hosts the Seomun layer');
console.log('[PASS] regional-seomun-market', JSON.stringify({ ...res, nearSm0, nearSm1, nearSm4 }));
process.exit(0);
