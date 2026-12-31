// 지방 읍내 큰길 저층 가게 앞(public/props/town-fronts.js) 검사. 전국 스트리밍 청크(korea-stream, 저장소 public/korea 오프라인 자료)를 워커로 빌드:
//   김제 읍내, 화순 읍내, 홍성 읍내, 서울 c_2_-6(런타임 대상 아님)
//  1. 등록된 가게(app-ext/region-shops.js)는 워커가 상가 띠로 열고, 이 층은 남은 큰길 면만 채움. 값 유한, 두 번 같음. 모든 항목은 대상 건물(k 2,3, 높이 2.8~8.5m) 변 앞 1.3m 안, 그 변 앞(1.5~6m)에 큰길(등급 1~4), 같은 면에 워커 상가 띠 없음
//  2. 상자(틀,셔터,차양)의 바닥 네 모서리가 다른 건물 안이 아님, 차양 바깥 끝은 차도(등급 ≤ 5) 가장자리 0.3m 안이 아님
//  3. 간판 자리(t 1)는 같은 칸 가게 앞 면(t 2) 위
//  4. 가게 앞 면의 속성(칸 번호, 씨앗, 칸 폭)이 상가 셰이더가 읽는 약속과 같고, 셔터 칸 번호는 늘 닫힘, 유리 칸 번호는 밤에도 열림
//  5. 런타임: 지방 청크면 메시 2개까지, 낮 유리 / 밤 셔터 전환, 간판 자리를 넘기고 거둠. manifest에 있는 청크면 0. 번들 URL 적재: boards.life.life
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
  for (const [label, lat, lon] of [['gimje', 35.8036, 126.8809], ['hwasun', 35.0645, 126.9866], ['hongseong', 36.6005, 126.664]]) {
    const [wx, wz] = toXZ(lat, lon), tx = Math.floor(wx / CHUNK_SIZE), tz = Math.floor(wz / CHUNK_SIZE);
    assert.ok(!manifest.chunks[`${tx},${tz}`], `${label} is not a Seoul chunk`);
    const { raw } = await kr.buildChunk(tx, tz);
    raws.push({ label, tx, tz, buf: raw, shops: kr.shopFronts.get(raw) });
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
    self.onmessage({ data: { type: 'build', lod: 'near', buffer: r.buf.slice(0), shops: r.shops } });
    assert.equal(last?.type, 'built', `${r.label} build`);
    built.push({ ...r, ...last });
  }
} finally {
  delete globalThis.self;
  globalThis.fetch = origFetch;
}

// 캔버스 모의(fillText 기록)
const drawn = [];
let gradientStops = 0;
function gradient(...coordinates) {
  assert.ok(coordinates.every(Number.isFinite), 'finite canvas gradient');
  return {
    addColorStop(offset, color) {
      assert.ok(offset >= 0 && offset <= 1);
      assert.equal(typeof color, 'string');
      gradientStops++;
    }
  };
}
const ctx2 = new Proxy({
  createLinearGradient: gradient,
  createRadialGradient: gradient,
  fillText: (s, x, y) => drawn.push([s, x, y])
}, {
  get: (target, key) => key in target ? target[key] : () => ({ data: new Uint8ClampedArray(4), width: 1 })
});
const mockDoc = base => ({ ...(base && { baseURI: base }), createElement: () => ({ getContext: () => ctx2, width: 0, height: 0, style: {} }) });
const sp = await import('../src/street-props.js');
const rp = await import('../src/rooftop-props.js');
const { make, WORDS, bayFor } = await import('../public/props/town-fronts.js');
const { sample } = await import('../public/props-ext/facade-relief.js');
const { places } = await import('../public/props-ext/town-signs.js');
const L = { THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, hash: sp.hash, run: sp.run, ring: sp.ring, edge: sp.edge, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg, rnd: rp.rnd, lin: rp.lin };
const TF = make(L);
const makeGeo = p => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(p.norm, 3)); g.setAttribute('color', new THREE.BufferAttribute(p.col, 3)); if (p.idx) g.setIndex(new THREE.BufferAttribute(p.idx, 1)); return g; };
const NW = WORDS.length;
assert.equal(NW, 16);

const stats = {}, ctxs = [];
let total = 0;
for (const c of built) {
  const coll = new ChunkCollider();
  coll.setChunk(`${c.tx},${c.tz}`, c.coll);
  const blds = c.coll.filter(b => !b.bx && !b.tank && !b.ledge).flatMap(b => coll.quads(b));
  const shop = c.shop ? makeGeo(c.shop) : null;
  const ctx = { tx: c.tx, tz: c.tz, coll: c.coll, bAt: sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]), rd: sp.run(sp.roadIndex(c.roadSegs, 9, undefined, 0.3)), H: () => 0, shop };
  ctxs.push({ c, coll, ctx });
  const out = TF.place(ctx);
  assert.deepEqual(TF.place(ctx), out, 'deterministic');
  for (const it of out) assert.ok([it.x, it.y, it.z, it.yaw, ...it.s, ...(it.col || [])].every(Number.isFinite), 'finite');
  // 상가 띠 면(가운데,법선)
  const bf = [];
  if (shop) { const P = shop.attributes.position.array, N = shop.attributes.normal.array; for (let v = 0; v + 3 < P.length / 3; v += 4) bf.push([(P[v * 3] + P[v * 3 + 3]) / 2, (P[v * 3 + 2] + P[v * 3 + 5]) / 2, N[v * 3], N[v * 3 + 2]]); }
  // 대상 변 목록
  const edges = [];
  for (const b of c.coll) {
    if (!sp.isBldg(b) || (b.k !== 2 && b.k !== 3) || b.top < 2.8 || b.top > 8.5 || !(b.pts?.length >= 6)) continue;
    const P = b.pts, n = P.length >> 1;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, ax = P[i * 2], az = P[i * 2 + 1], dx = P[j * 2] - ax, dz = P[j * 2 + 1] - az, l = Math.hypot(dx, dz);
      if (l >= 4) edges.push({ b, ax, az, ux: dx / l, uz: dz / l, l });
    }
  }
  const box2 = it => { const cy = Math.cos(it.yaw), sy = Math.sin(it.yaw), hx = Math.abs(it.s[0]) / 2, hz = it.s[2] * Math.cos(it.p || 0) / 2; return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, q]) => [it.x + cy * p * hx + sy * q * hz, it.z - sy * p * hx + cy * q * hz]); };
  let frames = 0, boards = 0;
  for (const it of out) {
    // 1. 대상 변 앞 1.3m 안
    // 모서리 0.8m 안 세로 간판은 이웃 건물 변과도 가까워 후보 변이 여럿일 수 있음
    const E = edges.filter(e => { const dx = it.x - e.ax, dz = it.z - e.az, a = dx * e.ux + dz * e.uz, d = Math.abs(dx * e.uz - dz * e.ux); return a > -0.5 && a < e.l + 0.5 && d < 1.3; }), e = E[0], own = new Set(E.map(e => e.b));
    assert.ok(e, `${c.label}: item near a target building edge`);
    if (it.t === 0) {
      for (const [x, z] of box2(it)) assert.ok(!c.coll.some(o => !own.has(o) && sp.isBldg(o) && o.top > it.y - it.s[1] / 2 && sp.pip(x, z, o.pts)), `${c.label}: box corner inside another building`);
      if (it.p) for (const [x, z] of box2(it)) assert.ok(!ctx.rd(x, z, -0.3, 5, 0, 1), `${c.label}: awning or board over the carriageway`);
    } else if (it.t === 2) {
      assert.ok(it.seed >= 0 && it.seed < 32 && Number.isInteger(it.bay), 'window number of the shop shader');
      if (it.ph !== 1) {
        frames++;
        // 그 면 앞에 큰길, 같은 면에 상가 띠 없음
        const nx = Math.sin(it.yaw), nz = Math.cos(it.yaw);
        const mx = e.ax + e.ux * e.l / 2, mz = e.az + e.uz * e.l / 2; // 판정은 변 가운데에서(모듈과 같음)
        assert.ok([1.5, 3, 4.5, 6].some(d => ctx.rd(mx + nx * d, mz + nz * d, 0.01, 4, 1, 1)), `${c.label}: shop front faces a main street`);
        assert.ok(!bf.some(([x, z, fx, fz]) => fx * nx + fz * nz > 0.9 && Math.abs((x - it.x) * nx + (z - it.z) * nz) < 0.6 && Math.hypot(x - it.x, z - it.z) < 2.5), `${c.label}: no worker shop band on the same face`);
      }
    } else {
      assert.ok(it.g >= 0 && it.g < NW && it.s[0] > 0 && it.s[1] >= 0.5, 'trade word and room for a board');
      boards++;
      // 간판은 가게 앞 면 위(같은 칸)
      assert.ok(out.some(q => q.t === 2 && Math.hypot(q.x - it.x, q.z - it.z) < 0.03 && it.y > q.y && it.y + it.s[1] / 2 < q.y + q.s[1] / 2 + 1e-6), `${c.label}: board on its shop front`);
    }
  }
  assert.ok(c.shops.length >= 20 && c.shop, `${c.label}: registered shops open real shop fronts`);
  total += frames;
  stats[c.label] = `shops ${frames} awnings ${out.filter(it => it.p).length} boards ${boards}`;
}

assert.ok(total > 0, 'a few guessed shop fronts stay on the main streets');

// 4. 가게 앞 면의 속성: 셰이더가 읽는 칸 번호, 씨앗, 칸 폭. 셔터 칸은 늘 닫히고 유리 칸은 밤에도 열린 번호
{
  const A = TF.roomArrays([{ x: 10, y: 2, z: 20, yaw: Math.PI / 2, s: [4, 3, 0], bay: 7, seed: 3, v1: 1 }]);
  assert.deepEqual([...A.pos].map(v => +v.toFixed(3)), [10, 0.5, 22, 10, 0.5, 18, 10, 3.5, 18, 10, 3.5, 22]);
  assert.deepEqual([...A.uv], [7, 8 * 512 + 16, 8, 8 * 512 + 16, 8, 8 * 512 + 17, 7, 8 * 512 + 17]);
  assert.ok(Math.abs(A.norm[1] - 4 / 500) < 1e-6 && A.norm[0] === 1 && A.col[0] === -8 && A.col[1] === 15);
  for (let seed = 0; seed < 32; seed++) for (let bay = 0; bay < 40; bay++) {
    assert.ok(sample(seed, bayFor(seed, bay, true), 29) < 0.05);
    const o = bayFor(seed, bay, false); assert.ok(sample(seed, o, 29) >= 0.25 && sample(seed, o, 0) <= 0.7);
  }
}

// 5. 런타임(김제)
async function runtime(chunks) {
  const { c, coll, ctx } = ctxs[0], cx = c.tx * 500, cz = c.tz * 500;
  const shopMat = new THREE.MeshBasicMaterial(), grp = new THREE.Group();
  if (ctx.shop) { grp.add(new THREE.Mesh(ctx.shop, shopMat)); ctx.shop.computeBoundingSphere(); }
  shopMat.emissiveIntensity = 0.04;
  const streamer = { root: { children: [grp] }, mats: { shop: shopMat }, committedCount: 1, hasTerrainAt: () => true, *roadWaysAround(x, z, r) { if (x - r < cx + 500 && x + r > cx && z - r < cz + 500 && z + r > cz) yield* c.roadSegs; } };
  globalThis.document = mockDoc();
  drawn.length = 0;
  const scene = new THREE.Scene(), layer = TF.create({ scene, streamer, coll, isLowSpec: () => false, heightAt: () => 0, manifest: { chunks } });
  delete globalThis.document;
  const before = scene.onBeforeRender;
  layer.mesh.onBeforeRender(); // finish warm-up before placing the first shops
  const words = drawn.map(d => d[0]);
  const p = { x: cx + 250, y: 0, z: cz + 250 };
  for (let f = 0; f < 3000 && (f < 5 || layer.busy || (!layer.items.length && f < 400)); f++) { layer.update(1 / 60, p); await new Promise(r => setImmediate(r)); }
  const counts = () => [layer.mesh.count, (scene.getObjectByName('town-fronts-rooms')?.geometry.index.count || 0) / 6];
  assert.ok(scene.children.length <= 2, 'at most two meshes');
  assert.equal(places.near(p.x, p.z, 600).length, layer.items.filter(it => it.t === 1).length, 'places for the boards handed over');
  const prefix = () => {
    const m = layer.mesh;
    if (m.count) for (const a of [m.instanceMatrix, m.instanceColor])
      assert.deepEqual(a.updateRanges, m.count < a.count ? [{ start: 0, count: m.count * a.itemSize }] : []);
  };
  prefix();
  const day = counts(), dayGlass = layer.items.filter(it => it.ph === 2).length;
  shopMat.emissiveIntensity = 1.15; layer.update(1 / 60, p);
  prefix();
  const night = counts(), nightShut = layer.items.filter(it => it.ph === 1).length;
  if (night[0]) assert.notEqual(scene.onBeforeRender, before, 'shop boxes use view culling');
  else assert.equal(scene.onBeforeRender, before, 'no hook for an empty district');
  layer.dispose();
  assert.equal(scene.onBeforeRender, before, 'remove the shop view hook');
  assert.equal(scene.children.length, 0, 'dispose');
  assert.equal(places.near(p.x, p.z, 600).length, 0, 'places taken back');
  return { day, night, dayGlass, nightShut, words };
}
const rk = await runtime({});
assert.ok(rk.day[0] > 0 && rk.day[1] > 0, `regional drawn ${rk.day}`);
assert.equal(rk.day[0], rk.night[0], 'frames and awnings by day and night');
assert.equal(rk.day[1] - rk.dayGlass, rk.night[1] - rk.nightShut, 'day glass swapped for night shutters');
assert.equal(rk.words.length, 0, 'no letters of its own');
const rs = await runtime({ [`${built[0].tx},${built[0].tz}`]: { tx: built[0].tx, tz: built[0].tz } });
assert.equal(rs.day[0] + rs.day[1], 0, 'Seoul-listed chunk: none');
// 번들 URL 적재
{
  const warn = console.warn, loadFailures = [];
  gradientStops = 0;
  console.warn = (...args) => {
    if (args[0] === '[props]' && ['boards', 'hill-cover.js'].includes(args[1])) loadFailures.push(args.slice(1));
    warn(...args);
  };
  globalThis.document = mockDoc(pathToFileURL(path.resolve('public') + '/').href);
  try {
    const { createAllStreetProps } = await import('../src/street-props-bundle.js');
    const { c, coll } = ctxs[0], cx = c.tx * 500, cz = c.tz * 500;
    const streamer = { root: { children: [] }, mats: { shop: new THREE.MeshBasicMaterial(), road: new THREE.MeshBasicMaterial() }, committedCount: 1, hasTerrainAt: () => true, *roadWaysAround(x, z, r) { if (x - r < cx + 500 && x + r > cx && z - r < cz + 500 && z + r > cz) yield* c.roadSegs; } };
    const game = {}, scene = new THREE.Scene(), all = createAllStreetProps({ scene, streamer, coll, isLowSpec: () => false, heightAt: () => 0, manifest }, game);
    const m = game.boards.life.life, p = { x: cx + 250, y: 0, z: cz + 250 };
    for (let f = 0; f < 4000 && !m.items.length; f++) { for (const a of all) a.update(1 / 60, p); await new Promise(r => setImmediate(r)); }
    assert.ok(m.items.length > 0, 'town-fronts.js loaded from public/props through the bundle');
    assert.ok(gradientStops > 0, 'bundle drew gradient textures');
    assert.deepEqual(loadFailures, [], 'street layers must not silently drop textures');
    all.forEach(a => a.dispose());
  } finally { console.warn = warn; delete globalThis.document; }
}
console.log(`[PASS] regional-town-fronts ${JSON.stringify(stats)} | runtime gimje day ${rk.day.join('/')} night ${rk.night.join('/')}`);
