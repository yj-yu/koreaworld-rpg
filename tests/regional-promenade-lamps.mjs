// 지방 산책로 가로등 밤 모습 검사 (gpu-a shots-1212-c 3: 해운대 밤 가로등 빛이 거의 안 보임) (node tests/regional-promenade-lamps.mjs)
//  1. 해운대 3×3 워커 짓기 + promenades 런타임(장면에 실제 길 가로등 웅덩이 메시: src/props/streetlights.js makePoolMat/makePoolMesh, traffic-meta.json)
//  2. 낮(uGlow 0): 머리 발광,웅덩이 메시 안 보임, 행렬 쓰기도 미룸(그리기 0, 낮 비용 0)
//  3. 밤(uGlow 1): 가로등마다 머리 발광 1(등 머리 상자를 덮음, 색 = 길 가로등 LED, 세기 = 길 가로등 등 발광 9 × uGlow),
//     웅덩이는 길 가로등 웅덩이 재질 그 자체(같은 셰이더,uGlow), 평지에선 가로등마다 1, 등 머리 아래 중심, 산책로 방향 8 × 가로 6m(반지름), 밝기 열 = 1
//     해질녘(0.6): 세기 5.4. 다시 낮: 숨김
//  4. 비탈(지형 기울기): 남은 웅덩이 둘레 8점이 가운데와 0.35m 안(줄이거나 생략)
//  5. 서울 청크 0, dispose: 장면에서 빠지고 같이 쓰는 길 가로등 재질은 dispose 안 함
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ChunkCollider } from '../src/streamer.js';
import { ROOF_PALETTE, CHUNK_SIZE } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { setTrafficMeta, makePoolMat, makePoolMesh } from '../src/props/streetlights.js';

const prom = JSON.parse(fs.readFileSync('public/props/promenades.json', 'utf8')), bike = JSON.parse(fs.readFileSync('public/traffic-ext/bike-paths.json', 'utf8'));
const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const O = manifest.origin, toXZ = (lat, lon) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz];
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const origFetch = globalThis.fetch;
const [SX, SZ] = toXZ(35.1587, 129.1604), TX = Math.floor(SX / CHUNK_SIZE), TZ = Math.floor(SZ / CHUNK_SIZE);
const raws = [];
globalThis.fetch = async url => {
  const s = String(url);
  if (s.endsWith('korea-overview.bin')) { const b = fs.readFileSync('public/data/korea-overview.bin'); return { ok: true, arrayBuffer: async () => ab(b) }; }
  if (s.endsWith('korea-atlas.json')) return { ok: true, json: async () => JSON.parse(fs.readFileSync('public/data/korea-atlas.json', 'utf8')) };
  const i = s.indexOf('korea/');
  if (i >= 0) { const fp = path.join('public', s.slice(i)); if (!fs.existsSync(fp)) return { ok: false, status: 404 }; const b = fs.readFileSync(fp); return { ok: true, status: 200, arrayBuffer: async () => ab(b) }; }
  return new Response(null, { status: 404 });
};
try {
  const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
  await kr.readyP;
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { assert.ok(!manifest.chunks[`${TX + dx},${TZ + dz}`]); raws.push({ tx: TX + dx, tz: TZ + dz, buf: (await kr.buildChunk(TX + dx, TZ + dz)).raw }); }
} finally { globalThis.fetch = origFetch; }
let last, rr;
const ready = new Promise(r => { rr = r; });
globalThis.self = { location: { href: 'https://example.test/src/chunk-worker.js' }, postMessage(v) { last = v; if (v.type === 'ready') rr(); } };
globalThis.postMessage = (...a) => globalThis.self.postMessage(...a);
globalThis.fetch = async () => ({ json: async () => ({ circles: [] }) });
let built;
try {
  await import('../src/chunk-worker.js');
  self.onmessage({ data: { type: 'init', grid: { x0: -25000, z0: -25000, nx: 2, nz: 2, cell: 50000 }, tables: WORKER_TABLES, roofPalette: ROOF_PALETTE } });
  await ready;
  built = raws.map(r => { last = null; self.onmessage({ data: { type: 'build', lod: 'near', buffer: r.buf.slice(0) } }); assert.equal(last?.type, 'built'); return { tx: r.tx, tz: r.tz, coll: last.coll, roads: last.roadSegs }; });
} finally { delete globalThis.self; globalThis.fetch = origFetch; }

const sp = await import('../src/street-props.js');
const PR = (await import('../public/props/promenades.js')).make({ THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, run: sp.run, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg });
const cc = new ChunkCollider();
for (const c of built) cc.setChunk(`${c.tx},${c.tz}`, c.coll);
function* ways(x, z) { const c = built.find(c => c.tx === Math.floor(x / CHUNK_SIZE) && c.tz === Math.floor(z / CHUNK_SIZE)); if (c) yield* c.roads; }
const streamerOf = () => ({ root: { children: [] }, mats: { shop: new THREE.MeshBasicMaterial(), road: new THREE.MeshBasicMaterial() }, committedCount: 1, hasTerrainAt: () => true, roadWaysAround: ways, korea: { buildChunk: async () => ({ signs: [] }) } });
const TM = JSON.parse(fs.readFileSync('public/data/traffic-meta.json', 'utf8'));
setTrafficMeta(TM);
const LED = TM.led;
// 실제 길 가로등 웅덩이 메시(이름 streetlight-pools)를 장면에
const streetPools = () => { const uGlow = { value: 0 }, mat = makePoolMat(uGlow, LED, TM.lightPoolFrag), { pools } = makePoolMesh(10, mat, 'streetlight-pools'); return { uGlow, mat, pools }; };
// 인스턴스 행렬은 float32(원점에서 약 267 km라 자리 오차 0.03m 안팎)
const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), E = new THREE.Euler();
async function runtime(H, chunks = {}) {
  const scene = new THREE.Scene(), sl = streetPools();
  scene.add(sl.pools);
  let matDisposed = 0;
  sl.mat.addEventListener('dispose', () => matDisposed++);
  const layer = PR.create({ scene, streamer: streamerOf(), coll: cc, isLowSpec: () => false, heightAt: H, manifest: { origin: O, chunks } }, { prom, bike });
  const pp = { x: SX, y: 0, z: SZ };
  const step = async n => { for (let f = 0; f < n; f++) { layer.update(1 / 60, pp); await new Promise(r => setImmediate(r)); } };
  for (let f = 0; f < 3000 && (f < 10 || layer.busy); f++) await step(1);
  const N = layer.night, lamps = layer.items.filter(it => it.lh);
  // 2. 낮
  assert.equal(N.heads.visible, false, 'day: lamp heads not drawn');
  assert.equal(N.pools?.visible, false, 'day: pools not drawn');
  assert.equal(N.heads.count, 0, 'day: head matrices not written yet');
  // 3. 밤
  sl.uGlow.value = 1; await step(2);
  const res = { lamps: lamps.length, heads: N.heads.count, pools: N.pools.count };
  if (lamps.length) {
    assert.equal(N.heads.visible, true, 'night: lamp heads drawn');
    assert.equal(N.pools.visible, N.pools.count > 0, 'night: pools drawn where placed');
  }
  assert.equal(N.heads.count, lamps.length, 'one glowing head per lamp');
  assert.equal(N.pools.material, sl.mat, 'pools share the street lamp pool material (same shader and uGlow)');
  assert.equal(N.pools.renderOrder, sl.pools.renderOrder);
  assert.ok(N.heads.material.emissive.r === LED[0] && Math.abs(N.heads.material.emissive.g - LED[1]) < 1e-6 && Math.abs(N.heads.material.emissive.b - LED[2]) < 1e-6, 'head glow colour = street lamp LED');
  assert.equal(N.heads.material.emissiveIntensity, 9, 'head glow = street lamp lamp-part emissive 9 x uGlow');
  for (let i = 0; i < N.heads.count; i++) {
    N.heads.getMatrixAt(i, M); M.decompose(P, Q, S);
    const h = lamps[i];
    assert.ok(Math.hypot(P.x - h.x, P.y - h.y, P.z - h.z) < 0.05, 'head glow on the lamp head');
    assert.ok(0.42 >= h.s[0] && 0.16 >= h.s[1] && 0.28 >= h.s[2], 'glow box covers the pale head box');
  }
  const ring = Array.from({ length: 8 }, (_, i) => [Math.cos(i * Math.PI / 4), Math.sin(i * Math.PI / 4)]);
  for (let i = 0; i < N.pools.count; i++) {
    N.pools.getMatrixAt(i, M); M.decompose(P, Q, S); E.setFromQuaternion(Q, 'YXZ');
    const h = lamps.find(l => Math.hypot(l.x - P.x, l.z - P.z) < 0.05);
    assert.ok(h, 'pool centred under a lamp head');
    assert.ok(Math.abs(P.y - H(P.x, P.z) - 0.29) < 0.05, 'pool lift as street lamp pools (0.29)');
    assert.ok(Math.abs(S.y - 1) < 1e-6, 'pool brightness column 1 (vK)');
    assert.ok(Math.abs(S.x / S.z - 8 / 6) < 1e-6 && S.x <= 8 + 1e-6 && S.x >= 8 * 0.45 - 1e-6, 'pool 8 m along the path x 6 m across');
    assert.ok(Math.abs(Math.sin(E.y - h.yaw)) < 1e-3, 'pool long axis along the path');
    const c = Math.cos(h.yaw), s = Math.sin(h.yaw), g = H(P.x, P.z);
    for (const [u, v] of ring) { const lx = u * S.x, lz = v * S.z; assert.ok(Math.abs(H(P.x + lx * c + lz * s, P.z - lx * s + lz * c) - g) <= 0.35 + 0.05, 'pool edge on the ground'); }
  }
  // 해질녘, 다시 낮
  sl.uGlow.value = 0.6; await step(1);
  assert.ok(Math.abs(N.heads.material.emissiveIntensity - 5.4) < 1e-9, 'sunset glow 0.6');
  sl.uGlow.value = 0; await step(1);
  assert.equal(N.heads.visible || N.pools.visible, false, 'day again: hidden');
  layer.dispose();
  assert.deepEqual(scene.children, [sl.pools], 'dispose removes heads and pools, keeps the street lamp pools');
  assert.equal(matDisposed, 0, 'shared street lamp pool material not disposed');
  return res;
}
const flat = await runtime(() => 0);
assert.ok(flat.lamps >= 6, `Haeundae lamps in range ${flat.lamps}`);
assert.equal(flat.pools, flat.lamps, 'flat ground: one pool per lamp at full size');
const slope = await runtime((x, z) => 0.06 * x + 0.03 * z);
assert.equal(slope.heads, slope.lamps);
assert.ok(slope.pools <= slope.lamps, 'slope: pools shrink or drop');
const steep = await runtime((x, z) => 0.2 * x);
assert.ok(steep.pools < steep.lamps, 'steep ground: some pools dropped');
const seoul = await runtime(() => 0, Object.fromEntries(built.map(c => [`${c.tx},${c.tz}`, { tx: c.tx, tz: c.tz }])));
assert.equal(seoul.heads + seoul.pools, 0, 'Seoul-listed chunks: no lamps');
console.log(`[PASS] regional-promenade-lamps Haeundae: ${flat.lamps} lamps -> ${flat.heads} glowing heads (LED x 9 x uGlow), ${flat.pools} pools on the street lamp pool material (8 x 6 m) | slope ${slope.pools}/${slope.lamps}, steep ${steep.pools}/${steep.lamps} | day hidden, Seoul 0`);
