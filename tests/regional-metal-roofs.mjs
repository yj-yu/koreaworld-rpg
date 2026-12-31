// 지방 저층 주택 색 강판 박공지붕(public/props/metal-roofs.js 층, 판정은 roof-life.js) 회귀 검사. 전국 스트리밍 청크(korea-stream, 저장소 public/korea 오프라인 자료)를 워커로 빌드:
//   부산 감천(산동네), 광주 충장로(구도심), 김제(농촌), 서울 c_2_-6(다세대, 서울 청크라 대상 아님)
//  1. 지방 청크마다 지붕이 놓임, 값 유한, 두 번 같음, 서울 청크(kr 거짓)엔 0개, kr 없는 기존 호출(roof-life 검사)과 다른 종류 결과 같음
//  2. 지붕 건물: k=2, 3~7.5m, 사각형, 지붕 가운데가 그 건물 안, 높이 = 옥상, 크기 = 짧은,긴 변 + 0.6, 기와 박공(gw)이나 옥상 부속 있는 건물 아님
//  3. 그 건물엔 다른 옥상 살림 없음, 처마 8점이 더 높은 이웃 건물 안에 들지 않음
//  4. 런타임: manifest에 없는 청크면 지붕 메시 1개에 그려지고, manifest에 있으면 0, 옥상 살림 층도 kr이면 그 집을 비움
//  5. URL 적재: 번들의 rooftopProps.life.life가 public/props/metal-roofs.js를 받아 그림
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ChunkCollider } from '../src/streamer.js';
import { ROOF_PALETTE, CHUNK_SIZE } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';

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
try {
  const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
  await kr.readyP;
  for (const [label, lat, lon] of [['busan-gamcheon', 35.0975, 129.0106], ['gwangju-chungjang', 35.1461, 126.9231], ['gimje-rural', 35.8, 126.88]]) {
    const [wx, wz] = toXZ(lat, lon), tx = Math.floor(wx / CHUNK_SIZE), tz = Math.floor(wz / CHUNK_SIZE);
    assert.ok(!manifest.chunks[`${tx},${tz}`], `${label} is not a Seoul chunk`);
    raws.push({ label, tx, tz, kr: true, buf: (await kr.buildChunk(tx, tz)).raw });
  }
} finally { globalThis.fetch = origFetch; }
{ const b = fs.readFileSync('public/chunks/c_2_-6.bin'); raws.push({ label: 'seoul-c_2_-6', tx: 2, tz: -6, kr: false, buf: ab(b) }); }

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
    assert.equal(last?.type, 'built', `${r.label} build`);
    built.push({ ...r, coll: last.coll, roadSegs: last.roadSegs });
  }
} finally {
  delete globalThis.self;
  globalThis.fetch = origFetch;
}

const sp = await import('../src/street-props.js');
const rl = await import('../src/roof-life.js');
const H = () => 0; // 워커도 DEM 없이 지반 0으로 빌드
const stats = {};
let checked = 0, flush = 0;
for (const c of built) {
  const coll = new ChunkCollider();
  coll.setChunk(`${c.tx},${c.tz}`, c.coll);
  const blds = c.coll.filter(b => sp.isBldg(b)).flatMap(b => coll.quads(b));
  const ctx = { coll: c.coll, bAt: sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]), H };
  const roofs = c.kr ? rl.placeMetalRoofs(ctx) : [], rest = rl.placeRoofLife({ ...ctx, kr: c.kr });
  if (c.kr) assert.deepEqual(rl.placeMetalRoofs(ctx), roofs, `${c.label} deterministic`);
  // kr 없는 호출(기존 roof-life 검사와 같은 호출): 지붕 안 된 건물의 소품은 같음
  const plain = rl.placeRoofLife(ctx);
  const strip = a => JSON.stringify(a.map(({ sl, sc, ...it }) => it));
  const roofB = new Set();
  for (const it of roofs) {
    assert.ok([it.x, it.y, it.z, it.yaw, ...it.s, ...it.col].every(Number.isFinite), 'finite');
    const b = c.coll.find(o => sp.isBldg(o) && sp.pip(it.x, it.z, o.pts) && Math.abs(o.top - it.y) < 1e-6);
    assert.ok(b, `${c.label}: roof sits on a building top`);
    roofB.add(b);
    assert.equal(b.k, 2, 'house kind');
    assert.ok(!b.gw && !b.ridge && b.pts.length === 8 && b.top >= 3 && b.top <= 7.5, `house shape ${b.top}`);
    assert.ok(!c.coll.some(o => o.bx === b.x0 && o.bz === b.z0 && !o.rl), 'no worker roof parts on the house');
    const L = [0, 1, 2, 3].map(i => Math.hypot(b.pts[(i * 2 + 2) % 8] - b.pts[i * 2], b.pts[(i * 2 + 3) % 8] - b.pts[i * 2 + 1])).sort((a, d) => a - d);
    // 처마 0.3m(+0.6) 또는 맞벽이면 벽 5cm 안쪽(−0.1), 두 축 같은 값
    const ov = it.s[0] - (L[0] + L[1]) / 2;
    assert.ok([0.6, -0.1].some(v => Math.abs(ov - v) < 0.45 && Math.abs(it.s[2] - (L[2] + L[3]) / 2 - v) < 0.45), `roof size ${it.s} vs edges ${L}`);
    flush += it.s[0] < (L[0] + L[1]) / 2;
    assert.ok(it.s[1] >= 0.6 && it.s[1] <= 1.8, 'rise');
    // 처마 8점
    const ux = Math.sin(it.yaw), uz = Math.cos(it.yaw), wa = it.s[0] / 2, wc = it.s[2] / 2;
    for (const [a, d] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, -1], [0, 1], [-1, 0], [1, 0]]) {
      const x = it.x + uz * a * wa + ux * d * wc, z = it.z - ux * a * wa + uz * d * wc;
      assert.ok(!c.coll.some(o => o !== b && sp.isBldg(o) && o.top > it.y - 0.05 && sp.pip(x, z, o.pts)), `${c.label}: eave inside a taller neighbour`);
    }
    checked++;
  }
  for (const it of rest) assert.ok(![...roofB].some(b => sp.pip(it.x, it.z, b.pts)), `${c.label}: other roof life on a metal-roof house`);
  const plainRest = plain.filter(it => ![...roofB].some(b => sp.pip(it.x, it.z, b.pts)));
  // plain runs as Seoul, where low houses may carry sheet roofs of their own (t 13): compare the others
  const seoulOnly = new Set(plain.filter(it => it.t > 12).flatMap(it => c.coll.filter(o => sp.isBldg(o) && sp.pip(it.x, it.z, o.pts))));
  const common = l => l.filter(it => ![...seoulOnly].some(b => it.x >= b.x0 - .5 && it.x <= b.x1 + .5 && it.z >= b.z0 - .5 && it.z <= b.z1 + .5));
  assert.ok(c.label.startsWith('seoul') || !rest.some(it => it.t === 13), `${c.label}: no Seoul sheet roofs here`);
  assert.equal(strip(common(rest)), strip(common(plainRest)), `${c.label}: other buildings unchanged`);
  if (c.kr) assert.ok(roofs.length >= 10, `${c.label}: roofs placed (${roofs.length})`);
  else assert.equal(strip(rest), strip(plain), 'Seoul chunk: roof life unchanged');
  const lowHouses = c.coll.filter(o => sp.isBldg(o) && o.k === 2 && o.top <= 7.5).length;
  const cols = {};
  for (const it of roofs) { const k = it.col.map(v => v.toFixed(2)).join(','); cols[k] = (cols[k] || 0) + 1; }
  stats[c.label] = `${roofs.length}/${lowHouses} colours ${Object.keys(cols).length}`;
}
assert.ok(checked > 0);

assert.equal(rl.buildRoofGeometries().length, 16, 'roof life keeps its sixteen meshes');
const RG = rl.buildMetalRoofGeometry();
const tris = (RG.index ? RG.index.count : RG.attributes.position.count) / 3;
assert.ok(tris <= 90, `roof triangles ${tris}`);

// 런타임: 감천 청크, manifest 없음 → 지붕 그려짐 / manifest에 있음 → 0
async function runtime(chunks) {
  const c = built[0], cx = c.tx * 500, cz = c.tz * 500, coll = new ChunkCollider();
  coll.setChunk(`${c.tx},${c.tz}`, c.coll);
  const grp = new THREE.Group();
  const streamer = { root: { children: [grp] }, mats: {}, committedCount: 1, hasTerrainAt: () => true, *roadWaysAround(x, z, r) { if (x - r < cx + 500 && x + r > cx && z - r < cz + 500 && z + r > cz) yield* c.roadSegs; } };
  const scene = new THREE.Scene(), o = { scene, streamer, coll, isLowSpec: () => false, heightAt: () => 0, manifest: { chunks } };
  const layer = rl.createMetalRoofs(o), life = rl.createRoofLife(o);
  const p = { x: cx + 250, y: 0, z: cz + 250 };
  for (let f = 0; f < 3000 && (!life.items.length || layer.busy); f++) { layer.update(1 / 60, p); life.update(1 / 60, p); await new Promise(r => setImmediate(r)); }
  for (const m of [layer.mesh]) if (m.count) {
    for (const a of [m.instanceMatrix, m.instanceColor]) if (a)
      assert.deepEqual(a.updateRanges, m.count < a.count ? [{ start: 0, count: m.count * a.itemSize }] : [], m.name);
  }
  const n = layer.mesh.count;
  assert.equal(scene.children.length, 17, 'one roof mesh + sixteen roof life meshes');
  for (const it of layer.items) assert.ok(!life.items.some(q => Math.hypot(q.x - it.x, q.z - it.z) < Math.min(it.s[0], it.s[2]) / 2), 'roof life clears metal-roof houses');
  layer.dispose(); life.dispose();
  assert.equal(scene.children.length, 0, 'dispose');
  return n;
}
const nKr = await runtime({});
const nSeoul = await runtime({ [`${built[0].tx},${built[0].tz}`]: { tx: built[0].tx, tz: built[0].tz } });
assert.ok(nKr > 0, `runtime roofs drawn: ${nKr}`);
assert.equal(nSeoul, 0, 'chunk listed in the Seoul manifest gets no roofs');
// 5. 번들 URL 적재(document.baseURI = public/)
{
  const { pathToFileURL } = await import('node:url');
  const ctx2 = new Proxy({}, { get: () => () => ({ data: new Uint8ClampedArray(4), width: 1 }) });
  globalThis.document = { baseURI: pathToFileURL(path.resolve('public') + '/').href, createElement: () => ({ getContext: () => ctx2, width: 0, height: 0, style: {} }) };
  try {
    const { createAllStreetProps } = await import('../src/street-props-bundle.js');
    const c = built[0], cx = c.tx * 500, cz = c.tz * 500, coll = new ChunkCollider();
    coll.setChunk(`${c.tx},${c.tz}`, c.coll);
    const shop = new THREE.MeshBasicMaterial(), road = new THREE.MeshBasicMaterial();
    const streamer = { root: { children: [] }, mats: { shop, road }, committedCount: 1, hasTerrainAt: () => true, *roadWaysAround(x, z, r) { if (x - r < cx + 500 && x + r > cx && z - r < cz + 500 && z + r > cz) yield* c.roadSegs; } };
    const game = {}, scene = new THREE.Scene(), all = createAllStreetProps({ scene, streamer, coll, isLowSpec: () => false, heightAt: () => 0, manifest }, game);
    const m = game.rooftopProps.life.life, p = { x: cx + 250, y: 0, z: cz + 250 };
    for (let f = 0; f < 4000 && !m.items.length; f++) { for (const a of all) a.update(1 / 60, p); await new Promise(r => setImmediate(r)); }
    assert.ok(m.items.length > 0, 'metal-roofs.js loaded from public/props through the bundle');
    all.forEach(a => a.dispose());
  } finally { delete globalThis.document; }
}
console.log(`[PASS] regional-metal-roofs roofs/low houses ${JSON.stringify(stats)} flush ${flush} | tris ${tris} | runtime gamcheon r320 ${nKr}`);
