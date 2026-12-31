// [BLDG-D] gpu-a shots-1214-n 진주 1,2: 진주성(성벽,촉석루,성문)이 없음(35.1890,128.0790), 성 남쪽 반이 강물(35.1885,128.0805) 검사 (node tests/regional-jinju-fortress.mjs)
//   public/props/jinju-fortress.js(river-parks.js create가 같이 만듦): 추정 성곽 고리 성벽 + 여장, 성문 둘(문루), 촉석루,서장대,북장대 누각
//  1. 자리: 쏜 자리 두 곳(35.1890,128.0790 / 35.1882,128.0780)이 고리 안, 35.1885,128.0805는 고리 밖(런타임 물 칸 = 남강, 성벽 바깥), 촉석루 자리 지형 물 칸 아님
//     고리 바깥 법선이 고리 가운데에서 멀어짐, 남쪽(강가) 변 조각마다 바깥 40 m 안에 물 칸(성벽이 강가를 따름), 고리 안쪽 3 m는 물 칸 아님
//  2. 워커 빌드 3 × 3 + 런타임 지형: 결정적, 성벽 조각 300+(둘레 대부분, 건너뛴 것 ≤ 15 %), 벽 윗면 = 안팎 최고 지반 + WALL_H, 밑 = 최저 − SINK, 조각 가운데 건물 밖,차도 밖
//     여장은 바깥 쪽, 성문 2, 누각 5(문루 2 + 3), 쏜 자리 120 m 안 성벽 조각 20+ 와 누각 1+, 등 머리 수 = 기록
//  3. 런타임: river-parks create가 jinju-fortress 메시(상자 수 = 배치), 낮 등 꺼짐, 밤 등 = 등 머리 수, dispose 뒤 장면 빔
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
const SPOTS = [['jinjuseong', 35.1895, 128.0795]].map(([id, la, lo]) => { const [x, z] = toXZ(la, lo); return [id, x, z, Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE)]; });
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

const FM = await import('../public/props/jinju-fortress.js'), FX = FM.make(L), forts = FX.fortsOf(O), F = forts[0];
const { inPoly } = await import('../scripts/lib/korea-cells.mjs');
const Hh = (x, z) => { const t = TT.get(Math.floor(x / 1000) + ',' + Math.floor(z / 1000)); const fx = (x - t.x0) / t.cell, fz = (z - t.z0) / t.cell, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, g = (a, b) => t.heights[b * t.n + a]; return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v; };
// 1
for (const [la, lo] of [[35.1890, 128.0790], [35.1882, 128.0780]]) assert.ok(inPoly(...toXZ(la, lo), F.ring), `${la},${lo} inside the ring`);
{ const [x, z] = toXZ(35.1885, 128.0805); assert.ok(!inPoly(x, z, F.ring) && cover(x, z) === 3, '35.1885,128.0805: river outside the south wall'); }
const ck = F.pavs.find(p => p.id === 'chokseokru'); assert.ok(cover(ck.x, ck.z) !== 3 && inPoly(ck.x, ck.z, F.ring), 'Chokseokru on land inside');
let cx = 0, cz = 0; for (let i = 0; i < F.ring.length; i += 2) { cx += F.ring[i]; cz += F.ring[i + 1]; } cx /= F.ring.length / 2; cz /= F.ring.length / 2;
// 강가 변: 촉석문 남쪽 ~ 촉석루 서쪽(고리 점 5 ~ 8). 동쪽 변,그 서쪽 변은 강에서 떨어짐
const south = F.edges.slice(5, 8);
for (const e of F.edges) {
  const mx = (e.ax + e.bx) / 2, mz = (e.az + e.bz) / 2;
  assert.ok((mx - cx) * e.nx + (mz - cz) * e.nz > 0, 'outward normal');
  assert.ok(inPoly(mx - e.nx * 3, mz - e.nz * 3, F.ring) && !inPoly(mx + e.nx * 3, mz + e.nz * 3, F.ring), 'normal crosses the ring');
}
for (const e of south) for (let t = 2; t < e.l - 2; t += 4) {
  const x = e.ax + e.ux * t, z = e.az + e.uz * t;
  let w = false; for (let d = 0; d <= 40 && !w; d += 2) w = cover(x + e.nx * d, z + e.nz * d) === 3;
  assert.ok(w, `south wall follows the river (water within 40 m outside) at edge ${F.edges.indexOf(e)} ${t.toFixed(0)} of ${e.l.toFixed(0)} m`);
  assert.ok(cover(x - e.nx * 3, z - e.nz * 3) !== 3, `land inside the south wall edge ${F.edges.indexOf(e)} ${t.toFixed(0)} of ${e.l.toFixed(0)}`);
}
// 2
const blds = [...built.values()].flatMap(n => n.coll.filter(b => !b.bx && !b.tank && !b.ledge).flatMap(b => cc.quads(b))), roads = [...built.values()].flatMap(n => n.roads);
const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, b => [b.x0, b.z0, b.x1, b.z1]);
const inB = (x, z) => bAt(x, z).some(o => sp.isBldg(o) && o.pts && sp.pip(x, z, o.pts));
const tot = { pieces: 0, skipped: 0, crenels: 0, gates: 0, pavilions: 0, lamps: 0 }, all = [];
for (const c of built.values()) {
  const ctx = { tx: c.tx, tz: c.tz, bAt, rd, H: Hh, forts }, items = FX.place(ctx), st = FX.placeSteps.last;
  assert.deepEqual(FX.place(ctx), items, 'deterministic');
  for (const k in tot) tot[k] += st[k];
  assert.equal(items.filter(i => i.lh).length, st.lamps, 'lamp heads = lamps');
  for (const s of st.segs) {
    assert.ok(!inB(s.x, s.z) && !rd(s.x, s.z, 0.5, 5), 'wall off buildings and roads');
    const w = items.find(i => Math.abs(i.x - s.x) < 1e-9 && Math.abs(i.z - s.z) < 1e-9 && i.s[2] === FM.WALL_T);
    assert.ok(w && Math.abs(w.y + w.s[1] / 2 - s.top) < 1e-6 && Math.abs(w.y - w.s[1] / 2 - (s.g - FM.SINK)) < 1e-6, 'wall top and foot');
    for (const d of [-1.7, 1.7]) assert.ok(s.top >= Hh(s.x + s.nx * d, s.z + s.nz * d) + FM.WALL_H - 1e-6, 'wall stands WALL_H over the ground on both faces');
  }
  for (const it of items.filter(i => i.s[1] === FM.CREN_H)) { const s = st.segs.reduce((b, q) => Math.hypot(q.x - it.x, q.z - it.z) < Math.hypot(b.x - it.x, b.z - it.z) ? q : b); assert.ok((it.x - s.x) * s.nx + (it.z - s.z) * s.nz > 0.5, 'crenels on the outer side'); }
  all.push(...items);
}
const per = F.edges.reduce((a, e) => a + Math.ceil(e.l / FM.PIECE), 0);
assert.ok(tot.pieces >= 300 && tot.skipped <= 0.15 * per, `wall pieces ${tot.pieces}/${per}, skipped ${tot.skipped}`);
assert.ok(tot.gates === 2 && tot.pavilions === 5 && tot.crenels > tot.pieces, `gates ${tot.gates}, pavilions ${tot.pavilions}, crenels ${tot.crenels}`);
const [X, Z] = toXZ(35.1890, 128.0790);
const nearW = all.filter(i => i.s[2] === FM.WALL_T && Math.hypot(i.x - X, i.z - Z) < 120).length;
assert.ok(nearW >= 20, `wall pieces within 120 m of the shot: ${nearW}`);
// Both gates used to be solid stone with a dark rectangle painted on each face.
// Sample the actual rotated boxes all the way from the street into the courtyard.
for (const { id, x, z, e } of F.gates) {
  const near = all.filter(it => Math.hypot(it.x - x, it.z - z) < 15 && !it.lh);
  const occupied = (u, d, h) => {
    const px = x + u * e.ux + d * e.nx, pz = z + u * e.uz + d * e.nz;
    const y = Hh(px, pz) + h;
    return near.some(it => {
      const c = Math.cos(it.yaw), s = Math.sin(it.yaw), dx = px - it.x, dz = pz - it.z;
      return Math.abs(y - it.y) <= it.s[1] / 2 &&
        Math.abs(dx * c - dz * s) <= it.s[0] / 2 &&
        Math.abs(dx * s + dz * c) <= it.s[2] / 2;
    });
  };
  for (let d = -5; d <= 5; d += 0.25) for (const u of [-1.5, 0, 1.5]) {
    assert.ok(!occupied(u, d, 1.7), id + ' open at eye height');
  }
  for (const side of [-1, 1]) assert.ok(occupied(side * 3, 0, 1.7), id + ' solid pier');
}
assert.equal(all.filter(it => it.fallback && it.s[0] === 0.38).length, 18, '5 x 4 perimeter');
// 3
const RP = (await import('../public/props/river-parks.js')).make(L);
const cc2 = new ChunkCollider(); for (const [k, c] of built) cc2.setChunk(k, c.coll);
const streamer = { root: { children: [] }, mats: { shop: new THREE.MeshBasicMaterial(), road: new THREE.MeshBasicMaterial() }, committedCount: 1, hasTerrainAt: () => true, roadsOfChunk: (tx, tz) => built.get(`${tx},${tz}`)?.roads || [], *roadWaysAround(x, z) { yield* built.get(`${Math.floor(x / 500)},${Math.floor(z / 500)}`)?.roads || []; }, korea: { buildChunk: async () => ({ signs: [] }) } };
const scene = new THREE.Scene(), glow = { value: 0 }, sl = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: { uGlow: glow } }));
sl.name = 'streetlight-pools'; scene.add(sl);
const layer = RP.create({ scene, streamer, coll: cc2, isLowSpec: () => false, heightAt: Hh, coverAt: cover, manifest: { origin: O, chunks: {} } }, { parks: { lines: [], points: [] }, bike: { paths: [] } });
const p = { x: X, y: 0, z: Z };
for (let f = 0; f < 6000 && (f < 10 || layer.busy); f++) { layer.update(1 / 60, p); await new Promise(r => setImmediate(r)); }
const fm = scene.getObjectByName('jinju-fortress');
assert.ok(fm && layer.fortress && fm === layer.fortress.mesh && fm.count === layer.fortress.items.length && fm.count > 500, `runtime ${fm?.count}`);
assert.ok(!layer.fortress.heads.visible, 'day: lamps off');
glow.value = 1; layer.update(1 / 60, p);
const lit = layer.fortress.items.filter(i => i.lh).length;
assert.ok(layer.fortress.heads.visible && layer.fortress.heads.count === Math.min(400, lit) && lit > 0, `night lamps ${layer.fortress.heads.count}/${lit}`);
const rt = { boxes: fm.count, lamps: layer.fortress.heads.count };
assert.ok(fm.instanceMatrix.count <= 2048, 'local allocation fits the visible district');
const landmarks = new THREE.Group(), hero = new THREE.Group();
landmarks.name = 'seoul-hero-landmarks';
hero.name = 'lm-near-jinju-jinjuseong-chokseoknu';
scene.add(landmarks);
layer.update(1 / 60, p);
const proxy = layer.fortress.items.findIndex(it => it.fallback && !it.lh);
assert.ok(proxy >= 0);
const scale = () => {
  const m = new THREE.Matrix4();
  fm.getMatrixAt(proxy, m);
  return m.getMaxScaleOnAxis();
};
const size = scale();
fm.onBeforeRender(); // warm
layer.update(1 / 60, p);
const camera = new THREE.PerspectiveCamera(45, 1, .1, 2000), renderer = { isWebGLRenderer: true };
const savedGame = globalThis.__game;
globalThis.__game = { camera };
const it = layer.fortress.items[proxy];
camera.position.set(X, it.y + 8, Z);
camera.lookAt(it.x, it.y, it.z);
camera.updateMatrixWorld();
function checkCopy() {
  const original = fm.instanceMatrix, expected = new THREE.Matrix4();
  fm.getMatrixAt(proxy, expected);
  scene.onBeforeRender(renderer, scene, camera);
  for (const name of ['_cull0', '_cull1']) fm.geometry.getAttribute(name).onUploadCallback();
  fm.onBeforeRender(renderer, scene, camera);
  assert.ok(fm.count && fm.count < rt.boxes);
  const m = new THREE.Matrix4();
  let found = false;
  for (let i = 0; i < fm.count; i++) {
    fm.getMatrixAt(i, m);
    if (m.equals(expected)) found = true;
  }
  assert.ok(found, 'the visible copy follows the current pavilion scale');
  fm.onAfterRender(renderer, scene, camera);
  assert.equal(fm.instanceMatrix, original);
  assert.equal(fm.count, rt.boxes);
}
checkCopy();
for (let i = 0; i < 2; i++) {
  landmarks.add(hero);
  layer.update(1 / 60, p);
  checkCopy();
  assert.ok(scale() < 0.001, 'only the detailed Chokseokru remains');
  assert.equal(layer.fortress.heads.count, layer.fortress.items.filter(it => it.lh && !it.fallback).length);
  landmarks.remove(hero);
  layer.update(1 / 60, p);
  checkCopy();
  assert.equal(scale(), size, 'proxy returns after eviction');
  assert.equal(layer.fortress.heads.count, lit);
}
globalThis.__game = savedGame;
layer.dispose();
scene.remove(landmarks);
assert.deepEqual(scene.children, [sl], 'dispose');
console.log('[PASS] regional-jinju-fortress', JSON.stringify({ ...tot, ringPieces: per, nearShot: nearW, runtime: rt }));
process.exit(0);
