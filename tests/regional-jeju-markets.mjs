// [BLDG-D 93] 제주 동문시장,칠성로 시장 층 검사 (node tests/regional-jeju-markets.mjs)
//   리드 요청: 동문시장(33.5120,126.5260) 시장 건물,감귤,생선 좌판,아케이드 지붕, 칠성로(33.5140,126.5240) 상점가 아케이드; 추정, 일반
//   -> public/props/sokcho-market.js 같은 층을 DONGMUN(halls, goods 'jeju', clip = OSM 시장 블록 안이거나 블록 변 pad m 안)과
//      CHILSEONG(goods 'jeju', clip = 제주칠성로 선 pad m 안이고 동문 clip 밖)으로, block-yards EX_POLYS에 JEJU_MARKET_ZONE
//  1. 원 = jeju-market-data.js 원, MARKETS,MARKETS_BIG의 어느 원과도 600 m 넘게 떨어짐, bake --check 최신
//  2. 각 자리 3 × 3 청크(이웃 5 × 5를 지어 모두 이웃 9개): 결정적, 모든 항목이 제 clip 안(칠성로 항목은 동문 clip 밖), 지붕 > 0, 칸,좌판 수
//  3. 제주 좌판: 감귤 더미와 얼음 판(생선)이 모두 있고, 감귤이 가장 많고, 일반 평판 색(GOODS)은 없음
//  4. block-yards: 구역 없이 구역 안 마당 좌판 > 0, EX_POLYS면 0
//  5. market-arcades create가 두 층을 거느림(label, clip, goods, create,update,dispose)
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
const SPOTS = [['dm', 33.5120, 126.5260], ['cs', 33.5140, 126.5240]].map(([id, la, lo]) => { const [x, z] = toXZ(la, lo); return [id, x, z, Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE)]; });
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
const SMod = await import('../public/props/sokcho-market.js'), JD = await import('../public/props/jeju-market-data.js');
const segIn = (x, z, Y, pad, closed) => { const n = Y.length >> 1; for (let i = 0; i < (closed ? n : n - 1); i++) { const j = (i + 1) % n, ax = Y[2 * i], az = Y[2 * i + 1], dx = Y[2 * j] - ax, dz = Y[2 * j + 1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(x - ax - t * dx, z - az - t * dz) < pad) return true; } return false; };
const dmClip = (x, z) => JD.DONGMUN.rings.some(R => sp.pip(x, z, R) || segIn(x, z, R, JD.DONGMUN.pad, true));
const csClip = (x, z) => !dmClip(x, z) && JD.CHILSEONG.lines.some(Y => segIn(x, z, Y, JD.CHILSEONG.pad, false));
// 1
const { MARKETS, MARKETS_BIG } = await import('../public/props/market-arcades.js');
for (const [S, D] of [[SMod.DONGMUN, JD.DONGMUN], [SMod.CHILSEONG, JD.CHILSEONG]]) {
  assert.ok(S.lat === D.circle.lat && S.lon === D.circle.lon && S.r === D.circle.r, S.id + ' = data circle');
  const [a0, b0] = toXZ(S.lat, S.lon);
  for (const [id, la, lo] of [...MARKETS, ...MARKETS_BIG]) { const [a, b] = toXZ(la, lo); assert.ok(Math.hypot(a - a0, b - b0) > 600, 'no other market circle near ' + S.id + ': ' + id); }
}
const { execFileSync } = await import('node:child_process');
execFileSync(process.execPath, ['scripts/bake-jeju-markets.mjs', '--check'], { stdio: 'pipe' });
// 2, 3, 4
const zoneSet = new Set(JD.JEJU_MARKET_ZONE), exP0 = BY.EX_POLYS.filter(r => !zoneSet.has(r));
assert.ok(JD.JEJU_MARKET_ZONE.every(r => BY.EX_POLYS.includes(r)), 'block-yards EX_POLYS has the Jeju market zone');
const inZone = (x, z) => JD.JEJU_MARKET_ZONE.some(R => sp.pip(x, z, R));
const SPDATA = (await import('../public/props/small-parks-data.js')).SMALL_PARKS, PARKS = BY.parksOf(SPDATA);
const out1 = {}, done = new Set();
let byBefore = 0, byAfter = 0;
for (const [si, [site, opt, clip]] of [[SMod.DONGMUN, { label: '동문시장', name: 'dongmun-market', halls: true, goods: 'jeju', clip: dmClip }, dmClip], [SMod.CHILSEONG, { label: '칠성로', name: 'chilseong-market', goods: 'jeju', clip: csClip }, csClip]].entries()) {
  const SM = SMod.make(L, A, site, opt), m = SM.circleOf(O), [, , , TX0, TZ0] = SPOTS[si];
  const res = { cells: 0, stalls: 0, halls: 0, hallStalls: 0, roofs: 0, tang: 0, ice: 0, fish: 0, green: 0 }, greenCols = new Set();
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
    const tx = TX0 + a, tz = TZ0 + b, nb = []; for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { const c = built.get((tx + dx) + ',' + (tz + dz)); if (c) nb.push(c); }
    assert.equal(nb.length, 9, 'all neighbours built');
    const c = built.get(tx + ',' + tz), blds = nb.flatMap(n => n.coll.filter(q => !q.bx && !q.tank && !q.ledge).flatMap(q => cc.quads(q))), roads = nb.flatMap(n => n.roads);
    const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, q => [q.x0 - 0.4, q.z0 - 0.4, q.x1 + 0.4, q.z1 + 0.4]);
    const ctx = { tx, tz, roads, bAt, rd, H: () => 0, m, coll: c.coll };
    const out = SM.place(ctx), R = SM.placeSteps.last;
    assert.equal(JSON.stringify(SM.place(ctx)), JSON.stringify(out), 'deterministic');
    assert.ok(out.every(it => clip(it.x, it.z)), site.id + ': every item inside its clip');
    if (si === 1) assert.ok(out.every(it => !dmClip(it.x, it.z)), 'Chilseong items stay out of Dongmun');
    for (const k of ['cells', 'stalls', 'halls', 'hallStalls']) res[k] += R[k] || 0;
    for (const it of out) {
      if (it.t === 0) res.roofs++;
      if (it.t !== 1) continue;
      if (it.s[1] === 0.18) res.tang++; else if (it.s[1] === 0.06) res.ice++; else if (it.s[0] === 0.12 && it.s[1] === 0.05) res.fish++; else if (it.s[1] === 0.12 && (it.s[0] === 2.2 || it.s[0] === 1.8)) { res.green++; greenCols.add(JSON.stringify(it.col)); }
    }
    if (!done.has(tx + ',' + tz)) {
      done.add(tx + ',' + tz);
      const bctx = { tx, tz, coll: c.coll, bAt, rd, H: () => 0, cover, ex: EX, roads, parks: PARKS, mk: MK, lots: true, plazas: true, bare: true };
      BY.place({ ...bctx, exP: exP0 }); byBefore += BY.placeSteps.last.stalls.filter(s => inZone(s.x, s.z)).length;
      BY.place({ ...bctx, exP: BY.EX_POLYS }); byAfter += BY.placeSteps.last.stalls.filter(s => inZone(s.x, s.z)).length;
    }
  }
  assert.ok(res.roofs > 0 && res.cells >= 30 && res.stalls >= 20, `${site.id} ${JSON.stringify(res)}`);
  if (si === 0) assert.ok(res.halls > 0, 'Dongmun has market hall fronts');
  assert.ok(res.tang > 0 && res.ice > 0 && res.fish > 0 && res.tang > res.ice, `${site.id} goods ${JSON.stringify(res)}`);
  assert.ok(greenCols.size <= 1, 'only the one green goods colour, no generic goods plates');
  out1[site.id] = res;
}
assert.ok(byBefore > 0 && byAfter === 0, `block-yards stalls in the Jeju market zone ${byBefore} -> ${byAfter}`);
// 5
const srcA = fs.readFileSync('public/props/market-arcades.js', 'utf8');
assert.ok(srcA.includes("['dongmun', DONGMUN, { label: '동문시장', name: 'dongmun-market', halls: true, goods: 'jeju', clip: dmClip }]") && srcA.includes("['chilseong', CHILSEONG, { label: '칠성로', name: 'chilseong-market', goods: 'jeju', clip: csClip }]"), 'market-arcades hosts both Jeju layers');
assert.ok(/jm = JM\.create\(o\)/.test(srcA) && /jm\?\.update\(t, p\)/.test(srcA) && /jm\?\.dispose\(\)/.test(srcA), 'Jeju layers create, update, dispose');
console.log('[PASS] regional-jeju-markets', JSON.stringify({ ...out1, blockYards: [byBefore, byAfter] }));
process.exit(0);
