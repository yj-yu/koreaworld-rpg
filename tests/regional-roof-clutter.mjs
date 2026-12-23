// 지방 도심 3 ~ 5층 상가 옥상 살림 더하기(public/props/roof-clutter.js) 검사 (node tests/regional-roof-clutter.mjs)
//  서면, 동성로, 충장로 가운데 청크(워커 + 상가 띠 면) + 읍면 청크(면 0)
//  1. 지금 모습: roof-life가 이미 그리는 3 ~ 5층 상가 옥상 수(그대로, 이 모듈이 바꾸지 않음)
//  2. 도심만(읍면 0), 대상 = k 3, 평지붕, 높이 9.5 ~ 18.5m. 빨랫줄,창고,사각 탱크,안테나 모두 있음
//     모든 상자 네 모서리 = 그 건물 지붕 안(변 0.4m, 광고판 해시 건물 3m), 이웃 건물 밖, 밑면 = 지붕 높이,
//     roof-life 소품 상자와 안 겹침, 이 모듈 소품 묶음끼리 안 겹침, 빨래는 줄 밑, 사각 탱크는 roof-life 원통 탱크 없는 건물만, 결정적
//  3. 런타임: 상자 + 안테나 = 배치, 서울 청크 0, dispose, 번들 URL 적재 wallUnits.life.life(메시 roof-clutter, roof-clutter-dishes), 다세대 창 살림 경로 그대로
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import * as THREE from 'three';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ChunkCollider, rnd } from '../src/streamer.js';
import { ROOF_PALETTE, CHUNK_SIZE } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { facesFromShop } from '../src/projecting-signs.js';

const sp = await import('../src/street-props.js');
const rp = await import('../src/rooftop-props.js');
const L = { THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, hash: sp.hash, run: sp.run, ring: sp.ring, edge: sp.edge, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg, rnd, insideWithMargin: rp.insideWithMargin, lin: rp.lin, facesFromShop };
const RC = (await import('../public/props/roof-clutter.js')).make(L);
const RL = (await import('../public/props/roof-life.js')).make(L);
const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const O = manifest.origin, toXZ = (lat, lon) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz];
const SITES = [['seomyeon', 35.1577, 129.0596], ['dongseongro', 35.8694, 128.596], ['chungjangro', 35.1479, 126.917], ['town', 35.0, 127.0]].map(([id, la, lo]) => {
  const [x, z] = toXZ(la, lo);
  return { id, tx: Math.floor(x / CHUNK_SIZE), tz: Math.floor(z / CHUNK_SIZE) };
});
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const origFetch = globalThis.fetch;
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
  for (const st of SITES) { assert.ok(!manifest.chunks[`${st.tx},${st.tz}`]); st.raw = (await kr.buildChunk(st.tx, st.tz)).raw; }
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
  for (const st of SITES) { last = null; self.onmessage({ data: { type: 'build', lod: 'near', buffer: st.raw.slice(0) } }); assert.equal(last?.type, 'built'); st.built = { coll: last.coll, roads: last.roadSegs, shop: last.shop }; }
} finally { delete globalThis.self; globalThis.fetch = origFetch; }
const makeGeo = p => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(p.norm, 3)); g.setAttribute('color', new THREE.BufferAttribute(p.col, 3)); return g; };
const H = () => 0;
const boxOf = (it, pad = 0) => [it.x, it.z, it.yaw, it.s[0] / 2 + pad, it.s[2] / 2 + pad];
for (const st of SITES) {
  const coll = st.built.coll, shop = st.built.shop ? makeGeo(st.built.shop) : null, blds = coll.filter(sp.isBldg);
  const bAt = sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
  const ctx = { tx: st.tx, tz: st.tz, coll, shop, H, bAt }, items = RC.place(ctx), stt = { ...RC.placeSteps.last };
  assert.deepEqual(RC.place(ctx), items, 'deterministic');
  st.stt = stt;
  if (st.id === 'town') { assert.ok(stt.downtown === 0 && items.length === 0, 'town: none'); continue; }
  const life = RL.placeRoofLife({ coll, bAt, H, kr: true, hk: [] });
  // 1
  const target = coll.filter(b => b.k === 3 && sp.isBldg(b) && !b.ridge && !b.gw && b.bx === undefined);
  st.lifeRoofs = target.filter(b => life.some(it => sp.pip(it.x, it.z, b.pts))).length;
  // 2
  assert.ok(stt.downtown === 1 && stt.cand >= 40 && stt.lines >= 8 && stt.sheds >= 8 && stt.tanks >= 3 && stt.dishes >= 5, `${st.id}: ${JSON.stringify(stt)}`);
  const ofB = new Map();
  for (const it of items) {
    const b = coll[it.bi];
    assert.ok(b && b.k === 3 && !b.ridge, 'commercial flat roof');
    const [cx, cz, s, n, gs] = sp.ring(b.pts, H), h = b.top - Math.min(gs / n, H(cx, cz));
    assert.ok(h >= 9.5 && h <= 18.5, `3 to 5 storeys (${h.toFixed(1)})`);
    const r1 = sp.hash(Math.floor(cx * 3), Math.floor(cz * 3)), m0 = r1 < 0.32 || r1 > 0.82 ? 3 : 0.4;
    const fp = it.t === 1 ? [it.x, it.z, it.yaw, 0.3, 0.3] : boxOf(it);
    for (const [x, z] of RC.cornersOf(...fp)) {
      assert.ok(rp.insideWithMargin(b.pts, n, x, z, m0 - 0.02), 'inside the roof, off the parapet (and clear of the billboard band)');
      assert.ok(!blds.some(o => o !== b && o.pts !== b.pts && sp.pip(x, z, o.pts)), 'not in a neighbouring building');
    }
    const bot = it.t === 1 ? it.y : it.y - it.s[1] / 2;
    assert.ok(bot >= b.top - 1e-6, 'on the roof');
    for (const l of life) if (l.t !== 8 && sp.pip(l.x, l.z, b.pts) && Math.abs(l.y - b.top) < 3 && it.t === 0 && it.y - it.s[1] / 2 < b.top + 0.6) assert.ok(!RC.overlap([l.x, l.z, l.yaw || 0, ...RC.lifeHalf(l)], boxOf(it, -0.01)), 'clear of roof-life items');
    (ofB.get(it.bi) || ofB.set(it.bi, []).get(it.bi)).push(it);
  }
  for (const [bi, its] of ofB) {
    // 사각 탱크(INOX 받침 STEEL 0.5m)는 roof-life 원통 탱크 없는 건물만
    const b = coll[bi], hasSq = its.some(i => i.t === 0 && Math.abs(i.s[1] - 0.5) < 1e-9);
    if (hasSq) assert.ok(!life.some(l => l.t === 0 && sp.pip(l.x, l.z, b.pts)), 'square tank only where roof-life has no tank');
    // 빨래(두께 0.02)는 줄(높이 0.015, 지붕 + 1.75) 밑
    for (const c of its.filter(i => i.t === 0 && i.s[2] === 0.02)) assert.ok(c.y + c.s[1] / 2 <= b.top + 1.75 + 1e-6 && c.y - c.s[1] / 2 > b.top + 0.5, 'laundry hangs under the line');
    // 바닥 큰 상자(창고 몸, 탱크 받침): 서로 안 겹침
    const big = its.filter(i => i.t === 0 && i.s[0] >= 1.6 && i.s[2] >= 1.4 && i.y - i.s[1] / 2 < b.top + 0.01);
    for (let i = 0; i < big.length; i++) for (let j = i + 1; j < big.length; j++) assert.ok(!RC.overlap(boxOf(big[i], -0.01), boxOf(big[j], -0.01)), 'sheds and tanks do not overlap');
  }
}
// 3
const st = SITES[0], cc = new ChunkCollider();
cc.setChunk(`${st.tx},${st.tz}`, st.built.coll);
const shopGeo = makeGeo(st.built.shop); shopGeo.computeBoundingSphere();
const shopMat = new THREE.MeshBasicMaterial(), grp = new THREE.Group();
grp.add(new THREE.Mesh(shopGeo, shopMat));
function* ways(x, z, r) { if (x - r < (st.tx + 1) * CHUNK_SIZE && x + r > st.tx * CHUNK_SIZE && z - r < (st.tz + 1) * CHUNK_SIZE && z + r > st.tz * CHUNK_SIZE) yield* st.built.roads; }
const streamerOf = () => ({ root: { children: [grp] }, mats: { shop: shopMat, road: new THREE.MeshBasicMaterial() }, committedCount: 1, hasTerrainAt: () => true, roadWaysAround: ways, korea: { buildChunk: async () => ({ signs: [] }) } });
async function runtime(chunksM) {
  const scene = new THREE.Scene(), api = RC.create({ scene, streamer: streamerOf(), coll: cc, isLowSpec: () => false, heightAt: H, manifest: { origin: O, chunks: chunksM } });
  const pp = { x: st.tx * CHUNK_SIZE + 250, y: 0, z: st.tz * CHUNK_SIZE + 250 };
  for (let f = 0; f < 3000 && (f < 10 || api.busy); f++) { api.update(1 / 60, pp); await new Promise(r => setImmediate(r)); }
  const res = { boxes: api.meshes[0].count, dishes: api.meshes[1].count, items: api.items.length };
  assert.equal(api.mesh.name, 'roof-clutter'); assert.equal(api.meshes[1].name, 'roof-clutter-dishes');
  api.dispose();
  assert.equal(scene.children.length, 0, 'dispose');
  return res;
}
const rk = await runtime({});
assert.ok(rk.boxes > 100 && rk.dishes > 3 && rk.boxes + rk.dishes === rk.items, `runtime ${JSON.stringify(rk)}`);
const rs = await runtime({ [`${st.tx},${st.tz}`]: { tx: st.tx, tz: st.tz } });
assert.ok(rs.boxes === 0 && rs.dishes === 0, 'Seoul-listed chunk: none');
{
  globalThis.document = { baseURI: pathToFileURL(path.resolve('public') + '/').href, createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ data: new Uint8ClampedArray(4), width: 1 }) }), width: 0, height: 0, style: {} }) };
  globalThis.fetch = async url => { const s = String(url); if (s.startsWith('file:') && /\.json$/.test(s)) return { ok: false, json: async () => null }; return origFetch(url); };
  try {
    const { createAllStreetProps } = await import('../src/street-props-bundle.js');
    const scene = new THREE.Scene(), game = {}, layers = createAllStreetProps({ scene, streamer: streamerOf(), coll: cc, isLowSpec: () => false, heightAt: H, manifest }, game);
    const p = { x: st.tx * CHUNK_SIZE + 250, y: 0, z: st.tz * CHUNK_SIZE + 250 };
    let m;
    for (let f = 0; f < 5000 && !(m = game.wallUnits?.life?.life)?.items?.length; f++) { for (const a of layers) a.update(1 / 60, p); await new Promise(r => setImmediate(r)); }
    assert.ok(m?.items?.length > 0, 'roof-clutter.js loaded through the bundle (wallUnits.life.life)');
    assert.ok(scene.getObjectByName('roof-clutter') && scene.getObjectByName('roof-clutter-dishes'), 'mesh names');
    assert.ok(game.wallUnits.life.items !== undefined, 'villa windows still at wallUnits.life');
    for (const a of layers) a.dispose();
  } finally { delete globalThis.document; globalThis.fetch = origFetch; }
}
console.log(`[PASS] regional-roof-clutter | ${SITES.map(s => s.id === 'town' ? 'town: 0' : `${s.id}: roofs ${s.stt.cand} (roof-life on ${s.lifeRoofs} commercial roofs), lines ${s.stt.lines}, sheds ${s.stt.sheds}, tanks ${s.stt.tanks}, dishes ${s.stt.dishes}`).join(' | ')} | runtime boxes ${rk.boxes} dishes ${rk.dishes} | Seoul 0`);
