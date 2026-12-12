// 지방 KTX역 앞마당 자전거 거치대 줄, 의자, 볼라드(public/props/ktx-forecourts.js) 검사
//  1. 워커 빌드(네 역의 역 점,문 둘레 60 m가 든 청크마다 3 × 3): 역마다 볼라드 ≥ 10, 거치대 ≥ 10(한 줄 = 10개), 의자 ≥ 1
//     모든 상자 가운데 건물 밖, 볼라드는 길(등급 ≤ 6) 0.25 m 밖 + 밖으로 1.5 m 안에 길(길 가장자리), 거치대,의자 자리는 건물 0.3 m,길 0.45 m 밖
//     청크마다 계산해도 겹친 상자 없음(같은 자리,크기 둘 없음), 같은 계산 두 번 같음(결정적), 역 400 m 밖 청크(둔산) 0
//  2. 런타임(부산역 둘레 3 × 3): 그림 수 > 0, 메시 이름 ktx-forecourts, 서울 청크 0, dispose. 문 자료는 모듈 옆 ../props-ext/ktx-stations.json을 fetch로
//  3. 번들(civicProps.life × 13)로 실림, 다른 소품 층 인스턴스가 이 모듈 소품 0.5 m 안에 없음(부산역)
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
const KS = JSON.parse(fs.readFileSync('public/props-ext/ktx-stations.json', 'utf8')).s;
const SK = new Map(); for (const [n, x, z, D] of KS) for (const [px, pz] of [[x, z], ...D]) for (const [ex, ez] of [[0, 0], [60, 0], [-60, 0], [0, 60], [0, -60]]) { const k = Math.floor((px + ex) / CHUNK_SIZE) + ',' + Math.floor((pz + ez) / CHUNK_SIZE); if (!SK.has(k)) SK.set(k, [n, ...k.split(',').map(Number)]); }
const SITES = [...SK.values()];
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
const segD0 = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - t * dx, z - az - t * dz); };
const { pathToFileURL: toURL } = await import('node:url');
const KF = (await import('../public/props/ktx-forecourts.js')).make(L), ktx = KF.groupsOf(KS);
const ctxOf = (tx, tz) => {
  const nb = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) nb.push(built.get((tx + a) + ',' + (tz + b)));
  const blds = nb.flatMap(n => n.coll.filter(b => sp.isBldg(b)).flatMap(b => cc.quads(b))), roads = nb.flatMap(n => n.roads);
  return { tx, tz, H: () => 0, rd: sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt: sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]), ktx };
};
const tot = {}, all = [];
for (const [name, tx, tz] of SITES) {
  const ctx = ctxOf(tx, tz), it = KF.place(ctx), R = JSON.parse(JSON.stringify(KF.placeSteps.last));
  assert.deepEqual(KF.place(ctx), it, 'deterministic');
  const { rd, bAt } = ctx;
  const inB = (x, z, pad = 0) => [[0, 0], [pad, 0], [-pad, 0], [0, pad], [0, -pad]].some(([dx, dz]) => bAt(x + dx, z + dz).some(o => sp.isBldg(o) && (sp.pip(x, z, o.pts) || (pad && (() => { const P = o.pts; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if (segD0(x, z, P[j], P[j + 1], P[i], P[i + 1]) < pad) return true; return false; })()))));
  for (const q of it) { assert.ok(Math.floor(q.x / 500) === tx && Math.floor(q.z / 500) === tz, 'items only in their own chunk'); assert.ok(!inB(q.x, q.z), `${name}: box centre outside buildings`); }
  for (const q of it.filter(q => q.s[1] > 1)) {
    // 볼라드: 밖 방향 = 가장 가까운 문 무리
    const g = ktx.filter(g => g.name === name).sort((a, b) => Math.hypot(a.cx - q.x, a.cz - q.z) - Math.hypot(b.cx - q.x, b.cz - q.z))[0];
    assert.ok(!rd(q.x, q.z, 0.25, 6) && rd(q.x + g.ox * 1.5, q.z + g.oz * 1.5, 0.3, 6), `${name}: bollard at the road edge`);
  }
  for (const r of [...R.racks, ...R.benches]) assert.ok(!inB(r.x, r.z, 0.3) && !rd(r.x, r.z, 0.45, 6), `${name}: rack or bench on bare ground`);
  const t = tot[name] ||= { bollards: 0, racks: 0, benches: 0 };
  t.bollards += R.bollards; t.racks += R.racks.length; t.benches += R.benches.length;
  all.push(...it);
}
const seen = new Set();
for (const q of all) { const k = [q.x, q.z, q.y, ...q.s].map(v => v.toFixed(2)).join(); assert.ok(!seen.has(k), 'no duplicate box across chunks'); seen.add(k); }
for (const [name, t] of Object.entries(tot)) assert.ok(t.bollards >= 10 && t.racks >= 10 && t.benches >= 1, `${name} ${JSON.stringify(t)}`);
assert.equal(KF.place({ ...ctxOf(SITES[0][1], SITES[0][2]), tx: 73, tz: 269 }).length, 0, 'far from any station: nothing');
// 2
const [, sx, sz] = KS.find(s => s[0] === '부산역'), TX = Math.floor(sx / CHUNK_SIZE), TZ = Math.floor(sz / CHUNK_SIZE), st = { x: sx, z: sz };
const near = [...built.values()].filter(c => Math.abs(c.tx - TX) <= 1 && Math.abs(c.tz - TZ) <= 1);
const cc2 = new ChunkCollider(); for (const c of near) cc2.setChunk(`${c.tx},${c.tz}`, c.coll);
function* ways(x, z) { const c = near.find(c => c.tx === Math.floor(x / CHUNK_SIZE) && c.tz === Math.floor(z / CHUNK_SIZE)); if (c) yield* c.roads; }
const streamerOf = () => ({ root: { children: [] }, mats: { shop: new THREE.MeshBasicMaterial(), road: new THREE.MeshBasicMaterial() }, committedCount: 1, hasTerrainAt: () => true, roadWaysAround: ways, korea: { buildChunk: async () => ({ signs: [] }) } });
const fetch0 = globalThis.fetch;
globalThis.fetch = async u => { const s = String(u); if (s.startsWith('file:')) { const f = new URL(s).pathname; return fs.existsSync(f) ? new Response(fs.readFileSync(f)) : new Response(null, { status: 404 }); } return new Response(null, { status: 404 }); };
const H = () => 0;
async function runtime(chunks) {
  const scene = new THREE.Scene(), layer = KF.create({ scene, streamer: streamerOf(), coll: cc2, isLowSpec: () => false, heightAt: H, manifest: { origin: O, chunks } });
  for (let f = 0; f < 4000 && (f < 30 || layer.busy); f++) { layer.update(1 / 60, st); await new Promise(r => setImmediate(r)); }
  const n = layer.mesh.count, name = layer.mesh.name;
  layer.dispose();
  assert.equal(scene.children.length, 0, 'dispose');
  return { n, name };
}
const rk = await runtime({});
assert.ok(rk.n > 50 && rk.name === 'ktx-forecourts', `runtime ${JSON.stringify(rk)}`);
assert.equal((await runtime(Object.fromEntries(near.map(c => [`${c.tx},${c.tz}`, {}])))).n, 0, 'Seoul-listed chunks: none');
// 3
globalThis.document = { baseURI: toURL(path.resolve('public') + '/').href, createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ data: new Uint8ClampedArray(4), width: 1 }) }), width: 0, height: 0, style: {} }) };
try {
  const { createAllStreetProps } = await import('../src/street-props-bundle.js');
  const scene = new THREE.Scene(), game = {}, layers = createAllStreetProps({ scene, streamer: streamerOf(), coll: cc2, isLowSpec: () => false, heightAt: H, manifest }, game);
  const lifeN = (o, n) => { for (let i = 0; i < n && o; i++) o = o.life; return o; };
  let m;
  for (let f = 0; f < 6000 && !(m = lifeN(game.civicProps, 13))?.items?.length; f++) { for (const a of layers) a.update(1 / 60, st); await new Promise(r => setImmediate(r)); }
  assert.ok(m?.items?.length > 0 && scene.getObjectByName('ktx-forecourts'), 'ktx-forecourts.js loaded through the bundle (civicProps.life x 13)');
  for (let f = 0; f < 600; f++) { for (const a of layers) a.update(1 / 60, st); await new Promise(r => setImmediate(r)); }
  const mine = m.items, V = new THREE.Vector3(), M4 = new THREE.Matrix4(), on = {};
  scene.traverse(o => { if (!o.isInstancedMesh || o.name === 'ktx-forecourts') return; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M4); V.setFromMatrixPosition(M4); if (mine.some(q => Math.hypot(q.x - V.x, q.z - V.z) < 0.5)) on[o.name || 'unnamed'] = (on[o.name || 'unnamed'] || 0) + 1; } });
  assert.deepEqual(on, {}, `other prop layers within 0.5 m of the ${mine.length} forecourt boxes`);
  layers.forEach(a => a.dispose());
} finally { delete globalThis.document; globalThis.fetch = fetch0; }
console.log(`[PASS] regional-ktx-forecourts ${JSON.stringify(tot)} | runtime Busan ${rk.n} boxes`);
