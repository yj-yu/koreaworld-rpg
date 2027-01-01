// 지방 항만 안벽 크레인,컨테이너 단,야드 크레인(public/props/ports.js + ports.json) 검사 (node tests/regional-ports.mjs)
//  1. bake --check(결정적), 추정 표시와 출처. 부산 신항, 광양, 인천 신항 근처(3 km 안)에 안벽이 있음, 남한 밖,서울 청크 0
//  2. 부산 신항,광양,인천 신항 안벽 가운데 3×3 워커 짓기 + 오프라인 지형(korea-stream buildTerrain, 런타임 coverAt와 같은 가장 가까운 칸):
//     가운데 청크: 크레인 다리 4개 = 땅(물 칸 아님), 건물 밖, 붐 끝 = 물 칸. 컨테이너 단 모서리,가운데 = 땅, 건물 밖, 차도 1m 밖.
//     컨테이너끼리 안 겹침(같은 단 위아래만 닿음, 방향 다른 두 안벽 것도), 안벽 띠가 겹치면 번호 작은 안벽만 닻을 둠, 크레인 다리,RTG 다리가 컨테이너 안에 없음. 결정적
//  3. 런타임: 지방 = 그림(수 = 배치), 서울 청크 = 0, dispose, 번들 URL 적재(자료는 모듈 URL 기준) civicProps.life.life.life.life.life.life, 메시 이름 ports,
//     산업은 그대로 civicProps.life.life.life.life.life 항목
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL, fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ChunkCollider } from '../src/streamer.js';
import { ROOF_PALETTE, CHUNK_SIZE } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { decodeTerrainTile, TERRAIN_TILE_SIZE } from '../src/chunk-decode.js';

// 1
const bk = spawnSync(process.execPath, ['scripts/bake-regional-ports.mjs', '--check'], { encoding: 'utf8' });
assert.equal(bk.status, 0, 'ports.json is what the bake makes: ' + bk.stderr.slice(-200));
const ports = JSON.parse(fs.readFileSync('public/props/ports.json', 'utf8'));
assert.ok(ports.estimated === true && /WorldCover/.test(ports.source), 'flagged estimated with its source');
const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const O = manifest.origin, toXZ = (lat, lon) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz], toLL = (x, z) => [O.lat - z / O.kz, x / O.kx + O.lon];
const mid = q => [(q.p[0] + q.p[2]) / 2, (q.p[1] + q.p[3]) / 2];
const near = (lat, lon, r) => { const [x, z] = toXZ(lat, lon); return ports.quays.filter(q => Math.hypot(mid(q)[0] - x, mid(q)[1] - z) < r); };
const PORTS = [['busan', 35.075, 128.79], ['gwangyang', 34.905, 127.74], ['incheon', 37.345, 126.625]];
for (const [id, la, lo] of PORTS) assert.ok(near(la, lo, 3000).length >= 1, `${id}: quay found`);
for (const q of ports.quays) {
  const [la, lo] = toLL(...mid(q));
  assert.ok(!(lo > 129.6 && la < 34.9), 'no quay in Kyushu');
  assert.ok(!manifest.chunks[`${Math.floor(mid(q)[0] / CHUNK_SIZE)},${Math.floor(mid(q)[1] / CHUNK_SIZE)}`], 'no quay in Seoul chunks');
  assert.ok(Math.hypot(q.p[2] - q.p[0], q.p[3] - q.p[1]) >= 350 && q.yard >= 120 && q.yard <= 400 && Math.abs(Math.hypot(...q.n) - 1) < 1e-3);
}
// 2
const sp = await import('../src/street-props.js');
const PR = (await import('../public/props/ports.js')).make({ THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, run: sp.run, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg });
const quays = PR.quaysOf(ports), samples = PR.samplesOf(quays);
// 겹치는 안벽 띠: 닻은 번호 작은 안벽 것만
for (const L of samples.values()) for (const a of L) for (const p of quays) if (p.id < a.q.id) { const dx = a.x - p.ox, dz = a.z - p.oz, u = dx * p.ux + dz * p.uz, d = dx * p.nx + dz * p.nz; assert.ok(!(u > -20 && u < p.len + 20 && d > -p.yard - 15 && d < 60), 'band overlap belongs to the lower quay id'); }
// 안벽 가운데 청크(가장 긴 안벽)
const sites = PORTS.map(([id, la, lo]) => {
  const q = near(la, lo, 3000).sort((a, b) => Math.hypot(b.p[2] - b.p[0], b.p[3] - b.p[1]) - Math.hypot(a.p[2] - a.p[0], a.p[3] - a.p[1]))[0], [mx, mz] = mid(q);
  // 안벽에서 육지 쪽 80m(야드)
  const x = mx - q.n[0] * 80, z = mz - q.n[1] * 80;
  return { id, q, x, z, TX: Math.floor(x / CHUNK_SIZE), TZ: Math.floor(z / CHUNK_SIZE), raws: [] };
});
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const origFetch = globalThis.fetch;
const tiles = new Map();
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
  for (const st of sites) {
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { assert.ok(!manifest.chunks[`${st.TX + dx},${st.TZ + dz}`]); st.raws.push({ tx: st.TX + dx, tz: st.TZ + dz, buf: (await kr.buildChunk(st.TX + dx, st.TZ + dz)).raw }); }
    const T0 = Math.floor((st.TX - 1) * CHUNK_SIZE / TERRAIN_TILE_SIZE), T1 = Math.floor((st.TX + 2) * CHUNK_SIZE / TERRAIN_TILE_SIZE), U0 = Math.floor((st.TZ - 1) * CHUNK_SIZE / TERRAIN_TILE_SIZE), U1 = Math.floor((st.TZ + 2) * CHUNK_SIZE / TERRAIN_TILE_SIZE);
    for (let a = T0; a <= T1; a++) for (let b = U0; b <= U1; b++) if (!tiles.has(a + ',' + b)) tiles.set(a + ',' + b, decodeTerrainTile(await kr.buildTerrain(a, b)));
  }
} finally { globalThis.fetch = origFetch; }
// 런타임 coverAt처럼 가장 가까운 칸
const tileOf = (x, z) => tiles.get(Math.floor(x / TERRAIN_TILE_SIZE) + ',' + Math.floor(z / TERRAIN_TILE_SIZE));
const ter = (x, z) => !!tileOf(x, z);
const coverAt = (x, z) => { const t = tileOf(x, z); if (!t) return 0; const i = Math.round((x - t.x0) / t.cell), j = Math.round((z - t.z0) / t.cell); return t.cover[j * t.n + i]; };
let last, rr;
const ready = new Promise(r => { rr = r; });
globalThis.self = { location: { href: 'https://example.test/src/chunk-worker.js' }, postMessage(v) { last = v; if (v.type === 'ready') rr(); } };
globalThis.postMessage = (...a) => globalThis.self.postMessage(...a);
globalThis.fetch = async () => ({ json: async () => ({ circles: [] }) });
try {
  await import('../src/chunk-worker.js');
  self.onmessage({ data: { type: 'init', grid: { x0: -25000, z0: -25000, nx: 2, nz: 2, cell: 50000 }, tables: WORKER_TABLES, roofPalette: ROOF_PALETTE } });
  await ready;
  for (const st of sites) st.built = st.raws.map(r => { last = null; self.onmessage({ data: { type: 'build', lod: 'near', buffer: r.buf.slice(0) } }); assert.equal(last?.type, 'built'); return { tx: r.tx, tz: r.tz, coll: last.coll, roads: last.roadSegs }; });
} finally { delete globalThis.self; globalThis.fetch = origFetch; }
const H = () => 0, tot = { cranes: 0, stacks: 0, boxes: 0, rtgs: 0 };
for (const st of sites) {
  const blds = st.built.flatMap(c => c.coll.filter(b => sp.isBldg(b) && b.pts)), roads = st.built.flatMap(c => c.roads);
  const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
  const bld = (x, z) => bAt(x, z).some(o => sp.isBldg(o) && sp.pip(x, z, o.pts));
  const ctx = { tx: st.TX, tz: st.TZ, bAt, rd, H, ter, cover: coverAt, samples }, items = PR.place(ctx), stt = { ...PR.placeSteps.last };
  assert.deepEqual(PR.place(ctx), items, 'deterministic');
  for (const k in tot) tot[k] += stt[k];
  st.stt = stt;
  // 컨테이너 = 12.2 × 2.55 × 2.44 상자
  const boxes = items.filter(i => Math.abs(i.s[0] - 12.2) < 1e-9 && Math.abs(i.s[2] - 2.44) < 1e-9);
  assert.equal(boxes.length, stt.boxes);
  const corners = it => { const c = Math.cos(it.yaw), s = Math.sin(it.yaw); return [[0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => { const lx = a * it.s[0] / 2, lz = b * it.s[2] / 2; return [it.x + lx * c + lz * s, it.z - lx * s + lz * c]; }); };
  for (const it of boxes) for (const [x, z] of corners(it)) { assert.notEqual(coverAt(x, z), 3, 'container on land'); assert.ok(!bld(x, z), 'container outside buildings'); assert.ok(!rd(x, z, 1, 6), 'container off the carriageway'); }
  // 겹침: 같은 높이 상자끼리 가운데 거리(u, d 틀)
  const byY = new Map();
  for (const it of boxes) { const k = it.y.toFixed(2); if (!byY.has(k)) byY.set(k, []); byY.get(k).push(it); }
  for (const L of byY.values()) for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
    const a = L[i], b = L[j], dx = b.x - a.x, dz = b.z - a.z, c = Math.cos(a.yaw), s = Math.sin(a.yaw), u = Math.abs(dx * c - dz * s), d = Math.abs(dx * s + dz * c);
    if (Math.abs(a.yaw - b.yaw) < 1e-6) assert.ok(u >= 12.2 - 1e-6 || d >= 2.44 - 1e-6, 'containers do not overlap');
    // 다른 안벽(방향 다름): 한 상자의 모서리가 다른 상자 안에 없음
    else if (Math.hypot(dx, dz) < 13) for (const [x, z] of corners(b)) { const ex = x - a.x, ez = z - a.z; assert.ok(!(Math.abs(ex * c - ez * s) < 6.1 && Math.abs(ex * s + ez * c) < 1.22), 'containers of two quays do not overlap'); }
  }
  // 크레인: 다리(1.4 × 42) 땅,건물 밖, 붐 끝 물
  const legs = items.filter(i => Math.abs(i.s[1] - 42) < 1e-9);
  assert.equal(legs.length, stt.cranes * 4);
  for (const l of legs) { assert.notEqual(coverAt(l.x, l.z), 3, 'crane leg on land'); assert.ok(!bld(l.x, l.z), 'crane leg outside buildings'); }
  const booms = items.filter(i => Math.abs(i.s[2] - 102) < 1e-9);
  for (const b of booms) { const c = Math.cos(b.yaw), s = Math.sin(b.yaw), ex = s * 51, ez = c * 51; assert.ok([[b.x + ex, b.z + ez], [b.x - ex, b.z - ez]].some(([x, z]) => coverAt(x, z) === 3), 'boom reaches over water'); }
  // 다리가 컨테이너 안에 없음
  const rtgLegs = items.filter(i => Math.abs(i.s[1] - 20) < 1e-9);
  for (const l of legs.concat(rtgLegs)) for (const b of boxes) {
    const dx = l.x - b.x, dz = l.z - b.z, c = Math.cos(b.yaw), s = Math.sin(b.yaw), u = Math.abs(dx * c - dz * s), d = Math.abs(dx * s + dz * c);
    assert.ok(!(u < 6.1 && d < 1.22), 'no leg inside a container');
  }
}
for (const st of sites) assert.ok(st.stt.cranes + st.stt.stacks > 0, `${st.id}: port props in the centre chunk (${JSON.stringify(st.stt)})`);
assert.ok(tot.cranes >= 3 && tot.stacks >= 200 && tot.rtgs >= 2, `totals ${JSON.stringify(tot)}`);
// 3
const st = sites[0], cc = new ChunkCollider();
for (const c of st.built) cc.setChunk(`${c.tx},${c.tz}`, c.coll);
function* ways(x, z) { const c = st.built.find(c => c.tx === Math.floor(x / CHUNK_SIZE) && c.tz === Math.floor(z / CHUNK_SIZE)); if (c) yield* c.roads; }
const streamerOf = () => ({ root: { children: [] }, mats: { shop: new THREE.MeshBasicMaterial(), road: new THREE.MeshBasicMaterial() }, committedCount: 1, hasTerrainAt: ter, roadWaysAround: ways, korea: { buildChunk: async () => ({ signs: [] }) } });
async function runtime(chunks) {
  const scene = new THREE.Scene(), layer = PR.create({ scene, streamer: streamerOf(), coll: cc, isLowSpec: () => false, heightAt: H, coverAt, manifest: { origin: O, chunks } }, ports);
  const pp = { x: st.x, y: 0, z: st.z };
  for (let f = 0; f < 3000 && (f < 10 || layer.busy); f++) { layer.update(1 / 60, pp); await new Promise(r => setImmediate(r)); }
  const res = { n: layer.mesh.count, items: layer.items.length };
  assert.equal(layer.mesh.name, 'ports');
  layer.dispose();
  assert.equal(scene.children.length, 0, 'dispose');
  return res;
}
const rk = await runtime({});
assert.ok(rk.n > 300 && rk.n === rk.items, `runtime ${rk.n}`);
const rs = await runtime(Object.fromEntries(st.built.map(c => [`${c.tx},${c.tz}`, { tx: c.tx, tz: c.tz }])));
assert.equal(rs.n, 0, 'Seoul-listed chunks: none');
{
  globalThis.document = { baseURI: pathToFileURL(path.resolve('public') + '/').href, createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ data: new Uint8ClampedArray(4), width: 1 }) }), width: 0, height: 0, style: {} }) };
  // 노드 fetch는 file: URL을 못 받음: 모듈이 자기 URL 기준으로 받는 자료만 디스크에서
  globalThis.fetch = async url => { const s = String(url); if (s.startsWith('file:') && /\.json$/.test(s)) { const b = fs.readFileSync(fileURLToPath(s), 'utf8'); return { ok: true, json: async () => JSON.parse(b) }; } return origFetch(url); };
  try {
    const { createAllStreetProps } = await import('../src/street-props-bundle.js');
    const scene = new THREE.Scene(), game = {}, layers = createAllStreetProps({ scene, streamer: streamerOf(), coll: cc, isLowSpec: () => false, heightAt: H, coverAt, manifest }, game);
    const p = { x: st.x, y: 0, z: st.z };
    let m;
    for (let f = 0; f < 5000 && !(m = game.civicProps?.life?.life?.life?.life?.life?.life)?.items?.length; f++) { for (const a of layers) a.update(1 / 60, p); await new Promise(r => setImmediate(r)); }
    assert.ok(m?.items?.length > 0, 'ports.js and its data loaded through the bundle (civicProps.life.life.life.life.life.life)');
    assert.ok(scene.getObjectByName('ports'), 'mesh name');
    assert.ok(game.civicProps.life.life.life.life.life.items !== undefined, 'industry still at civicProps.life.life.life.life.life');
    for (const a of layers) a.dispose();
  } finally { delete globalThis.document; globalThis.fetch = origFetch; }
}
console.log(`[PASS] regional-ports ${ports.quays.length} quays (Busan new port ${near(35.075, 128.79, 3000).length}, Gwangyang ${near(34.905, 127.74, 3000).length}, Incheon new port ${near(37.345, 126.625, 3000).length}) | centre chunks: cranes ${tot.cranes}, stacks ${tot.stacks} (${tot.boxes} containers), RTG ${tot.rtgs} | runtime ${rk.n} | Seoul 0`);
