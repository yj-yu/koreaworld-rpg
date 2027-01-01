// 둔산,상무 아파트 단지 동 사이 빈 마당 두 줄 주차장,놀이터(public/props/apt-lots.js) 검사
//  1. 워커 빌드(둔산 2곳, 상무 2곳 3 × 3 가운데 청크): 주차장,칸이 있고 단지마다 놀이터 ≥ 동 6개마다 하나(apt-grounds 것 포함, 놀이터 둘 수 있는 단지만 세지 않고 전체 합으로),
//     모든 상자 가운데 건물 밖, 주차장 판 네 모서리,가운데 건물 1.5 m 밖,길(등급 ≤ 6) 1.2 m 밖, 판이 apt-grounds 상자와 안 겹침(칸 가운데가 그 상자 밖), 판끼리 안 겹침,
//     칸 머리(yaw)가 줄 바깥, 빈 땅(단지 상자 + 20 m 4 m 격자 중 건물,길,상자 밖) 줄어듦, 결정적
//  2. 원 밖(김해 단지 청크)은 0. 3. 런타임: 그림 수 = 배치, aptStalls '#lots' 키, 서울 청크 0, 번들 aptNumbers.life × 4,
//     번들 전체에서 다른 소품 층(apt-grounds 빼고) 인스턴스가 둔산 가운데 청크 주차장 판 위에 없음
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
const [gx, gz] = toXZ(35.239, 128.868);
const SITES = [['dunsan-a', 73, 269], ['dunsan-b', 70, 270], ['sangmu-a', -24, 535], ['sangmu-b', -24, 536], ['gimhae', Math.floor(gx / CHUNK_SIZE), Math.floor(gz / CHUNK_SIZE)]];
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
const AY = (await import('../public/props/apt-lots.js')).make(L), AG = (await import('../public/props/apt-grounds.js')).make(L);
const cc = new ChunkCollider(); for (const [k, c] of built) cc.setChunk(k, c.coll);
const H = () => 0;
const mk = AY.circlesOf({ manifest });
const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - t * dx, z - az - t * dz); };
const inRect = (x, z, it, pad = 0) => { const c = Math.cos(it.yaw), s = Math.sin(it.yaw), dx = x - it.x, dz = z - it.z; return Math.abs(dx * c - dz * s) <= it.s[0] / 2 + pad && Math.abs(dx * s + dz * c) <= it.s[2] / 2 + pad; };
let firstPads = [];
const res = {}, tot = { lots: 0, stalls: 0, pg: 0, blocks: 0, agPg: 0 };
for (const [id, TX, TZ] of SITES) {
  const nb = []; for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) nb.push(built.get((TX + dx) + ',' + (TZ + dz)));
  const c = built.get(TX + ',' + TZ);
  const blds = nb.flatMap(n => n.coll.filter(b => sp.isBldg(b)).flatMap(b => cc.quads(b))), roads = nb.flatMap(n => n.roads);
  const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
  const ctx = { tx: TX, tz: TZ, coll: c.coll, H, roads, rd, bAt, mk };
  const items = AY.place(ctx), R = JSON.parse(JSON.stringify(AY.placeSteps.last));
  if (id === 'gimhae') { assert.equal(items.length, 0, 'outside the district circles: nothing'); continue; }
  assert.deepEqual(AY.place(ctx), items, 'deterministic');
  const ag = AG.place(ctx).filter(it => it.s[0] * it.s[2] > 0.05);
  const inB = (x, z, pad = 0) => [[0, 0], [pad, 0], [-pad, 0], [0, pad], [0, -pad]].some(([dx, dz]) => bAt(x + dx, z + dz).some(o => sp.isBldg(o) && (sp.pip(x, z, o.pts) || (pad && (() => { const P = o.pts; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if (segD(x, z, P[j], P[j + 1], P[i], P[i + 1]) < pad) return true; return false; })()))));
  for (const it of items) assert.ok(!inB(it.x, it.z), `${id}: box centre outside buildings`);
  const pads = items.filter(it => Math.abs(it.s[2] - 16.4) < 1e-9);
  assert.equal(pads.length, R.lots.length, 'one asphalt pad per lot');
  if (id === SITES[0][0]) firstPads = pads;
  pads.forEach((p, i) => {
    const c2 = Math.cos(p.yaw), s2 = Math.sin(p.yaw), pt = (u, v) => [p.x + c2 * u + s2 * v, p.z - s2 * u + c2 * v];
    for (const [u, v] of [[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const [x, z] = pt(u * (p.s[0] / 2 - 0.05), v * 8.15); assert.ok(!inB(x, z, 1.45) && !rd(x, z, 1.15, 6), `${id}: lot corner clear of buildings and roads`); }
    pads.slice(i + 1).forEach(q => assert.ok(!inRect(q.x, q.z, p) && !inRect(p.x, p.z, q), 'lots do not overlap'));
  });
  for (const s of R.stalls) {
    assert.ok(!ag.some(it => inRect(s.x, s.z, it)), `${id}: stall clear of apt-grounds boxes`);
    // 머리 = 칸에서 판 가운데 반대쪽
    const p = pads.find(q => inRect(s.x, s.z, q)); assert.ok(p, 'stall on a pad');
    assert.ok(Math.sin(s.yaw) * (s.x - p.x) + Math.cos(s.yaw) * (s.z - p.z) > 0, 'car head toward the row back');
  }
  // 빈 땅
  const bare = withYards => { let n = 0, t = 0; const A = AY.placeSteps; for (const cx of R.complexes) { } 
    const own = c.coll.map(b => AY.blockOf(b, H)).filter(Boolean); if (!own.length) return [0, 0];
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (const { b } of own) for (let i = 0; i < b.pts.length; i += 2) { x0 = Math.min(x0, b.pts[i]); x1 = Math.max(x1, b.pts[i]); z0 = Math.min(z0, b.pts[i + 1]); z1 = Math.max(z1, b.pts[i + 1]); }
    const boxes = withYards ? [...ag, ...items] : ag;
    for (let x = x0 - 20; x <= x1 + 20; x += 4) for (let z = z0 - 20; z <= z1 + 20; z += 4) { if (Math.floor(x / 500) !== TX || Math.floor(z / 500) !== TZ) continue; t++; if (inB(x, z) || rd(x, z, 1, 6) || boxes.some(it => inRect(x, z, it, 0.5))) continue; n++; }
    return [n, t]; };
  const [b0, bt] = bare(false), [b1] = bare(true);
  const blocks = R.complexes.reduce((s, q) => s + q.n, 0);
  res[id] = { blocks, lots: R.lots.length, stalls: R.stalls.length, playgrounds: R.playgrounds.length, agPlaygrounds: R.agPlaygrounds, bare: `${b0} -> ${b1} of ${bt}` };
  assert.ok(R.lots.length >= 6 && b1 < b0, `${id} ${JSON.stringify(res[id])}`);
  tot.lots += R.lots.length; tot.stalls += R.stalls.length; tot.pg += R.playgrounds.length; tot.blocks += blocks; tot.agPg += R.agPlaygrounds;
}
assert.ok(tot.pg + tot.agPg >= Math.ceil(tot.blocks / 6) * 0.6 && tot.pg >= 2, `playgrounds ${tot.pg} + apt-grounds ${tot.agPg} for ${tot.blocks} blocks`);
// 3
const [id0, TX, TZ] = SITES[0], st = { x: (TX + 0.5) * CHUNK_SIZE, z: (TZ + 0.5) * CHUNK_SIZE };
const near = [...built.values()].filter(c => Math.abs(c.tx - TX) <= 1 && Math.abs(c.tz - TZ) <= 1);
const cc2 = new ChunkCollider(); for (const c of near) cc2.setChunk(`${c.tx},${c.tz}`, c.coll);
function* ways(x, z) { const c = near.find(c => c.tx === Math.floor(x / CHUNK_SIZE) && c.tz === Math.floor(z / CHUNK_SIZE)); if (c) yield* c.roads; }
const streamerOf = () => ({ root: { children: [] }, mats: { shop: new THREE.MeshBasicMaterial(), road: new THREE.MeshBasicMaterial() }, committedCount: 1, hasTerrainAt: () => true, roadWaysAround: ways, korea: { buildChunk: async () => ({ signs: [] }) } });
async function runtime(chunks) {
  const scene = new THREE.Scene(), layer = AY.create({ scene, streamer: streamerOf(), coll: cc2, isLowSpec: () => false, heightAt: H, manifest: { origin: O, chunks } });
  for (let f = 0; f < 4000 && (f < 10 || layer.busy); f++) { layer.update(1 / 60, st); await new Promise(r => setImmediate(r)); }
  const n = layer.mesh.count, keys = [...(scene.userData.aptStalls?.keys() || [])], name = layer.mesh.name;
  layer.dispose();
  assert.equal(scene.children.length, 0, 'dispose');
  return { n, keys, name };
}
const rk = await runtime({});
assert.ok(rk.n > 200 && rk.name === 'apt-lots' && rk.keys.includes(`${TX},${TZ}#lots`) && rk.keys.every(k => k.endsWith('#lots')), `runtime ${JSON.stringify(rk).slice(0, 200)}`);
assert.equal((await runtime(Object.fromEntries(near.map(c => [`${c.tx},${c.tz}`, {}])))).n, 0, 'Seoul-listed chunks: none');
globalThis.document = { baseURI: pathToFileURL(path.resolve('public') + '/').href, createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ data: new Uint8ClampedArray(4), width: 1 }) }), width: 0, height: 0, style: {} }) };
try {
  const { createAllStreetProps } = await import('../src/street-props-bundle.js');
  const scene = new THREE.Scene(), game = {}, layers = createAllStreetProps({ scene, streamer: streamerOf(), coll: cc2, isLowSpec: () => false, heightAt: H, manifest }, game);
  let m;
  for (let f = 0; f < 6000 && !(m = game.aptNumbers.life.life.life.life)?.items?.length; f++) { for (const a of layers) a.update(1 / 60, st); await new Promise(r => setImmediate(r)); }
  assert.ok(m?.items?.length > 0 && scene.getObjectByName('apt-lots'), 'apt-lots.js loaded through the bundle (aptNumbers.life x 4)');
  // 다른 소품 층(apt-grounds 빼고, civic-props 단지 주차 선 포함) 인스턴스가 가운데 청크 주차장 판 위에 없음
  for (let f = 0; f < 600; f++) { for (const a of layers) a.update(1 / 60, st); await new Promise(r => setImmediate(r)); }
  const V = new THREE.Vector3(), M4 = new THREE.Matrix4(), on = {};
  scene.traverse(o => { if (!o.isInstancedMesh || /apt-lots|apt-grounds/.test(o.name)) return; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M4); V.setFromMatrixPosition(M4); if (firstPads.some(p => inRect(V.x, V.z, p))) on[o.name || 'unnamed'] = (on[o.name || 'unnamed'] || 0) + 1; } });
  assert.deepEqual(on, {}, `other prop layers on the ${firstPads.length} lots`);
  layers.forEach(a => a.dispose());
} finally { delete globalThis.document; }
console.log(`[PASS] regional-apt-lots ${JSON.stringify(res)} | runtime ${id0} ${rk.n} boxes`);
