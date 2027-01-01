// [BLDG-D 90] 울산 성남동 젊음의거리 아케이드,좌판,문 검사 (node tests/regional-seongnam-arcade.mjs)
//   gpu-a shots-1215-h sn0 ~ sn4(35.5550,129.3200): 원도심 상가 아케이드,젊음의 거리가 없고 일반 상가,노면 주차장(sn4)
//   -> public/props/sokcho-market.js 같은 층을 SEONGNAM 원으로(지붕 그림, clip = OSM 상가 면 안 또는 젊음의거리 선 arcPad m 안),
//      block-yards EX_POLYS에 SEONGNAM.zone(상가 면 + 젊음의거리 ZONE_PAD m 띠)
//  1. SEONGNAM = ulsan-sites-data.js 원, MARKETS,MARKETS_BIG의 어느 원과도 1 km 넘게 떨어짐(겹쳐 그림 없음)
//  2. 3 × 3 청크(이웃 5 × 5를 지어 모두 이웃 9개): 결정적, 모든 항목이 clip 안, 아케이드 칸 ≥ 40, 좌판 ≥ 20, 좌판은 건물 밖,차도 밖, 60 m 안 항목 sn2 ≥ 20
//  3. block-yards: SEONGNAM.zone이 없으면 구역 안 마당 좌판 > 0, EX_POLYS(구역 포함)면 구역 안 0
//  4. market-arcades create가 성남동 층을 원 2 km 안에서 만들고(label '젊음의거리', clip) update,dispose를 잇는다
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
const SPOTS = [['sn', 35.5550, 129.3200]].map(([id, la, lo]) => { const [x, z] = toXZ(la, lo); return [id, x, z, Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE)]; });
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
  for (const [, TX, TZ] of SITES) for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) { const k = (TX + dx) + ',' + (TZ + dz); assert.ok(!manifest.chunks[k]); if (!raws.has(k)) raws.set(k, { tx: TX + dx, tz: TZ + dz, buf: (await kr.buildChunk(TX + dx, TZ + dz)).raw }); }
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
for (const [, , , TX, TZ] of SPOTS) for (let a = Math.floor((TX * 500 - 560) / 1000); a <= Math.floor((TX * 500 + 1060) / 1000); a++) for (let b = Math.floor((TZ * 500 - 560) / 1000); b <= Math.floor((TZ * 500 + 1060) / 1000); b++) if (!TT.has(a + ',' + b)) TT.set(a + ',' + b, decodeTerrainTile(await krT.buildTerrain(a, b, undefined, false), 1));
globalThis.fetch = f1;
const cover = (x, z) => { const t = TT.get(Math.floor(x / 1000) + ',' + Math.floor(z / 1000)); return t ? t.cover[Math.round((z - t.z0) / t.cell) * t.n + Math.round((x - t.x0) / t.cell)] : 0; };
const BY = (await import('../public/props/block-yards.js')).make(L);
const EX = [...BY.exOf(['public/props-ext/ktx-stations.json', 'public/data/lot-gates.json', 'public/props/rest-areas.json'].map(f => JSON.parse(fs.readFileSync(f, 'utf8'))))];
const MK = (await import('../public/props/apt-lots.js')).make(L).circlesOf({ manifest });



const Hh = (x, z) => { const t = TT.get(Math.floor(x / 1000) + ',' + Math.floor(z / 1000)); if (!t) return 0; const fx = (x - t.x0) / t.cell, fz = (z - t.z0) / t.cell, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, g = (a, b) => t.heights[b * t.n + a]; return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v; };
const A = (await import('../public/props/market-arcades.js')).make(L);
const SMod = await import('../public/props/sokcho-market.js'), { SEONGNAM: SD } = await import('../public/props/ulsan-sites-data.js');
const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - t * dx, z - az - t * dz); };
const clip = (x, z) => SD.retail.some(R => sp.pip(x, z, R)) || SD.youth.some(Y => { for (let i = 0; i + 3 < Y.length; i += 2) if (segD(x, z, Y[i], Y[i + 1], Y[i + 2], Y[i + 3]) < SD.arcPad) return true; return false; });
const SM = SMod.make(L, A, SMod.SEONGNAM, { label: '젊음의거리', name: 'seongnam-market', clip }), m = SM.circleOf(O);
const [, X0, Z0, TX0, TZ0] = SPOTS[0];
// 1
const { MARKETS, MARKETS_BIG } = await import('../public/props/market-arcades.js');
assert.ok(SMod.SEONGNAM.lat === SD.circle.lat && SMod.SEONGNAM.lon === SD.circle.lon && SMod.SEONGNAM.r === SD.circle.r, 'SEONGNAM = data circle');
for (const [id, la, lo] of [...MARKETS, ...MARKETS_BIG]) { const [a, b] = toXZ(la, lo); assert.ok(Math.hypot(a - m.x, b - m.z) > 1000, 'no other market circle near Seongnam: ' + id); }
// 2, 3
const res = { cells: 0, stalls: 0, gates: 0 }, items = [], zoneSet = new Set(SD.zone), exP0 = BY.EX_POLYS.filter(r => !zoneSet.has(r));
assert.ok(SD.zone.every(r => BY.EX_POLYS.includes(r)), 'block-yards EX_POLYS has the Seongnam zone');
const inZone = (x, z) => SD.zone.some(R => sp.pip(x, z, R));
const SPDATA = (await import('../public/props/small-parks-data.js')).SMALL_PARKS, PARKS = BY.parksOf(SPDATA);
let byBefore = 0, byAfter = 0;
for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
  const tx = TX0 + a, tz = TZ0 + b, nb = []; for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { const c = built.get((tx + dx) + ',' + (tz + dz)); if (c) nb.push(c); }
  if (nb.length < 9) continue;
  const c = built.get(tx + ',' + tz), blds = nb.flatMap(n => n.coll.filter(q => !q.bx && !q.tank && !q.ledge).flatMap(q => cc.quads(q))), roads = nb.flatMap(n => n.roads);
  const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, q => [q.x0 - 0.4, q.z0 - 0.4, q.x1 + 0.4, q.z1 + 0.4]);
  const inB = (px, pz) => bAt(px, pz).some(o => sp.isBldg(o) && sp.pip(px, pz, o.pts));
  const ctx = { tx, tz, roads, bAt, rd, H: () => 0, m, coll: c.coll };
  const out = SM.place(ctx), R = SM.placeSteps.last;
  assert.equal(JSON.stringify(SM.place(ctx)), JSON.stringify(out), 'deterministic');
  assert.ok(out.every(it => clip(it.x, it.z)), 'every item inside the clip');
  res.cells += R.cells; res.stalls += R.stalls; res.gates += R.gates.length;
  for (const it of out) if (it.t === 1 && it.s[0] === 2.0 && it.s[1] === 0.7) { const e = Math.cos(it.yaw), n = -Math.sin(it.yaw); for (const u of [0, 0.9, -0.9]) assert.ok(!inB(it.x + e * u, it.z + n * u) && !rd(it.x + e * u, it.z + n * u, 0, 5), 'stall clear of buildings and car roads'); }
  items.push(...out);
  const bctx = { tx, tz, coll: c.coll, bAt, rd, H: () => 0, cover, ex: EX, roads, parks: PARKS, mk: MK, lots: true, plazas: true, bare: true };
  BY.place({ ...bctx, exP: exP0 }); byBefore += BY.placeSteps.last.stalls.filter(s => inZone(s.x, s.z)).length;
  BY.place({ ...bctx, exP: BY.EX_POLYS }); byAfter += BY.placeSteps.last.stalls.filter(s => inZone(s.x, s.z)).length;
}
const nearOf = (la, lo) => { const [qx, qz] = toXZ(la, lo); return items.filter(i => Math.hypot(i.x - qx, i.z - qz) < 60).length; }, nearSn2 = nearOf(35.5543, 129.3208), nearSn4 = nearOf(35.5545, 129.3188);
assert.ok(res.cells >= 40 && res.stalls >= 20 && nearSn2 >= 20, `Seongnam ${JSON.stringify(res)} near sn2 ${nearSn2}`);
assert.ok(byBefore > 0 && byAfter === 0, `block-yards stalls in the Seongnam zone ${byBefore} -> ${byAfter}`);
// 4
const srcA = fs.readFileSync('public/props/market-arcades.js', 'utf8');
assert.ok(/makeSokcho\(L, \{ placeSteps, buildVault \}, SEONGNAM, \{ label: '젊음의거리', name: 'seongnam-market', clip: sgClip \}\)/.test(srcA) && /sg = SGM\.create\(o\)/.test(srcA) && /sg\?\.update\(t, p\)/.test(srcA) && /sg\?\.dispose\(\)/.test(srcA), 'market-arcades hosts the Seongnam layer');
console.log('[PASS] regional-seongnam-arcade', JSON.stringify({ ...res, nearSn2, nearSn4, blockYards: [byBefore, byAfter] }));
process.exit(0);
