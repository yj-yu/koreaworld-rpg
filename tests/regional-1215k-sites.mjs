// [BLDG-D 92] gpu-a shots-1215-k 고침 검사 (node tests/regional-1215k-sites.mjs), 실제 청크 + 실제 땅 높이(런타임 buildTerrain)
//  (시장 건물 옥상 = 평지 기준 하네스라 서문 판은 H 0, 광장,꽃밭은 실제 땅 높이)
//  1. 대구 서문시장: NO_GLASS 원(230 m) 안 건물 유리 벽 0, 원 밖 유리 건물은 그대로 남음(전국 규칙 아님), 12 m 넘는 시장 건물 옥상 이름 판(판 수 = 글 판 수)
//  2. 여수 이순신광장: 포장 판 윗면이 판 안 다섯 점 지반보다 높음(비탈에서 땅이 안 비침), 받침 위 인물(받침 윗면 위 상자 ≥ 5),
//     거북선(shipSteps) = 한 척, 몸통이 물칸(덮개 8) 위, 광장 고리 밖
//  3. 울산 태화강 꽃밭: 꽃밭마다 꽃 덩이 ≥ 8, 두 색 이상, 테두리 윗면이 네 귀 지반 최고 + 0.25 이상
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
const SPOTS = [['sm', 35.86943, 128.57991], ['ys', 34.73927, 127.735913], ['th', 35.550716, 129.301863]].map(([id, la, lo]) => { const [x, z] = toXZ(la, lo); return [id, x, z, Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE)]; });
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
const T0 = (await import('../public/props/plaza-sites.js')), KS = await import('../src/korea-stream.js'), { decodeChunk } = await import('../src/chunk-decode.js');
const spot = id => SPOTS.find(s => s[0] === id);
const ctxOf = (tx, tz) => {
  const nb = []; for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { const c = built.get((tx + dx) + ',' + (tz + dz)); if (c) nb.push(c); }
  assert.equal(nb.length, 9);
  const blds = nb.flatMap(n => n.coll.filter(q => !q.bx && !q.tank && !q.ledge).flatMap(q => cc.quads(q))), roads = nb.flatMap(n => n.roads);
  return { tx, tz, roads, coll: built.get(tx + ',' + tz).coll, rd: sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt: sp.gridIndex(blds, q => [q.x0 - 0.4, q.z0 - 0.4, q.x1 + 0.4, q.z1 + 0.4]) };
};
const res = {};
// 1
{
  const [, , , TX, TZ] = spot('sm'), [, la, lo, r] = KS.NO_GLASS.find(g => g[0] === 'daegu-seomun'), [gx, gz] = toXZ(la, lo);
  let inG = 0, outG = 0;
  for (const [k, rw] of raws) {
    const [a, b] = k.split(',').map(Number); if (Math.abs(a - TX) > 1 || Math.abs(b - TZ) > 1) continue;
    for (const B of decodeChunk(rw.buf).buildings) { if (!(B.flags & 2)) continue; let cx = 0, cz = 0; for (let i = 0; i < B.pts.length; i += 2) { cx += B.pts[i]; cz += B.pts[i + 1]; } cx /= B.pts.length / 2; cz /= B.pts.length / 2; if (Math.hypot(cx - gx, cz - gz) < r) inG++; else outG++; }
  }
  assert.ok(inG === 0 && outG > 0, `Seomun glass inside ${inG}, outside ${outG}`);
  const A = (await import('../public/props/market-arcades.js')).make(L), SMod = await import('../public/props/sokcho-market.js');
  const SM = SMod.make(L, A, SMod.SEOMUN, { roofs: false, label: '서문시장', name: 'seomun-market', halls: true, gates: false }), m = SM.circleOf(O);
  const ctx = { ...ctxOf(TX, TZ), H: () => 0, m }, out = SM.place(ctx), R = SM.placeSteps.last;
  const tops = out.filter(it => it.t === 1 && it.s[1] === 2.8 && it.s[2] === 0.25);
  assert.ok(tops.length >= 2 && out.filter(it => it.t === 2).length === R.boards, `Seomun top boards ${tops.length}, boards ${R.boards}`);
  for (const it of tops) assert.ok(it.y > SMod.TOP_H - 3, 'top board high on the hall');
  Object.assign(res, { glassIn: inG, glassOut: outG, topBoards: tops.length, boards: R.boards });
}
// 2
{
  const PS = T0.make(L), sites = PS.sitesOf(O), g = sites[0], [px, pz] = g.deep, tx = Math.floor(px / 500), tz = Math.floor(pz / 500);
  const ctx = { ...ctxOf(tx, tz), H: Hh, cover, sites };
  const out = PS.placeSteps(ctx), ship = PS.shipSteps(ctx);
  const plates = out.filter(it => it.t === 0 && it.s[0] === T0.PSTEP && it.s[2] === T0.PSTEP);
  let lowPts = 0;
  for (const it of plates) { const top = it.y + it.s[1] / 2, c = Math.cos(it.yaw), s = -Math.sin(it.yaw); for (const [a, b] of [[0, 0], [0.45, 0.45], [-0.45, 0.45], [0.45, -0.45], [-0.45, -0.45]]) { const qx = it.x + (c * a + Math.sin(it.yaw) * b) * T0.PSTEP, qz = it.z + (s * a + Math.cos(it.yaw) * b) * T0.PSTEP; if (Hh(qx, qz) > top - 0.01) lowPts++; } }
  const ped = out.find(it => it.s[0] === 3 && it.s[2] === 3), figure = out.filter(it => ped && Math.hypot(it.x - ped.x, it.z - ped.z) < 1.2 && it.y > ped.y + ped.s[1] / 2 + 0.05);
  const hull = ship.find(it => it.s[2] === T0.SHIP_L);
  assert.ok(plates.length > 100 && lowPts === 0, `plates ${plates.length}, ground above plate top at ${lowPts} points`);
  assert.ok(ped && figure.length >= 5, `plinth figure parts ${figure.length}`);
  assert.ok(PS.shipSteps.last.ship === 1 && hull && cover(hull.x, hull.z) === 8 && !sp.pip(hull.x, hull.z, g.P), 'one turtle ship on the water outside the square');
  Object.assign(res, { plates: plates.length, figure: figure.length, shipItems: ship.length });
}
// 3
{
  const GD = await import('../public/props/gardens.js'), G = GD.make(L), [, , , TX, TZ] = spot('th');
  const ctx = { ...ctxOf(TX, TZ), H: Hh, cover };
  const out = G.place(ctx), beds = out.filter(it => it.s[1] > 0.3 && Math.abs(it.s[0] - 6.2) < 1e-9);
  assert.ok(beds.length >= 10, 'beds ' + beds.length);
  for (const b of beds) {
    const cl = out.filter(it => Math.abs(it.s[0] - 0.62) < 1e-9 && Math.hypot(it.x - b.x, it.z - b.z) < 3.2);
    const cols = new Set(cl.map(it => it.col.join(',')));
    assert.ok(cl.length >= 8 && cols.size >= 2, `bed clumps ${cl.length}, colours ${cols.size}`);
    const c = Math.cos(b.yaw), s = -Math.sin(b.yaw), top = b.y + b.s[1] / 2;
    for (const [a, d] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) assert.ok(top >= Hh(b.x + c * a * 3 + Math.sin(b.yaw) * d * 1.25, b.z + s * a * 3 + Math.cos(b.yaw) * d * 1.25) + 0.25 - 1e-6, 'bed edging above every corner');
  }
  res.beds = beds.length;
}
console.log('[PASS] regional-1215k-sites', JSON.stringify(res));
process.exit(0);
