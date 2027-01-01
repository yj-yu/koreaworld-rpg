// 지방 전통시장 골목 차양 줄,좌판과 입구 문(public/props/market-streets.js + market-streets-data.js) 검사: 대구 서문, 부산 자갈치, 광주 대인시장
//  1. bake --check(raw 없으면 건너뜀), 추정 표시, 시장 3곳, 문은 자갈치,대인만 3~4곳씩, 대인시장 문 2곳+가 OSM 문 어귀(남문, 동문다리, 동계천입구) 40 m 안, 문끼리 40 m+
//  2. 워커 빌드(시장마다 3 × 3, 가운데 청크 정밀 검사): 차양 30+(시장마다), 차양 천 높이 지반 + 2.4 ~ 3.0 m, 모든 상자 가운데 건물 밖, 좌판 네 모서리 차도(등급 ≤ 5) 0.3 m 밖,
//     차양이 아케이드 지붕(market-arcades.js 같은 청크) 밑 아님, 차양 벽 쪽 끝이 상가 띠 면 0.8 m 밖, 차양끼리 2.8 m+, 문 이름 판은 판 하나(g 0), 결정적, 서울 청크 0
//  3. market-gates.js placeGates 기본 목록 그대로(list 인자 없이 = market-gates-data.js)
//  4. 런타임: 그림 수 = 배치, dispose, 번들 URL 적재 civicProps.life × 12, 메시 이름 market-streets
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import * as THREE from 'three';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ChunkCollider } from '../src/streamer.js';
import { ROOF_PALETTE, CHUNK_SIZE } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { facesFromShop } from '../src/projecting-signs.js';
import { MARKET_STREETS } from '../public/props/market-streets-data.js';
import { MARKET_GATES } from '../public/props/market-gates-data.js';

// 1
const bk = spawnSync(process.execPath, ['scripts/bake-market-streets.mjs', '--check'], { encoding: 'utf8' });
assert.equal(bk.status, 0, 'market-streets-data.js is what the bake makes: ' + bk.stdout.slice(-200));
const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const O = manifest.origin, toXZ = (lat, lon) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz];
assert.ok(MARKET_STREETS.estimated === true, 'flagged estimated');
assert.deepEqual(MARKET_STREETS.markets.map(m => m[0]), ['daegu-seomun', 'jagalchi', 'daein']);
const G = MARKET_STREETS.gates, gOf = i => G.filter(g => g[4] === i);
assert.equal(gOf(0).length, 0, 'no new gates at Seomun (market-gates.js has them)');
for (const i of [1, 2]) assert.ok(gOf(i).length >= 3 && gOf(i).length <= 4, `market ${i}: ${gOf(i).length} gates`);
G.forEach((a, i) => G.slice(i + 1).forEach(b => assert.ok(a[4] !== b[4] || Math.hypot(a[0] - b[0], a[1] - b[1]) >= 40, 'gates 40 m apart')));
const osmGates = [[35.1528421, 126.9169672], [35.1532426, 126.9191579], [35.1550561, 126.9163042]].map(([la, lo]) => toXZ(la, lo));
const atOsm = gOf(2).filter(g => osmGates.some(([x, z]) => Math.hypot(g[0] - x, g[1] - z) <= 40)).length;
assert.ok(atOsm >= 2, `Daein gates at OSM gate points: ${atOsm}`);
// 2
const sp = await import('../src/street-props.js');
const L = { THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, run: sp.run, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg, hash: sp.hash, facesFromShop };
const MS = (await import('../public/props/market-streets.js')).make(L), MA = (await import('../public/props/market-arcades.js')).make(L), MG = (await import('../public/props/market-gates.js')).make(L);
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const origFetch = globalThis.fetch;
const sites = [['daegu-seomun', 35.86943, 128.57991], ['jagalchi', 35.0956, 129.027], ['daein', 35.1536, 126.9178]].map(([id, la, lo]) => { const [x, z] = toXZ(la, lo); return { id, x, z, TX: Math.floor(x / CHUNK_SIZE), TZ: Math.floor(z / CHUNK_SIZE), raws: [] }; });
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
  for (const st of sites) for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { assert.ok(!manifest.chunks[`${st.TX + dx},${st.TZ + dz}`]); st.raws.push({ tx: st.TX + dx, tz: st.TZ + dz, buf: (await kr.buildChunk(st.TX + dx, st.TZ + dz)).raw }); }
} finally { globalThis.fetch = origFetch; }
let last, rr;
const ready = new Promise(r => { rr = r; });
globalThis.self = { location: { href: 'https://example.test/src/chunk-worker.js' }, postMessage(v) { last = v; if (v.type === 'ready') rr(); } };
globalThis.postMessage = (...a) => globalThis.self.postMessage(...a);
globalThis.fetch = async () => ({ json: async () => ({ circles: [] }) });
try {
  await import('../src/chunk-worker.js');
  self.onmessage({ data: { type: 'init', grid: { x0: -25000, z0: -25000, nx: 2, nz: 2, cell: 50000 }, tables: WORKER_TABLES, roofPalette: ROOF_PALETTE } });
  await ready;
  for (const st of sites) st.built = st.raws.map(r => { last = null; self.onmessage({ data: { type: 'build', lod: 'near', buffer: r.buf.slice(0) } }); assert.equal(last?.type, 'built'); return { tx: r.tx, tz: r.tz, coll: last.coll, roads: last.roadSegs, shop: last.shop }; });
} finally { delete globalThis.self; globalThis.fetch = origFetch; }
const makeGeo = p => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(p.norm, 3)); g.setAttribute('color', new THREE.BufferAttribute(p.col, 3)); return g; };
const H = () => 0, res = {};
const mk = MA.circlesOf({ manifest });
for (const st of sites) {
  const blds = st.built.flatMap(c => c.coll.filter(b => sp.isBldg(b) && b.pts)), roads = st.built.flatMap(c => c.roads);
  const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
  const c = st.built.find(c => c.tx === st.TX && c.tz === st.TZ), shop = c.shop ? makeGeo(c.shop) : null;
  const ctx = { tx: st.TX, tz: st.TZ, roads, bAt, rd, H, shop, mk };
  const items = MS.place(ctx), rec = JSON.parse(JSON.stringify(MS.placeSteps.last));
  assert.deepEqual(MS.place(ctx), items, 'deterministic');
  const inB = (x, z) => bAt(x, z).some(o => sp.isBldg(o) && sp.pip(x, z, o.pts));
  for (const it of items) if (it.t === 0) assert.ok(!inB(it.x, it.z), `${st.id}: box centre outside buildings`);
  const roofs = MA.place({ tx: st.TX, tz: st.TZ, roads, bAt, H, mk }).filter(i => i.t === 0), faces = shop ? facesFromShop(shop) : [];
  const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - t * dx, z - az - t * dz); };
  // 차양 천 = 기운 상자(pt), 드림 = 높이 0.28
  const cloth = items.filter(i => i.pt), stalls = items.filter(i => i.t === 0 && Math.abs(i.s[0] - 2) < 1e-9 && Math.abs(i.s[1] - 0.7) < 1e-9);
  const walls = [];
  for (const a of cloth) {
    assert.ok(a.y >= 2.4 && a.y <= 3.0, `awning height ${a.y.toFixed(2)}`);
    // 벽 쪽 끝: 천 가운데에서 위로 오르는 쪽(로컬 z가 +n일 때 pt > 0이면 +n 쪽)
    const nx = Math.sin(a.yaw), nz = Math.cos(a.yaw), half = Math.cos(Math.abs(a.pt)) * a.s[2] / 2, sd = Math.sign(a.pt), wx = a.x + nx * sd * half, wz = a.z + nz * sd * half;
    assert.ok(!roofs.some(r => { const cy = Math.cos(r.yaw), sy = Math.sin(r.yaw), dx = a.x - r.x, dz = a.z - r.z; return Math.abs(dx * cy - dz * sy) <= r.s[0] / 2 && Math.abs(dx * sy + dz * cy) <= r.s[2] / 2; }), 'not under an arcade roof');
    assert.ok(faces.every(f => segD(wx, wz, f.ax, f.az, f.bx, f.bz) >= 0.79), 'wall end away from shop strip faces');
    assert.ok(walls.every(([x, z]) => Math.hypot(x - wx, z - wz) >= 2.8), 'awnings do not overlap');
    walls.push([wx, wz]);
  }
  for (const s of stalls) {
    const ex = Math.cos(s.yaw), ez = -Math.sin(s.yaw), nx = -ez, nz = ex;
    for (const [a, b] of [[1, 0.4], [-1, 0.4], [1, -0.4], [-1, -0.4]]) assert.ok(!rd(s.x + ex * a + nx * b, s.z + ez * a + nz * b, 0.3, 5), 'stall off the carriageway');
  }
  const txt = items.filter(i => i.t === 1);
  assert.ok(txt.every(i => i.g === 0), 'gate name plates use the single generic plate');
  res[st.id] = { awnings: rec.awnings, stalls: rec.stalls, gates: rec.gates, plates: txt.length, skip: rec.skip };
  assert.ok(rec.awnings >= 30 && cloth.length === rec.awnings && stalls.length === rec.stalls, `${st.id} ${JSON.stringify(res[st.id])}`);
  st.ctx = ctx; st.items = items;
}
assert.ok(res.jagalchi.gates + res.daein.gates >= 2, 'gates drawn in the centre chunks');
// 3
for (const g of MARKET_GATES.slice(0, 5)) {
  const tx = Math.floor(g[0] / 500), tz = Math.floor(g[1] / 500), ctx = { tx, tz, bAt: () => [], rd: () => false, H };
  assert.deepEqual(MG.placeGates(ctx), MG.placeGates(ctx, MG.gatesOf(tx, tz)), 'placeGates default list = market-gates-data.js');
}
// 4
const st = sites[2], cc = new ChunkCollider();
for (const c of st.built) cc.setChunk(`${c.tx},${c.tz}`, c.coll);
function* ways(x, z) { const c = st.built.find(c => c.tx === Math.floor(x / CHUNK_SIZE) && c.tz === Math.floor(z / CHUNK_SIZE)); if (c) yield* c.roads; }
const shopGeo = makeGeo(st.built.find(c => c.tx === st.TX && c.tz === st.TZ).shop); shopGeo.computeBoundingSphere();
const shopMat = new THREE.MeshBasicMaterial(), grp = new THREE.Group();
grp.add(new THREE.Mesh(shopGeo, shopMat));
const streamerOf = () => ({ root: { children: [grp] }, mats: { shop: shopMat, road: new THREE.MeshBasicMaterial() }, committedCount: 1, hasTerrainAt: () => true, roadWaysAround: ways, korea: { buildChunk: async () => ({ signs: [] }) } });
globalThis.document = { baseURI: pathToFileURL(path.resolve('public') + '/').href, createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ data: new Uint8ClampedArray(4), width: 1 }) }), width: 0, height: 0, style: {} }) };
try {
  async function runtime(chunks) {
    const scene = new THREE.Scene(), layer = MS.create({ scene, streamer: streamerOf(), coll: cc, isLowSpec: () => false, heightAt: H, manifest: { origin: O, chunks } });
    const pp = { x: st.x, y: 0, z: st.z };
    for (let f = 0; f < 3000 && (f < 10 || layer.busy); f++) { layer.update(1 / 60, pp); await new Promise(r => setImmediate(r)); }
    const n = layer.meshes.map(m => m.count), names = layer.meshes.map(m => m.name);
    layer.dispose();
    assert.equal(scene.children.length, 0, 'dispose');
    return { n, names };
  }
  const rk = await runtime({});
  assert.ok(rk.n[0] > 100 && rk.names.join() === 'market-streets,market-streets-text', `runtime ${JSON.stringify(rk)}`);
  const rs = await runtime(Object.fromEntries(st.built.map(c => [`${c.tx},${c.tz}`, {}])));
  assert.deepEqual(rs.n, [0, 0], 'Seoul-listed chunks: none');
  const { createAllStreetProps } = await import('../src/street-props-bundle.js');
  const scene = new THREE.Scene(), game = {}, layers = createAllStreetProps({ scene, streamer: streamerOf(), coll: cc, isLowSpec: () => false, heightAt: H, manifest }, game);
  const pp = { x: st.x, y: 0, z: st.z };
  let m;
  for (let f = 0; f < 6000 && !(m = game.civicProps.life.life.life.life.life.life.life.life.life.life.life.life)?.items?.length; f++) { for (const a of layers) a.update(1 / 60, pp); await new Promise(r => setImmediate(r)); }
  assert.ok(m?.items?.length > 0, 'market-streets.js loaded through the bundle (civicProps.life x 12)');
  assert.ok(scene.getObjectByName('market-streets'), 'mesh name');
  layers.forEach(a => a.dispose());
  console.log(`[PASS] regional-market-streets gates ${G.length} (Daein at OSM gate points ${atOsm}) | centre chunks ${JSON.stringify(res)} | runtime Daein ${rk.n.join('+')}`);
} finally { delete globalThis.document; }
