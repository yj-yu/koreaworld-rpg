// 지방 고속도로 휴게소(public/props/rest-areas.js + rest-areas.json) 검사 (node tests/regional-rest-areas.mjs)
//  1. bake --check(결정적), 추정 표시와 출처, 자리 60곳 이상, 모두 등급 0 도로에서 220 m 안, 서울 청크 0, 이름(상호) 저장 안 함
//  2. 면천, 영암, 매송 휴게소 자리 3×3 워커 짓기 + 오프라인 지형(가장 가까운 칸 coverAt): 닻 청크 배치
//     아스팔트 판,차,버스,차양 모서리 = 건물 밖, 물 아님, 고속도로(등급 0) 밖. 판,차는 차도(등급 ≤ 5) 0.5m(차 0.3m) 밖
//     판끼리, 차끼리 안 겹침. 차,버스는 판 위. 버스 자리마다 5대까지. 차양은 건물 앞면 앞(도로 쪽). 결정적
//  3. 런타임: 지방 = 그림(수 = 배치), 서울 청크 = 0, dispose, 번들 URL 적재 streetPoles.life.life.life, 메시 이름 rest-areas, 산책로는 그대로 .life.life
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
const bk = spawnSync(process.execPath, ['scripts/bake-regional-rest-areas.mjs', '--check'], { encoding: 'utf8' });
assert.equal(bk.status, 0, 'rest-areas.json is what the bake makes: ' + bk.stderr.slice(-200));
const raw = fs.readFileSync('public/props/rest-areas.json', 'utf8'), data = JSON.parse(raw);
assert.ok(data.estimated === true && /Overture/.test(data.source), 'flagged estimated with its source');
assert.ok(data.sites.length >= 60, `sites ${data.sites.length}`);
assert.ok(!/[가-힣]/.test(JSON.stringify(data.sites)), 'no names stored');
const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const O = manifest.origin, toXZ = (lat, lon) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz];
for (const s of data.sites) {
  assert.ok(s.d <= 220 && Math.abs(Math.hypot(...s.u) - 1) < 1e-3 && Math.abs(s.u[0] * s.n[0] + s.u[1] * s.n[1]) < 1e-3);
  const [x, z] = s.o; assert.ok(!manifest.chunks[`${Math.floor(x / CHUNK_SIZE)},${Math.floor(z / CHUNK_SIZE)}`], 'not in Seoul chunks');
}
// 2. The estimated layout, for the places the survey does not have (the others: tests/rest-survey.mjs)
data.sites = data.sites.filter(s => !s.survey);
const sp = await import('../src/street-props.js');
const RA = (await import('../public/props/rest-areas.js')).make({ THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, run: sp.run, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg });
const sites = RA.sitesOf(data), chunks = RA.byChunk(sites);
const pick = (id, lat, lon) => {
  const [x, z] = toXZ(lat, lon), s = sites.slice().sort((a, b) => Math.hypot(a.ox + a.nx * a.d - x, a.oz + a.nz * a.d - z) - Math.hypot(b.ox + b.nx * b.d - x, b.oz + b.nz * b.d - z))[0];
  const ax = s.ox + s.nx * (s.hw + 40), az = s.oz + s.nz * (s.hw + 40);
  return { id, s, x: ax, z: az, TX: Math.floor(ax / CHUNK_SIZE), TZ: Math.floor(az / CHUNK_SIZE), raws: [] };
};
const SITES = [pick('myeoncheon', 36.7909, 126.6793), pick('yeongam', 34.7074, 126.6377), pick('maesong', 37.2646, 126.8884)];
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
  for (const st of SITES) {
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { assert.ok(!manifest.chunks[`${st.TX + dx},${st.TZ + dz}`]); st.raws.push({ tx: st.TX + dx, tz: st.TZ + dz, buf: (await kr.buildChunk(st.TX + dx, st.TZ + dz)).raw }); }
    const T0 = Math.floor((st.TX - 1) * CHUNK_SIZE / TERRAIN_TILE_SIZE), T1 = Math.floor((st.TX + 2) * CHUNK_SIZE / TERRAIN_TILE_SIZE), U0 = Math.floor((st.TZ - 1) * CHUNK_SIZE / TERRAIN_TILE_SIZE), U1 = Math.floor((st.TZ + 2) * CHUNK_SIZE / TERRAIN_TILE_SIZE);
    for (let a = T0; a <= T1; a++) for (let b = U0; b <= U1; b++) if (!tiles.has(a + ',' + b)) tiles.set(a + ',' + b, decodeTerrainTile(await kr.buildTerrain(a, b)));
  }
} finally { globalThis.fetch = origFetch; }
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
  for (const st of SITES) st.built = st.raws.map(r => { last = null; self.onmessage({ data: { type: 'build', lod: 'near', buffer: r.buf.slice(0) } }); assert.equal(last?.type, 'built'); return { tx: r.tx, tz: r.tz, coll: last.coll, roads: last.roadSegs }; });
} finally { delete globalThis.self; globalThis.fetch = origFetch; }
const H = () => 0, tot = { sites: 0, built: 0, canopies: 0, tiles: 0, cars: 0, buses: 0 };
const corners = it => { const c = Math.cos(it.yaw), s = Math.sin(it.yaw); return [[0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => { const lx = a * it.s[0] / 2, lz = b * it.s[2] / 2; return [it.x + lx * c + lz * s, it.z - lx * s + lz * c]; }); };
const inside = (it, x, z, m = 0) => { const dx = x - it.x, dz = z - it.z, c = Math.cos(it.yaw), s = Math.sin(it.yaw); return Math.abs(dx * c - dz * s) < it.s[0] / 2 - m && Math.abs(dx * s + dz * c) < it.s[2] / 2 - m; };
for (const st of SITES) {
  const blds = st.built.flatMap(c => c.coll.filter(b => sp.isBldg(b) && b.pts)), roads = st.built.flatMap(c => c.roads);
  const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
  const bld = (x, z) => bAt(x, z).some(o => sp.isBldg(o) && sp.pip(x, z, o.pts));
  const ctx = { tx: st.TX, tz: st.TZ, bAt, rd, H, ter, cover: coverAt, chunks }, items = RA.place(ctx), stt = { ...RA.placeSteps.last };
  assert.deepEqual(RA.place(ctx), items, 'deterministic');
  for (const k in tot) tot[k] += stt[k];
  st.stt = stt;
  const tilesI = items.filter(i => i.s[0] === 10 && i.s[2] === 6), cars = items.filter(i => i.s[0] === 4.5), buses = items.filter(i => i.s[0] === 11.5), canopy = items.filter(i => Math.abs(i.s[1] - 0.35) < 1e-9);
  assert.equal(tilesI.length, stt.tiles); assert.equal(cars.length, stt.cars); assert.equal(buses.length, stt.buses);
  for (const it of [...tilesI, ...cars, ...buses, ...canopy]) for (const [x, z] of corners(it)) {
    assert.ok(!bld(x, z), 'outside buildings'); assert.notEqual(coverAt(x, z), 3, 'not on water'); assert.ok(!rd(x, z, 0, 0), 'not on the expressway');
  }
  for (const it of tilesI) for (const [x, z] of corners(it)) assert.ok(!rd(x, z, 0.5, 5), 'lot tile off roads');
  for (const it of [...cars, ...buses]) for (const [x, z] of corners(it)) { assert.ok(!rd(x, z, 0.3, 5), 'vehicle off roads'); assert.ok(tilesI.some(t => inside(t, x, z, -0.01)), 'vehicle on the lot'); }
  for (let i = 0; i < tilesI.length; i++) for (let j = i + 1; j < tilesI.length; j++) assert.ok(!inside(tilesI[i], tilesI[j].x, tilesI[j].z, 0.01), 'lot tiles do not overlap');
  const veh = [...cars, ...buses];
  for (let i = 0; i < veh.length; i++) for (let j = i + 1; j < veh.length; j++) for (const [x, z] of corners(veh[j])) assert.ok(!inside(veh[i], x, z, 0.01), 'vehicles do not overlap');
  assert.ok(buses.length <= 5 * (chunks.get(st.TX + ',' + st.TZ) || []).length, 'at most 5 coaches per site');
  // 차양: 그 자리 틀에서 건물 앞면 앞(도로 쪽)
  for (const c of canopy) { const s = st.s, n = (c.x - s.ox) * s.nx + (c.z - s.oz) * s.nz; assert.ok(n > s.hw + 12, 'canopy beyond the lot start'); }
}
// 비탈(동서 6 %, 남북 4 %, 잔물결): 아스팔트 판이 지반에 묻히거나 뜨지 않고, 칸 선과 차가 판 위에 있음
{
  const st = SITES[0], x0 = st.TX * 500, z0 = st.TZ * 500, hill = (x, z) => 30 + (x - x0) * .06 - (z - z0) * .04 + Math.sin(x / 40) * .3;
  const blds = st.built.flatMap(c => c.coll.filter(b => sp.isBldg(b) && b.pts)), rd = sp.run(sp.roadIndex(st.built.flatMap(c => c.roads), 9, undefined, 0.3)), bAt = sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
  const items = RA.place({ tx: st.TX, tz: st.TZ, bAt, rd, H: hill, ter, cover: coverAt, chunks });
  const T = items.filter(i => i.s[0] === 10 && i.s[2] === 6), topAt = (it, x, z) => it.y + it.s[1] / 2 + (x - it.x) * it.g[0] + (z - it.z) * it.g[1];
  assert.ok(T.length > 20);
  for (const it of T) for (const [x, z] of corners(it)) { const d = topAt(it, x, z) - hill(x, z); assert.ok(d > .05 && d < .35, `slab ${d.toFixed(2)} m over the ground`); }
  for (const it of items.filter(i => i.s[0] === .12 || i.s[0] === 4.5)) {
    const t = T.find(t => inside(t, it.x, it.z, -.01)); if (!t) continue;
    const d = it.y - it.s[1] / 2 - topAt(t, it.x, it.z), low = it.s[0] === .12 ? 0 : .3;
    assert.ok(d > low - .03 && d < low + .2, `${it.s} ${d.toFixed(3)} m over the slab`);
  }
}
for (const st of SITES) assert.ok(st.stt.sites >= 1 && st.stt.tiles > 20 && st.stt.cars > 5, `${st.id}: rest area drawn ${JSON.stringify(st.stt)}`);
assert.ok(tot.canopies >= 2 && tot.buses >= 2, `totals ${JSON.stringify(tot)}`);
// 3
const st = SITES[0], cc = new ChunkCollider();
for (const c of st.built) cc.setChunk(`${c.tx},${c.tz}`, c.coll);
function* ways(x, z) { const c = st.built.find(c => c.tx === Math.floor(x / CHUNK_SIZE) && c.tz === Math.floor(z / CHUNK_SIZE)); if (c) yield* c.roads; }
const streamerOf = () => ({ root: { children: [] }, mats: { shop: new THREE.MeshBasicMaterial(), road: new THREE.MeshBasicMaterial() }, committedCount: 1, hasTerrainAt: ter, roadWaysAround: ways, korea: { buildChunk: async () => ({ signs: [] }) } });
async function runtime(chunksM) {
  const scene = new THREE.Scene(), layer = RA.create({ scene, streamer: streamerOf(), coll: cc, isLowSpec: () => false, heightAt: H, coverAt, manifest: { origin: O, chunks: chunksM } }, data);
  const pp = { x: st.x, y: 0, z: st.z };
  for (let f = 0; f < 3000 && (f < 10 || layer.busy); f++) { layer.update(1 / 60, pp); await new Promise(r => setImmediate(r)); }
  const res = { n: layer.mesh.count, items: layer.items.length };
  assert.equal(layer.mesh.name, 'rest-areas');
  layer.dispose();
  assert.equal(scene.children.length, 0, 'dispose');
  return res;
}
const rk = await runtime({});
assert.ok(rk.n > 50 && rk.n === rk.items, `runtime ${rk.n}`);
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
    for (let f = 0; f < 5000 && !(m = game.streetPoles?.life?.life?.life)?.items?.length; f++) { for (const a of layers) a.update(1 / 60, p); await new Promise(r => setImmediate(r)); }
    assert.ok(m?.items?.length > 0, 'rest-areas.js and its data loaded through the bundle (streetPoles.life.life.life)');
    assert.ok(scene.getObjectByName('rest-areas'), 'mesh name');
    assert.ok(game.streetPoles.life.life.items !== undefined, 'promenades still at streetPoles.life.life');
    for (const a of layers) a.dispose();
  } finally { delete globalThis.document; globalThis.fetch = origFetch; }
}
console.log(`[PASS] regional-rest-areas ${data.sites.length} sites | ${SITES.map(s => `${s.id} tiles ${s.stt.tiles} cars ${s.stt.cars} buses ${s.stt.buses} canopy ${s.stt.canopies}${s.stt.built ? ' (generated building)' : ''}`).join(', ')} | runtime ${rk.n} | Seoul 0`);
