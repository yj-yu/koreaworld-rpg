// 둔산 단지 주차장,놀이터 판 높이(gpu-a shots-1213-n 1: 판이 잔디보다 0.3 m쯤 올라와 옆면이 보임)와 찍을 자리(public/props/apt-lots.js)
//  지형 = 2 km 개관(macroHeightAt) + 작은 기복(진폭 0.15 m, 파장 약 23,31 m: 10 m DEM 굴곡 흉내)
//  1. gpu-a 단지 위 두 자리(36.3565, 127.3775 / 36.3520, 127.3888) 청크: 주차장 ≥ 10, 놀이터 ≥ 1
//     모든 주차장,놀이터 판(기울인 상자 윗면, 실제 행렬로)의 가장자리 0.5 m 간격 점에서 윗면 − 지반 ≤ 0.25 m(옆면 보임 상한), 판 안 1 m 간격 점에서 윗면 ≥ 지반(땅이 안 뚫음)
//     칸(교통 주차 자리) 높이 = 그 자리 판 윗면 ± 0.03
//  2. 런타임: 각 자리에 서면 apt-lots 상자 > 200 그려짐, mesh.userData.playgrounds에 300 m 안 놀이터 ≥ 1
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import * as THREE from 'three';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ChunkCollider } from '../src/streamer.js';
import { ROOF_PALETTE, CHUNK_SIZE } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const O = manifest.origin, toXZ = (lat, lon) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz];
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
// gpu-a shots-1213-n 1 단지 위 두 자리(둔산), DISTRICTS 가운데(36.3545, 127.3835)는 동 없는 청크라 거기 서면 아무것도 안 보임
const SPOTS = [['dunsan-w', 36.3565, 127.3775], ['dunsan-e', 36.3520, 127.3888]].map(([id, la, lo]) => { const [x, z] = toXZ(la, lo); return [id, x, z, Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE)]; });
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
  for (const [k, r] of raws) { last = null; self.onmessage({ data: { type: 'build', lod: 'near', buffer: r.buf.slice(0) } }); assert.equal(last?.type, 'built'); built.set(k, { ...r, coll: last.coll, roads: last.roadSegs }); }
} finally { delete globalThis.self; globalThis.fetch = origFetch; }
const sp = await import('../src/street-props.js');
const L = { THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, run: sp.run, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg, ring: sp.ring, hash: sp.hash };
const cc = new ChunkCollider(); for (const [k, c] of built) cc.setChunk(k, c.coll);
const kr2 = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
{ const f0 = globalThis.fetch; globalThis.fetch = async url => { const s = String(url);
  if (s.endsWith('korea-overview.bin')) { const b = fs.readFileSync('public/data/korea-overview.bin'); return { ok: true, arrayBuffer: async () => ab(b) }; }
  if (s.endsWith('korea-atlas.json')) return { ok: true, json: async () => JSON.parse(fs.readFileSync('public/data/korea-atlas.json', 'utf8')) };
  return new Response(null, { status: 404 }); }; try { await kr2.readyP; } finally { globalThis.fetch = f0; } }
const H = (x, z) => kr2.macroHeightAt(x, z) + 0.15 * Math.sin(x / 3.7) * Math.cos(z / 4.9);
const AL = (await import('../public/props/apt-lots.js')).make(L), mk = AL.circlesOf({ manifest });
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), QP = new THREE.Quaternion(), V = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), RX = new THREE.Vector3(1, 0, 0), RZ = new THREE.Vector3(0, 0, 1);
// 상자 윗면 점(로컬 u, v는 −0.5 ~ 0.5)의 세계 좌표(apt-lots write와 같은 회전)
const topPt = (it, u, v) => { Q.setFromAxisAngle(UP, it.yaw); if (it.p) Q.multiply(QP.setFromAxisAngle(RX, it.p)); if (it.ro) Q.multiply(QP.setFromAxisAngle(RZ, it.ro)); M4.compose(new THREE.Vector3(it.x, it.y, it.z), Q, new THREE.Vector3(...it.s)); return V.set(u, 0.5, v).applyMatrix4(M4); };
const res = {};
for (const [id, , , TX, TZ] of SPOTS) {
  const nb = []; for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) nb.push(built.get((TX + dx) + ',' + (TZ + dz)));
  const c = built.get(TX + ',' + TZ), blds = nb.flatMap(n => n.coll.filter(b => sp.isBldg(b)).flatMap(b => cc.quads(b))), roads = nb.flatMap(n => n.roads);
  const ctx = { tx: TX, tz: TZ, coll: c.coll, H, roads, rd: sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt: sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]), mk };
  const items = AL.place(ctx), R = AL.placeSteps.last;
  const pads = items.filter(it => Math.abs(it.s[2] - 16.4) < 1e-9 || (it.s[0] === 12 && it.s[2] === 9));
  assert.equal(pads.length, R.lots.length + R.playgrounds.length, 'one pad per lot and playground');
  let worst = 0, buried = 0;
  for (const it of pads) {
    const nu = Math.ceil(it.s[0] / 0.5), nv = Math.ceil(it.s[2] / 0.5);
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
      if (i && j && i < nu && j < nv) continue;
      const P = topPt(it, i / nu - 0.5, j / nv - 0.5); worst = Math.max(worst, P.y - H(P.x, P.z));
    }
    for (let u = -0.5; u <= 0.5; u += 1 / it.s[0]) for (let v = -0.5; v <= 0.5; v += 1 / it.s[2]) { const P = topPt(it, u, v); if (P.y < H(P.x, P.z) - 1e-3) buried++; }
  }
  for (const s of R.stalls) { const p = pads.find(q => { const c2 = Math.cos(q.yaw), s2 = Math.sin(q.yaw), dx = s.x - q.x, dz = s.z - q.z; return Math.abs(dx * c2 - dz * s2) <= q.s[0] / 2 && Math.abs(dx * s2 + dz * c2) <= q.s[2] / 2; });
    const c2 = Math.cos(p.yaw), s2 = Math.sin(p.yaw), dx = s.x - p.x, dz = s.z - p.z, P = topPt(p, (dx * c2 - dz * s2) / p.s[0], (dx * s2 + dz * c2) / p.s[2]);
    assert.ok(Math.abs(P.y - s.y) < 0.03, `${id}: stall height on the pad surface (${(P.y - s.y).toFixed(3)})`); }
  res[id] = { lots: R.lots.length, playgrounds: R.playgrounds.length, stalls: R.stalls.length, edgeMax: +worst.toFixed(3) };
  assert.ok(R.lots.length >= 10 && R.playgrounds.length >= 1, `${id} ${JSON.stringify(res[id])}`);
  assert.ok(worst <= 0.25, `${id}: pad sides stand at most 0.25 m over the ground (${worst.toFixed(3)})`);
  assert.equal(buried, 0, `${id}: ground does not poke through a pad`);
}
// 2
const near = [...built.values()];
const cc2 = new ChunkCollider(); for (const c of near) cc2.setChunk(`${c.tx},${c.tz}`, c.coll);
function* ways(x, z) { const c = near.find(c => c.tx === Math.floor(x / CHUNK_SIZE) && c.tz === Math.floor(z / CHUNK_SIZE)); if (c) yield* c.roads; }
const streamerOf = () => ({ root: { children: [] }, mats: { shop: new THREE.MeshBasicMaterial(), road: new THREE.MeshBasicMaterial() }, committedCount: 1, hasTerrainAt: () => true, roadWaysAround: ways, korea: { buildChunk: async () => ({ signs: [] }) } });
for (const [id, x, z] of SPOTS) {
  const scene = new THREE.Scene(), st = { x, z }, layer = AL.create({ scene, streamer: streamerOf(), coll: cc2, isLowSpec: () => false, heightAt: H, manifest: { origin: O, chunks: {} } });
  for (let f = 0; f < 4000 && (f < 10 || layer.busy); f++) { layer.update(1 / 60, st); await new Promise(r => setImmediate(r)); }
  const n = layer.mesh.count, pg = [...(layer.mesh.userData.playgrounds?.values() || [])].flat().filter(p => Math.hypot(p.x - x, p.z - z) < 300);
  layer.dispose();
  res[id].runtime = n; res[id].playgroundsIn300m = pg.length;
  assert.ok(n > 200 && pg.length >= 1, `${id}: shown at the spot ${JSON.stringify(res[id])}`);
}
console.log(`[PASS] regional-apt-lots-ground ${JSON.stringify(res)}`);
