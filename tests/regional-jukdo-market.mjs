// [BLDG-D 87] 포항 죽도시장 좌판,문 검사 (node tests/regional-jukdo-market.mjs)
//   gpu-a shots-1214-v jd0 ~ jd4: 시장 지붕만(market-arcades MARKETS 'pohang-jukdo'), 좌판,수산물,문 없음. public/props/sokcho-market.js 같은 층을 JUKDO 원으로(roofs: false)
//  1. JUKDO 원 = MARKETS 'pohang-jukdo'(같은 가운데,반경), 속초 기본값 그대로(circleOf)
//  2. 3×3 청크(OSM 시장 가운데 36.03503,129.36782): 결정적, 지붕,철골 항목 없음, 좌판 ≥ 40, 문 ≥ 1(이름 판 둘씩),
//     좌판은 건물 밖,차도 밖이고 MARKETS 지붕 칸 위(지붕 밑), 모든 항목이 원 + 60 m 안
//  3. 같은 원에 roofs 참(기본)이면 지붕 항목 = 지붕 칸(속초 규칙 그대로)
//  4. market-arcades create가 죽도 층을 원 2 km 안에서 만들고 메시 이름 jukdo-market*, 속초 층과 따로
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
const SPOTS = [['jukdo', 36.03503, 129.36782]].map(([id, la, lo]) => { const [x, z] = toXZ(la, lo); return [id, x, z, Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE)]; });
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
const JK = SMod.make(L, A, SMod.JUKDO, { roofs: false, label: '죽도시장', name: 'jukdo-market' }), m = JK.circleOf(O);
const SKJ = SMod.make(L, A, SMod.JUKDO);
const [, X0, Z0, TX0, TZ0] = SPOTS[0];
// 1
const { MARKETS } = await import('../public/props/market-arcades.js'), mk = MARKETS.find(q => q[0] === 'pohang-jukdo');
assert.ok(mk && mk[1] === SMod.JUKDO.lat && mk[2] === SMod.JUKDO.lon && mk[3] === SMod.JUKDO.r, 'JUKDO = MARKETS pohang-jukdo');
assert.equal(SMod.make(L, A).circleOf(O).id, 'sokcho-jungang');
// 2,3
const res = { cells: 0, stalls: 0, gates: 0 };
const STEEL = JSON.stringify([0.42, 0.44, 0.46].map(v => v ** 2.2));
for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
  const tx = TX0 + a, tz = TZ0 + b, nb = []; for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { const c = built.get((tx + dx) + ',' + (tz + dz)); if (c) nb.push(c); }
  if (nb.length < 9) continue;
  const blds = nb.flatMap(n => n.coll.filter(q => !q.bx && !q.tank && !q.ledge).flatMap(q => cc.quads(q))), roads = nb.flatMap(n => n.roads);
  const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, q => [q.x0 - 0.4, q.z0 - 0.4, q.x1 + 0.4, q.z1 + 0.4]);
  const inB = (px, pz) => bAt(px, pz).some(o => sp.isBldg(o) && sp.pip(px, pz, o.pts));
  const ctx = { tx, tz, roads, bAt, rd, H: Hh, m };
  const out = JK.place(ctx), R = JK.placeSteps.last;
  assert.equal(JSON.stringify(JK.place(ctx)), JSON.stringify(out), `${tx},${tz}: deterministic`);
  assert.ok(!out.some(i => i.t === 0) && !out.some(i => JSON.stringify(i.col) === STEEL), 'no roof or steel (MARKETS draws them)');
  assert.equal(out.filter(i => i.t === 2).length, 2 * R.gates.length, 'two name boards per gate');
  const both = SKJ.place(ctx), roofs = both.filter(i => i.t === 0);
  assert.equal(roofs.length, SKJ.placeSteps.last.cells, 'roofs on: one roof item per cell');
  const st = out.filter(i => i.t === 1 && i.s[0] === 2.0 && i.s[1] === 0.7);
  assert.equal(st.length, R.stalls);
  for (const s of st) {
    for (const u of [0, 0.9, -0.9]) { const c = Math.cos(s.yaw), n = -Math.sin(s.yaw), px = s.x + c * u, pz = s.z + n * u; assert.ok(!inB(px, pz) && !rd(px, pz, 0, 5), 'stall clear of buildings and car roads'); }
    assert.ok(roofs.some(r => Math.hypot(r.x - s.x, r.z - s.z) < Math.abs(r.s[0]) / 2 + 3), 'stall under an arcade roof cell');
  }
  for (const it of out) assert.ok(Math.hypot(it.x - m.x, it.z - m.z) < m.r + 60, 'inside the circle + 60 m');
  res.cells += R.cells; res.stalls += R.stalls; res.gates += R.gates.length;
}
assert.ok(res.stalls >= 40 && res.gates >= 1, `Jukdo ${JSON.stringify(res)}`);
// 4
const srcA = fs.readFileSync('public/props/market-arcades.js', 'utf8');
assert.ok(/makeSokcho\(L, \{ placeSteps, buildVault \}, JUKDO, \{ roofs: false, label: '죽도시장', name: 'jukdo-market' \}\)/.test(srcA) && /jk = JKM\.create\(o\)/.test(srcA) && /jk\?\.dispose\(\)/.test(srcA), 'market-arcades hosts the Jukdo layer');
const srcS = fs.readFileSync('public/props/sokcho-market.js', 'utf8');
assert.ok(/box\.name = NM;/.test(srcS) && /NM \+ '-text'/.test(srcS) && /NM \+ '-roof'/.test(srcS) && /opt\.name \|\| 'sokcho-market'/.test(srcS), 'mesh names per site');
console.log('[PASS] regional-jukdo-market', JSON.stringify(res));
process.exit(0);
