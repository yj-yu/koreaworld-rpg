// 지방 전통 한옥 마을 골목(public/props/hanok-lanes.js) 검사 (node tests/regional-hanok-lanes.mjs)
//  1. 구역 3곳(경주 교촌, 경주 황남, 안동 하회)이 korea-atlas cfg.hanok 원 안, 서울 청크 밖
//  2. 구역 청크 워커 빌드(3 × 3) + placeSteps: 결정적, 유한, 구역마다 골목,자갈,돌담,대문 있음, 자갈 판 윗면이 골목 지반 + 도로 높이 위,
//     돌담 조각,대문 기둥이 건물 밖이고 길(등급 ≤ 6) 0.05 m 밖, 대문끼리 10 m 이상(같은 청크), 큰길(등급 ≤ 3) 차도 위 자갈 없음
//  3. 런타임: 상자 수 = 배치 수, 메시 hanok-lanes, 서울 청크 = 0, dispose, 번들 URL 적재 civicProps.life × 11(작은 공원 .life × 10 그대로)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ROOF_PALETTE, CHUNK_SIZE } from '../src/chunk-format.js';
import { ChunkCollider } from '../src/streamer.js';
import { pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { QUARTERS } from '../public/props/hanok-lanes.js';

const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const O = manifest.origin;
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
// 1
const atlas = JSON.parse(fs.readFileSync('public/data/korea-atlas.json', 'utf8'));
for (const [id, la, lo, r] of QUARTERS) {
  const [x, z] = toXZ(la, lo);
  assert.ok(atlas.cfg.hanok.some(([a, b, R]) => { const [hx, hz] = toXZ(a, b); return Math.hypot(x - hx, z - hz) + r <= R + 1; }), `${id} inside a cfg.hanok circle`);
  assert.ok(!manifest.chunks[`${Math.floor(x / 500)},${Math.floor(z / 500)}`], `${id} not Seoul`);
}
// 2. 구역 원이 닿는 청크 + 이웃
const siteKeys = new Set();
for (const [, la, lo, r] of QUARTERS) { const [x, z] = toXZ(la, lo); for (let tx = Math.floor((x - r) / 500); tx <= Math.floor((x + r) / 500); tx++) for (let tz = Math.floor((z - r) / 500); tz <= Math.floor((z + r) / 500); tz++) siteKeys.add(`${tx},${tz}`); }
const keys = [...new Set([...siteKeys].flatMap(k => { const [tx, tz] = k.split(',').map(Number), o = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) o.push(`${tx + a},${tz + b}`); return o; }))].sort();
const origFetch = globalThis.fetch;
globalThis.fetch = async url => {
  const s = String(url);
  if (s.endsWith('korea-overview.bin')) { const b = fs.readFileSync('public/data/korea-overview.bin'); return { ok: true, arrayBuffer: async () => ab(b) }; }
  if (s.endsWith('korea-atlas.json')) return { ok: true, json: async () => JSON.parse(fs.readFileSync('public/data/korea-atlas.json', 'utf8')) };
  const i = s.indexOf('korea/');
  if (i >= 0) { const fp = path.join('public', s.slice(i)); if (!fs.existsSync(fp)) return { ok: false, status: 404 }; const b = fs.readFileSync(fp); return { ok: true, status: 200, arrayBuffer: async () => ab(b) }; }
  return new Response(null, { status: 404 });
};
const raws = [];
try {
  const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
  await kr.readyP;
  for (const k of keys) { const [tx, tz] = k.split(',').map(Number); raws.push({ tx, tz, buf: (await kr.buildChunk(tx, tz)).raw }); }
} finally { globalThis.fetch = origFetch; }
let last, rr;
const ready = new Promise(r => { rr = r; });
globalThis.self = { location: { href: 'https://example.test/src/chunk-worker.js' }, postMessage(v) { last = v; if (v.type === 'ready') rr(); } };
globalThis.postMessage = (...a) => globalThis.self.postMessage(...a);
globalThis.fetch = async () => ({ json: async () => ({ circles: [] }) });
const built = [];
try {
  await import('../src/chunk-worker.js');
  self.onmessage({ data: { type: 'init', grid: { x0: -25000, z0: -25000, nx: 2, nz: 2, cell: 50000 }, tables: WORKER_TABLES, roofPalette: ROOF_PALETTE } });
  await ready;
  for (const r of raws) { last = null; self.onmessage({ data: { type: 'build', lod: 'near', buffer: r.buf.slice(0) } }); assert.equal(last?.type, 'built'); built.push({ ...r, coll: last.coll, roadSegs: last.roadSegs }); }
} finally { delete globalThis.self; globalThis.fetch = origFetch; }
const sp = await import('../src/street-props.js');
const L = { THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, hash: sp.hash, run: sp.run, ring: sp.ring, edge: sp.edge, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg };
const byKey = new Map(built.map(c => [`${c.tx},${c.tz}`, c]));
const HL = (await import('../public/props/hanok-lanes.js')).make(L);
const Q = HL.quartersOf(O);
const RY = [0.115, 0.110, 0.105, 0.100, 0.095, 0.090, 0.075, 0.065, 0.060];
const N = {};
for (const c of built) {
  if (!siteKeys.has(`${c.tx},${c.tz}`)) continue;
  const nb = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const q = byKey.get(`${c.tx + a},${c.tz + b}`); if (q) nb.push(q); }
  const blds = nb.flatMap(q => q.coll.filter(b => sp.isBldg(b) && b.pts)), roads = nb.flatMap(q => q.roadSegs || []);
  const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
  const inB = (x, z) => bAt(x, z).some(o => sp.isBldg(o) && sp.pip(x, z, o.pts));
  const ox = c.tx * 500, oz = c.tz * 500, H = (x, z) => 0.003 * (x - ox) - 0.002 * (z - oz);
  const ctx = { tx: c.tx, tz: c.tz, bAt, rd, H, roads, coll: c.coll, Q };
  const out = HL.place(ctx), st = HL.placeSteps.last;
  assert.deepEqual(HL.place(ctx), out, 'deterministic');
  for (const id of st.quarters) { const n = N[id] ||= { lanes: 0, gravel: 0, walls: 0, gates: 0 }; for (const k of Object.keys(n)) n[k] += st[k]; }
  for (let i = 0; i < st.gateAt.length; i++) for (let j = i + 1; j < st.gateAt.length; j++) assert.ok(Math.hypot(st.gateAt[i][0] - st.gateAt[j][0], st.gateAt[i][1] - st.gateAt[j][1]) >= 10 - 1e-6, 'gates 10 m apart in a chunk');
  for (const it of out) {
    assert.ok([it.x, it.y, it.z, it.yaw, it.p || 0, ...it.s, ...it.col].every(Number.isFinite) && it.s.every(v => v > 0), 'finite');
    // 자갈 판(두께 0.3)
    if (it.s[1] === 0.3) {
      assert.ok(!rd(it.x, it.z, 0, 3), 'no gravel on an arterial');
      assert.ok(it.y + 0.15 >= H(it.x, it.z) + RY[6] - 0.05, 'gravel top above the lane surface');
    }
    // 돌담(두께 0.45),대문 기둥(0.28)
    if (it.s[0] === 0.45 || (it.s[0] === 0.28 && it.s[2] === 0.28)) assert.ok(!inB(it.x, it.z) && !rd(it.x, it.z, 0.05, 6), 'wall, gate post clear of buildings and roads');
  }
}
for (const [id] of QUARTERS) assert.ok(N[id]?.lanes >= 10 && N[id].gravel >= 20 && N[id].walls >= 20 && N[id].gates >= 3, `${id} ${JSON.stringify(N[id])}`);
// 3
const cc = new ChunkCollider();
for (const c of built) cc.setChunk(`${c.tx},${c.tz}`, c.coll);
function* ways(x, z) { const c = byKey.get(`${Math.floor(x / CHUNK_SIZE)},${Math.floor(z / CHUNK_SIZE)}`); if (c) yield* c.roadSegs; }
const streamerOf = () => ({ root: { children: [] }, mats: { shop: new THREE.MeshBasicMaterial(), road: new THREE.MeshBasicMaterial() }, committedCount: 1, hasTerrainAt: () => true, roadWaysAround: ways, korea: { buildChunk: async () => ({ signs: [] }) } });
const [gx, gz] = toXZ(QUARTERS[0][1], QUARTERS[0][2]), p0 = { x: gx, y: 0, z: gz };
async function runtime(chunks) {
  const scene = new THREE.Scene();
  const layer = HL.create({ scene, streamer: streamerOf(), coll: cc, isLowSpec: () => false, heightAt: () => 0, manifest: { origin: O, chunks } });
  for (let f = 0; f < 3000 && (f < 10 || layer.busy); f++) { layer.update(1 / 60, p0); await new Promise(r => setImmediate(r)); }
  const res = { count: layer.mesh?.count || 0, items: layer.items.length, name: layer.mesh?.name };
  const away = { x: 138959, z: -7885 };
  const before = layer.mesh;
  let disposed = 0;
  for (const mesh of [before, layer.heads]) mesh.addEventListener('dispose', () => disposed++);
  layer.update(1 / 60, away);
  assert.equal(disposed, 2);
  assert.ok(!layer.mesh && !layer.heads && !layer.items.length && !layer.oldTown);
  for (let f = 0; f < 3000 && (f < 10 || layer.busy); f++) { layer.update(1 / 60, p0); await new Promise(r => setImmediate(r)); }
  assert.notEqual(layer.mesh, before);
  assert.equal(layer.mesh.count, res.count, 'same lane coverage on re-entry');
  layer.dispose();
  assert.equal(scene.children.length, 0, 'dispose');
  return res;
}
// Leaving while landmark metadata loads must not start any outline requests
// once the old quarter is gone, even if we later return to the same place.
{
  const scene = new THREE.Scene();
  let finish, reads = 0;
  const landmarks = () => new Promise(resolve => { finish = resolve; });
  const layer = (await import('../public/props/hanok-lanes.js')).make({ ...L, landmarks }).create({
    scene, streamer: streamerOf(), coll: cc, isLowSpec: () => false, heightAt: () => 0, manifest: { origin: O, chunks: {} },
  });
  for (let f = 0; f < 300 && !finish; f++) { layer.update(1 / 60, p0); await new Promise(r => setImmediate(r)); }
  assert.ok(finish, 'requested metadata near Gyochon');
  layer.update(1 / 60, { x: 138959, z: -7885 });
  finish({ SEOUL_TOP15_META: [{ id: 'palace-kr-hanok-gyochon-1', collF: true }], readLandmarkColl() { reads++; return []; } });
  await new Promise(r => setImmediate(r));
  assert.equal(reads, 0);
  assert.ok(!layer.mesh && !layer.hero);
  layer.dispose();
  assert.equal(scene.children.length, 0);
}
const rk = await runtime({});
assert.ok(rk.count > 100 && rk.count === rk.items && rk.name === 'hanok-lanes', `runtime ${JSON.stringify(rk)}`);
const rs = await runtime(Object.fromEntries([...byKey.keys()].map(k => [k, {}])));
assert.ok(rs.count === 0, 'Seoul-listed chunks: none');
{
  globalThis.document = { baseURI: pathToFileURL(path.resolve('public') + '/').href, createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ data: new Uint8ClampedArray(4), width: 1 }) }), width: 0, height: 0, style: {} }) };
  const { createAllStreetProps } = await import('../src/street-props-bundle.js');
  const game = {}, scene = new THREE.Scene(), all = createAllStreetProps({ scene, streamer: streamerOf(), coll: cc, isLowSpec: () => false, heightAt: () => 0, manifest }, game);
  let m;
  for (let f = 0; f < 6000 && !(m = game.civicProps.life.life.life.life.life.life.life.life.life.life.life)?.items?.length; f++) { for (const a of all) a.update(1 / 60, p0); await new Promise(r => setImmediate(r)); }
  assert.ok(m?.items?.length > 0, 'hanok-lanes.js loaded through the bundle (civicProps.life x11)');
  assert.ok(scene.getObjectByName('hanok-lanes'), 'mesh name');
  assert.ok(game.civicProps.life.life.life.life.life.life.life.life.life.life.items !== undefined, 'small parks still at civicProps.life x10');
  all.forEach(a => a.dispose());
  delete globalThis.document;
}
console.log(`[PASS] regional-hanok-lanes ${JSON.stringify(N)} | runtime ${JSON.stringify(rk)}`);
