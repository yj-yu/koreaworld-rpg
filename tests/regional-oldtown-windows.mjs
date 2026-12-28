// [BLDG-D] gpu-a shots-1214-r 목포: 근대 붉은 벽돌 건물 창이 검은 네모뿐이고 벽돌이 평평함 검사 (node tests/regional-oldtown-windows.mjs)
//   public/props/old-town.js 창마다 창살(세로 1 + 가로 1), 돌 창턱, 벽돌 건물 위층 창 돌 인방, 벽돌 건물 창 칸 사이 벽돌 기둥, 벽마다 걸레받이 돌 띠, 밤 불 켜진 창(old-town-lights)
//  1. 목포 3×3 청크: 창마다 창살 2, 창턱 1, 벽돌 기둥 > 0(벽돌 건물만), 걸레받이 = 벽 판 수, 불 켜진 창 = 창의 30 ~ 75 %(lw, 깊이 0.01, 벽 바깥 OUT + 0.1 ~ 0.15, 건물 밖)
//     새 상자는 벽 판(깊이 0.1),창틀(깊이 0.06, 폭 1.1/1.8) 모양을 쓰지 않음
//  2. 런타임: 큰 메시에서 lw 항목은 크기 0, 낮엔 old-town-lights 숨김, 밤(uGlow 1)엔 보이고 개수 = 큰 메시 lw 항목, 발광 > 1, dispose 뒤 장면 = 웅덩이 원본만
import { regionalRoadQueries } from './lib/regional-road-queries.mjs';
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
const SPOTS = [['mokpo', 34.7878, 126.3832]].map(([id, la, lo]) => { const [x, z] = toXZ(la, lo); return [id, x, z, Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE)]; });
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
const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - t * dx, z - az - t * dz); };
// 1
const tot = { buildings: 0, brick: 0, windows: 0, lit: 0, piers: 0 }, cnt = { panels: 0, plinths: 0, muntV: 0, muntH: 0, sills: 0, lintels: 0, lit: 0 };
for (const c of built.values()) {
  const ctx = { tx: c.tx, tz: c.tz, coll: c.coll, H, zones }, items = M.place(ctx), rec = { ...M.placeSteps.last };
  assert.deepEqual(M.place(ctx), items, 'deterministic');
  for (const k in tot) tot[k] += rec[k];
  const mine = c.coll.filter(b => sp.isBldg(b) && b.pts);
  for (const it of items) {
    if (it.lw) {
      cnt.lit++;
      assert.ok(it.s[2] === 0.01 && it.s[0] > 0.8 && it.s[1] > 1.4, 'lit pane shape');
      let d = Infinity; for (const b of mine) { const P = b.pts, n = P.length >> 1; for (let i = 0; i < n; i++) d = Math.min(d, segD(it.x, it.z, P[i * 2], P[i * 2 + 1], P[((i + 1) % n) * 2], P[((i + 1) % n) * 2 + 1])); }
      assert.ok(mine.every(b => !sp.pip(it.x, it.z, b.pts)) && d > OT.OUT + 0.1 && d < OT.OUT + 0.15, `lit pane in front of the glass ${d.toFixed(3)}`);
      continue;
    }
    const [a, b2, dp] = it.s;
    if (dp === 0.1) cnt.panels++;
    else if (dp === 0.14 && b2 === 0.8) cnt.plinths++;
    else if (dp === 0.03 && a === 0.05) cnt.muntV++;
    else if (dp === 0.03 && b2 === 0.05) cnt.muntH++;
    else if (dp === 0.2 && b2 === 0.08) cnt.sills++;
    else if (dp === 0.12 && b2 === 0.18) cnt.lintels++;
  }
}
assert.equal(cnt.lit, tot.lit);
assert.ok(tot.windows > 1000 && cnt.muntV === tot.windows && cnt.muntH === tot.windows && cnt.sills === tot.windows, `window detail ${JSON.stringify({ ...tot, ...cnt })}`);
assert.ok(cnt.lintels > 0 && cnt.lintels < tot.windows && tot.piers > 0 && cnt.plinths === cnt.panels, `brick relief ${JSON.stringify(cnt)} piers ${tot.piers}`);
assert.ok(tot.lit >= 0.3 * tot.windows && tot.lit <= 0.75 * tot.windows, `lit share ${tot.lit} / ${tot.windows}`);
// 2
const cc2 = new ChunkCollider(); for (const [k, c] of built) cc2.setChunk(k, c.coll);
const streamer = { root: { children: [] }, mats: { shop: new THREE.MeshBasicMaterial(), road: new THREE.MeshBasicMaterial() }, committedCount: 1, hasTerrainAt: () => true, ...regionalRoadQueries(built), korea: { buildChunk: async () => ({ signs: [] }) } };
const scene = new THREE.Scene(), pm = new THREE.ShaderMaterial({ uniforms: { uGlow: { value: 0 } } }), src = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), pm);
src.name = 'streetlight-pools'; scene.add(src);
const layer = M.create({ scene, streamer, coll: cc2, isLowSpec: () => false, heightAt: H, manifest: { origin: O, chunks: {} } });
const p = { x: X, y: 0, z: Z };
for (let f = 0; f < 6000 && (f < 10 || layer.busy); f++) { layer.update(1 / 60, p); await new Promise(r => setImmediate(r)); }
const om = scene.getObjectByName('old-town'), lm = scene.getObjectByName('old-town-lights');
const litItems = layer.items.filter(it => it.lw), m4 = new THREE.Matrix4(), sc = new THREE.Vector3(), q = new THREE.Quaternion(), v = new THREE.Vector3();
assert.ok(om && lm && litItems.length >= 200 && !lm.visible, `runtime lit ${litItems.length}, hidden by day`);
layer.items.forEach((it, i) => { if (!it.lw) return; om.getMatrixAt(i, m4); m4.decompose(v, q, sc); assert.ok(sc.x < 1e-3 && sc.y < 1e-3, 'lit pane hidden in the day mesh'); });
pm.uniforms.uGlow.value = 1; layer.update(1 / 60, p);
assert.ok(lm.visible && lm.count === litItems.length && lm.material.emissiveIntensity > 1, `lit at night ${lm.count}`);
pm.uniforms.uGlow.value = 0; layer.update(1 / 60, p);
assert.ok(!lm.visible, 'off again by day');
layer.dispose();
assert.deepEqual(scene.children, [src], 'dispose');
console.log('[PASS] regional-oldtown-windows', JSON.stringify({ ...tot, ...cnt, runtimeLit: lm.count }));
process.exit(0);
