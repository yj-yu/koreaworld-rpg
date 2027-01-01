// [BLDG-D 87] 김해 수로왕릉 둘레 길, 맨 포장 띠 검사 (node tests/regional-gimhae-streets.mjs)
//   gpu-a shots-1214-w 김해 sr0(큰길 모퉁이 단층 상가에 초록 강판 지붕), sr3(왕릉 앞이 노면 주차장), shots-1214-v 포항 jd2,영일대 yi4(붉은 3.6 m 바둑판 포장)
//  1. roof-life 강판 지붕: rd를 주면 큰길(등급 ≤ 2) 앞이고 상업 이웃 2동 이상인 건물만 빠짐(sr0 청크 3채, sr0 28 m 큰 모임지붕 포함), 나머지 지붕은 그대로, rd 없으면 예전과 같음
//  2. block-yards exP(EX_POLYS 수로왕릉 고리): 고리 안에 항목 없음, 3 m 둘레까지 주차 칸 없음, exP 없으면 있었음(증거), 고리 밖 칸은 남음
//  3. 맨 포장 띠: 붉은 벽돌색 없음, 판은 BSTEP × 0.3 띠(정사각 판 없음)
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
const SPOTS = [['sr0', 35.2330, 128.8770], ['sr3', 35.2335, 128.8782], ['jd2', 36.0343, 129.3658]].map(([id, la, lo]) => { const [x, z] = toXZ(la, lo); return [id, x, z, Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE)]; });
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


const SPDATA = (await import('../public/props/small-parks-data.js')).SMALL_PARKS, PARKS = BY.parksOf(SPDATA);

const RP = await import('../src/rooftop-props.js'), RL = (await import('../public/props/roof-life.js')).make({ ...L, rnd: RP.rnd, lin: RP.lin, edge: sp.edge, ring: sp.ring });
const ctxOf = (TX, TZ) => {
  const nb = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const q = built.get((TX + a) + ',' + (TZ + b)); if (q) nb.push(q); }
  const c = built.get(TX + ',' + TZ), blds = nb.flatMap(n => n.coll.filter(b => !b.bx && !b.tank && !b.ledge).flatMap(b => cc.quads(b))), roads = nb.flatMap(n => n.roads);
  const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
  return { nb, c, roads, rd, bAt };
};
// 1
{
  const [, x, z, TX, TZ] = SPOTS[0], { c, rd, bAt } = ctxOf(TX, TZ);
  const A0 = RL.placeMetalRoofs({ coll: c.coll, bAt, H: () => 0, hk: [] }), A1 = RL.placeMetalRoofs({ coll: c.coll, bAt, H: () => 0, hk: [], rd });
  const key = r => r.x.toFixed(2) + ',' + r.z.toFixed(2), K1 = new Set(A1.map(key)), gone = A0.filter(r => !K1.has(key(r)));
  assert.ok(A1.every(r => A0.some(q => key(q) === key(r))), 'rd only removes roofs');
  assert.ok(gone.length >= 1 && gone.length <= 6 && A1.length >= A0.length - 6, `roofs ${A0.length} -> ${A1.length}`);
  assert.ok(gone.some(r => Math.hypot(r.x - x, r.z - z) < 35 && r.s[0] * r.s[2] > 100), 'the big corner roof at sr0 is gone');
  assert.equal(JSON.stringify(RL.placeMetalRoofs({ coll: c.coll, bAt, H: () => 0, hk: [], rd })), JSON.stringify(A1), 'deterministic');
  globalThis.__r1 = { before: A0.length, after: A1.length };
}
// 2
const ring = BY.EX_POLYS[0];
assert.ok(ring.length >= 40 && sp.pip(...(() => { const [a, b] = [35.235315, 128.878371]; return [(b - O.lon) * O.kx, -(a - O.lat) * O.kz]; })(), ring), 'Suro ring contains its centroid');
const near3 = (x, z) => sp.pip(x, z, ring) || [[3, 0], [-3, 0], [0, 3], [0, -3]].some(([a, b]) => sp.pip(x + a, z + b, ring));
let in0 = 0, in1 = 0, out1 = 0, pav = 0;
const BAND = [], PAVES = new Set([[0.66, 0.64, 0.6], [0.54, 0.53, 0.51], [0.6, 0.48, 0.42]].map(c => JSON.stringify(c.map(v => v ** 2.2))));
for (const [id, , , TX, TZ] of SPOTS) for (const dx of [-1, 0, 1]) for (const dz of [-1, 0, 1]) {
  if (id === 'sr3') continue;
  const tx = TX + dx, tz = TZ + dz, { nb, c, roads, rd, bAt } = ctxOf(tx, tz);
  if (nb.length < 9) continue;
  const ctx = { tx, tz, coll: c.coll, bAt, rd, H: () => 0, cover, ex: EX, roads, parks: PARKS, mk: MK, lots: true, plazas: true, bare: true };
  const a0 = BY.place(ctx), S0 = BY.placeSteps.last.stalls.slice();
  const a1 = BY.place({ ...ctx, exP: BY.EX_POLYS }), S1 = BY.placeSteps.last.stalls.slice();
  if (id === 'sr0') {
    in0 += S0.filter(s => near3(s.x, s.z)).length + a0.filter(it => near3(it.x, it.z)).length;
    in1 += S1.filter(s => near3(s.x, s.z)).length + a1.filter(it => sp.pip(it.x, it.z, ring)).length;
    out1 += S1.length;
    assert.equal(JSON.stringify(BY.place({ ...ctx, exP: [] })), JSON.stringify(a0), 'empty exP = no exP');
  }
  for (const it of a1) if (it.s && it.s[1] === 0.02 && Math.abs(it.y - 0.03) < 1e-6 && PAVES.has(JSON.stringify(it.col))) BAND.push(it);
}
assert.ok(in0 > 50 && in1 === 0 && out1 > 100, `Suro precinct: before ${in0}, after ${in1}, stalls outside ${out1}`);
// 3
const RED = JSON.stringify([0.6, 0.48, 0.42].map(v => v ** 2.2));
assert.ok(BAND.length > 20, `bare plaza bands ${BAND.length}`);
for (const it of BAND) { assert.ok(JSON.stringify(it.col) !== RED, 'no brick-red paving'); assert.ok(Math.abs(it.s[2] - 0.3) < 1e-9 && it.s[0] > 1, `band shape ${it.s}`); }
console.log('[PASS] regional-gimhae-streets', JSON.stringify({ roofs: globalThis.__r1, precinct: [in0, in1], stallsOutside: out1, bands: BAND.length }));
process.exit(0);
