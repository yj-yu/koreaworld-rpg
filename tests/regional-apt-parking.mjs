// 지방 아파트 단지 주차 칸에 세운 차(V28, public/props/apt-grounds.js scene.userData.aptStalls, src/traffic/index.js refreshParked). 김해 도심 지방 청크(워커 빌드).
//   1) apt-grounds 런타임이 칸 자리(가운데, 판 윗면 높이, 차 방향)를 scene.userData.aptStalls에 남김: 칸 수 = 그린 칸, 차 머리는 그 칸의 동 쪽, 높이 = 그 줄 판 윗면.
//   2) 교통: 같은 칸으로 세운 차를 채움(기존 세운 차 칸 PK_N, 차종 0..5). 놓인 차는 칸 가운데,방향,높이 그대로, 서로 안 겹침(2.4 m+).
//      플레이어 40 m 안 칸 채움 비율: 밤(85 % 목표) > 낮(35 % 목표) x 1.8. 서울(지방 도로망 없음)은 칸 차 0.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import * as THREE from 'three';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ChunkCollider } from '../src/streamer.js';
import { ROOF_PALETTE, CHUNK_SIZE } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { decodeChunk } from '../src/chunk-format.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { createTrafficManager } from '../src/traffic/index.js';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';

const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const O = manifest.origin, toXZ = (lat, lon) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz];
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const origFetch = globalThis.fetch;
const raws = [];
globalThis.fetch = async url => {
  const s = String(url);
  if (s.endsWith('korea-overview.bin')) { const b = fs.readFileSync('public/data/korea-overview.bin'); return { ok: true, arrayBuffer: async () => ab(b) }; }
  if (s.endsWith('korea-atlas.json')) return { ok: true, json: async () => JSON.parse(fs.readFileSync('public/data/korea-atlas.json', 'utf8')) };
  const i = s.indexOf('korea/');
  if (i >= 0) { const fp = path.join('public', s.slice(i)); if (!fs.existsSync(fp)) return { ok: false, status: 404 }; const b = fs.readFileSync(fp); return { ok: true, status: 200, arrayBuffer: async () => ab(b) }; }
  return new Response(null, { status: 404 });
};
const [wx, wz] = toXZ(35.239, 128.868), TX = Math.floor(wx / CHUNK_SIZE), TZ = Math.floor(wz / CHUNK_SIZE);
try {
  const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
  await kr.readyP;
  for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
    assert.ok(!manifest.chunks[`${TX + dx},${TZ + dz}`]);
    raws.push({ tx: TX + dx, tz: TZ + dz, buf: (await kr.buildChunk(TX + dx, TZ + dz)).raw });
  }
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
  for (const r of raws) {
    last = null;
    self.onmessage({ data: { type: 'build', lod: 'near', buffer: r.buf.slice(0) } });
    assert.equal(last?.type, 'built');
    built.push({ ...r, coll: last.coll, roads: last.roadSegs });
  }
} finally {
  delete globalThis.self;
  globalThis.fetch = origFetch;
}
const sp = await import('../src/street-props.js');
const { make } = await import('../public/props/apt-grounds.js');
const AG = make({ THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, run: sp.run, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg, ring: sp.ring });
const near = (a, b, e = 1e-6) => Math.abs(a - b) < e;
const cc = new ChunkCollider();
for (const c of built) cc.setChunk(`${c.tx},${c.tz}`, c.coll);
const get = (tx, tz) => built.find(c => c.tx === tx && c.tz === tz);
const H = (x, z) => 0.003 * (x - wx) - 0.002 * (z - wz);
const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - t * dx, z - az - t * dz); };
const roadD = (roads, x, z, lo, hi) => { let d = Infinity, w = 0; for (const r of roads) if (r.c >= lo && r.c <= hi) for (let i = 1; i < r.pts.length; i++) { const v = segD(x, z, ...r.pts[i - 1], ...r.pts[i]); if (v < d) { d = v; w = r.w; } } return [d, w]; };
function* ways(x, z) { const c = get(Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE)); if (c) yield* c.roads; }
const streamerOf = () => ({ root: { children: [] }, mats: { shop: new THREE.MeshBasicMaterial(), road: new THREE.MeshBasicMaterial() }, committedCount: 1, hasTerrainAt: () => true, roadWaysAround: ways, korea: { buildChunk: async () => ({ signs: [] }) } });

const ROOT = process.cwd();
// 1) apt-grounds 런타임
const scene = new THREE.Scene(), layer = AG.create({ scene, streamer: streamerOf(), coll: cc, isLowSpec: () => false, heightAt: H, manifest: { chunks: {} } });
const pp = { x: wx, y: 0, z: wz };
for (let f = 0; f < 3000 && (f < 10 || layer.busy); f++) { layer.update(1 / 60, pp); await new Promise(r => setImmediate(r)); }
const A = scene.userData.aptStalls, all = [...(A?.values() || [])].flat();
assert.ok(A && all.length >= 300, `stalls handed over (${all.length})`);
// 차 머리 = 동 쪽(칸의 동 법선 방향 성분 부호 = -side), 높이 유한: 가운데 3x3 청크를 다시 놓아 칸의 동(b)으로 확인(결정적)
let headBad = 0, nS = 0;
for (const c of built.filter(c => Math.abs(c.tx - TX) <= 1 && Math.abs(c.tz - TZ) <= 1)) {
  const nb = []; for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) nb.push(get(c.tx + dx, c.tz + dz));
  const blds = nb.flatMap(n => n.coll.filter(b => sp.isBldg(b)).flatMap(b => cc.quads(b))), roads = nb.flatMap(n => n.roads);
  const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
  AG.place({ coll: c.coll, H, roads, rd, bAt });
  for (const s of AG.placeSteps.last.stalls) {
    nS++; const f = AG.isApt(s.b, H), dn = Math.cos(s.yaw) * f.ux - Math.sin(s.yaw) * f.uz;
    if (Math.sign(dn) !== -s.side || !Number.isFinite(s.y)) headBad++;
  }
}
assert.ok(nS > 100 && headBad === 0, `cars head-in toward their block (${headBad} of ${nS} wrong)`);
console.log(`[info] apt-grounds handed over ${all.length} stalls in ${A.size} chunks`);
layer.dispose();

// 2) 교통
const pub = p => path.join(ROOT, 'public', String(p).replace(/^\.?\//, ''));
globalThis.fetch = async url => { const fp = pub(url); if (!String(url).includes('://') && fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => ab(b) }; } return { ok: false, status: 404 }; };
const TM = JSON.parse(fs.readFileSync('public/data/traffic-meta.json', 'utf8')), ws = JSON.parse(fs.readFileSync('public/data/world-static.json', 'utf8'));
setTrafficMeta(TM); await loadTrafficPack('models/traffic-pack.fmb');
const roads = new Map(raws.map(r => [r.tx + ',' + r.tz, decodeChunk(r.buf).roads.map(q => { const pts = []; for (let i = 0; i < q.pts.length; i += 2) pts.push([q.pts[i], q.pts[i + 1]]); return { c: q.c, w: q.w, f: q.flags, o: q.flags >> 1 & 1, bridge: !!(q.flags & 1), pts }; })]));
let cc2 = 1;
const strm = { get committedCount() { return cc2; }, *roadWaysAround(x, z, r) { for (const [k, v] of roads) { const [a, b] = k.split(',').map(Number); if (Math.abs((a + .5) * CHUNK_SIZE - x) < r + CHUNK_SIZE && Math.abs((b + .5) * CHUNK_SIZE - z) < r + CHUNK_SIZE) yield* v; } }, roadSegsAround: () => [] };
const coll = { hasRoad: () => false, roadAt: () => -1e9, sidewalkAt: () => -Infinity, kindAt: () => 1, push: () => null };
// 플레이어: 칸이 가장 많은 자리(60 m 안 칸 수 최대인 칸)
let P = all[0], bestN = 0; for (const s of all) { let n = 0; for (const q of all) n += (q.x - s.x) ** 2 + (q.z - s.z) ** 2 < 3600; if (n > bestN) { bestN = n; P = s; } }
const run = async tod => {
  globalThis.__game = { env: { tod } };
  const sc = new THREE.Scene(); sc.userData.aptStalls = A; sc.userData.aptStallsV = 1;
  const st = { pos: new THREE.Vector3(P.x, 0, P.z), mode: 'walk', yaw: 0, vy: 0, onGround: true };
  const T = createTrafficManager({ scene: sc, manifest, heightAt: H, coverAt: () => 0, coll, st, streamer: strm, busLines: ws.busLines });
  await T.readySignals; T.onTeleport(st.pos);
  for (let f = 0; f < 120; f++) { T.update(1 / 10, st.pos, null, null); if (f % 10 === 0) await new Promise(r => setTimeout(r, 5)); }
  // 놓인 세운 차(교통 메시 세운 칸)
  const cars = [], m = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), e = new THREE.Euler();
  for (const im of sc.getObjectsByProperty('isInstancedMesh', true)) if (im.name.startsWith('traffic-') && !im.name.endsWith('-lo') && !im.name.endsWith('-hi') && im.pk0 !== undefined) {
    for (let i = im.pk0; i < im.instanceMatrix.count; i++) { im.getMatrixAt(i, m); m.decompose(p, q, s); if (p.y > -9000 && s.x > 0.5) { e.setFromQuaternion(q, 'YXZ'); cars.push({ x: p.x, y: p.y, z: p.z, yaw: e.y, k: im.name }); } }
  }
  const stat = T.stats().aptParking;
  // 40 m 안: 세운 차 칸(차종마다 22, 6종 132대)이 모든 칸을 덮는 거리(60 m 안 큰 단지는 160칸+라 밤에 칸 수가 모자람)
  const near = all.filter(q => (q.x - P.x) ** 2 + (q.z - P.z) ** 2 < 1600);
  const onStall = cars.filter(c => all.some(q => Math.hypot(q.x - c.x, q.z - c.z) < 0.05));
  let bad = 0; for (const c of onStall) { const q = all.find(q => Math.hypot(q.x - c.x, q.z - c.z) < 0.05); const dy = Math.abs(c.y - q.y), da = Math.abs(Math.atan2(Math.sin(c.yaw - q.yaw), Math.cos(c.yaw - q.yaw))); if (dy > 1e-3 || da > 1e-3) bad++; }
  let overlap = 0; for (let i = 0; i < cars.length; i++) for (let j = i + 1; j < cars.length; j++) if (Math.hypot(cars[i].x - cars[j].x, cars[i].z - cars[j].z) < 2.4) overlap++;
  const fill = near.filter(q => onStall.some(c => Math.hypot(q.x - c.x, q.z - c.z) < 0.05)).length / Math.max(1, near.length);
  // A parked car the player steals (public/carjack.js takeParked writes its spot to traffic.parked.gone, keys at 0.25 m): once the slots
  // are chosen again (walk 45 m away and back) nothing stands on that spot
  const tk = T.parked.find(c => c.im), tx = tk?.motion[4], tz = tk?.motion[6];
  const taken = !!tk; if (tk) T.parked.gone = new Set([Math.round(tx * 4) + ',' + Math.round(tz * 4)]);
  for (const dx of [45, -45]) { st.pos.x += dx; for (let f = 0; f < 3; f++) T.update(1 / 10, st.pos, null, null); }
  const refilled = T.parked.length, back = T.parked.filter(c => Math.hypot(c.motion[4] - tx, c.motion[6] - tz) < 0.05).length;
  T.dispose();
  return { taken, refilled, back, stat, cars: cars.length, onStall: onStall.length, bad, overlap, fill, near: near.length, kinds: [...new Set(onStall.map(c => c.k))].length };
};
const D = await run('noon'), N = await run('night');
for (const [nm, R] of [['day', D], ['night', N]]) console.log(`[info] ${nm}: ${R.stat.candidates} filled stalls within 170 m (candidates), ${R.onStall} cars on stalls of ${R.cars} parked; ${R.near} stalls within 40 m, ${(R.fill * 100).toFixed(0)} % filled; ${R.kinds} kinds; ${R.bad} off-stall pose, ${R.overlap} overlaps`);
assert.ok(D.onStall > 0 && N.onStall > D.onStall, 'cars on apartment stalls, more at night');
assert.ok(N.fill > D.fill * 1.8 && N.fill > 0.6, `fuller at night (${(D.fill * 100).toFixed(0)} % day, ${(N.fill * 100).toFixed(0)} % night within 40 m)`);
assert.ok(N.stat.candidates > D.stat.candidates * 2, 'night candidates');
assert.equal(D.bad + N.bad, 0, 'cars at the stall centre, heading and asphalt height');
assert.equal(D.overlap + N.overlap, 0, 'no overlapping parked cars');
for (const R of [D, N]) { assert.ok(R.taken, 'a parked car to steal'); assert.ok(R.refilled > 0 && R.back === 0, `stolen spot refilled (${R.back}) after the slots were chosen again`); }
assert.ok(N.kinds >= 3, 'mixed kinds');
console.log(`[PASS] apartment parking: ${all.length} Gimhae stalls handed to traffic; ${(D.fill * 100).toFixed(0)} % of stalls near the player filled by day, ${(N.fill * 100).toFixed(0)} % at night, cars at stall pose and height, no overlaps`);
process.exit(0);
