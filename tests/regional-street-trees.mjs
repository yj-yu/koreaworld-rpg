// 지방 간선 가로수 수종 지역별 추정(public/props/regional-trees.js) 검사 (node tests/regional-street-trees.mjs)
//  해운대(바닷가), 동성로와 수성구청, 달서구청(대구), 충장로(광주), 제주시 3×3 워커 짓기 + 실제 가로수 배치(src/props/sidewalk-props-placement.js, streamer와 같은 realTrees 규칙: 건물 25동 넘는 지방 청크 = 추정 -1)
//  1. 지금 모습: 지방 추정 나무는 은행 / 느티만(침엽 0), 바꾼 뒤에도 자리,수,높이 해시,회전,등급은 그대로(수종 k와 높이 h만)
//  2. 해운대 = 바닷가(개관 바다 칸 2.5 km 안 + 지형 물 칸 0.6 km 안), 침엽 ≥ 40%. 대구 = 실측 은행 22 % 둘레(8 ~ 36 %), 침엽 10 % 아래. 광주 은행 ≥ 30%. 제주 은행 ≤ 15%, 활엽 ≥ 50%
//     같은 길 같은 쪽 이웃 나무(25 m 안, 같은 등급) 90% 이상 같은 수종. 높이 = 침엽 7.5 + r × 2.2, 그 밖 8.8 + r × 2.2(r 그대로)
//     서울 청크(manifest에 있음) 나무는 그대로. 생성기 판(steps) = 한 번에 판. 결정적
//  3. 런타임: streamer treePlacer 게터가 있음(src/streamer.js), create가 감싸 넣고, 다른 것이 원래 함수를 다시 넣으면 다시 감싸고, dispose는 원래 함수로 돌림,
//     번들 URL 적재 streetPoles.life.life.life.life.life 뒤 treePlacer가 감싼 함수, 다리 세부 경로 그대로
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import * as THREE from 'three';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ChunkCollider } from '../src/streamer.js';
import { ROOF_PALETTE, CHUNK_SIZE } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { decodeTerrainTile, TERRAIN_TILE_SIZE } from '../src/chunk-decode.js';
import { placeBoulevardTrees } from '../src/props/sidewalk-props-placement.js';

const sp = await import('../src/street-props.js');
const RT = (await import('../public/props/regional-trees.js')).make({ THREE, hash: sp.hash });
const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const O = manifest.origin, toXZ = (lat, lon) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz];
const SITES = [['haeundae', 35.1631, 129.1636], ['daegu', 35.8694, 128.596], ['suseong', 35.8582, 128.6306], ['dalseo', 35.8299, 128.5327], ['gwangju', 35.1479, 126.917], ['jeju', 33.4996, 126.5312]].map(([id, la, lo]) => {
  const [x, z] = toXZ(la, lo);
  return { id, x, z, TX: Math.floor(x / CHUNK_SIZE), TZ: Math.floor(z / CHUNK_SIZE), raws: [] };
});
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const origFetch = globalThis.fetch;
let kr;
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
  kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
  await kr.readyP;
  for (const st of SITES) for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { assert.ok(!manifest.chunks[`${st.TX + dx},${st.TZ + dz}`]); st.raws.push({ tx: st.TX + dx, tz: st.TZ + dz, buf: (await kr.buildChunk(st.TX + dx, st.TZ + dz)).raw }); }
  // 지형 타일(물 칸 coverAt): 가운데 청크 ±2 청크(길 가운데 점 + 0.6 km)
  for (const st of SITES) {
    const T0 = Math.floor((st.TX - 2) * CHUNK_SIZE / TERRAIN_TILE_SIZE), T1 = Math.floor((st.TX + 3) * CHUNK_SIZE / TERRAIN_TILE_SIZE), U0 = Math.floor((st.TZ - 2) * CHUNK_SIZE / TERRAIN_TILE_SIZE), U1 = Math.floor((st.TZ + 3) * CHUNK_SIZE / TERRAIN_TILE_SIZE);
    for (let a = T0; a <= T1; a++) for (let b = U0; b <= U1; b++) if (!tiles.has(a + ',' + b)) tiles.set(a + ',' + b, decodeTerrainTile(await kr.buildTerrain(a, b)));
  }
} finally { globalThis.fetch = origFetch; }
assert.ok(kr.regions.length > 100 && kr.macroCoverAt, 'korea regions and overview cover');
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
const tileOf = (x, z) => tiles.get(Math.floor(x / TERRAIN_TILE_SIZE) + ',' + Math.floor(z / TERRAIN_TILE_SIZE));
const coverAt = (x, z) => { const t = tileOf(x, z); if (!t) return 0; const i = Math.round((x - t.x0) / t.cell), j = Math.round((z - t.z0) / t.cell); return t.cover[j * t.n + i]; };
const ctxOf = man => ({ manifest: man, regions: kr.regions, macroCoverAt: kr.macroCoverAt });
const argsOf = st => {
  const roads = st.built.flatMap(c => c.roads), blds = st.built.flatMap(c => c.coll), byC = new Map(st.built.map(c => [`${c.tx},${c.tz}`, c.coll]));
  // streamer startBv와 같은 realTrees: 지방 청크는 건물 25동 넘으면 추정(-1), 아니면 0
  const realTrees = { at: (x, z) => (byC.get(`${Math.floor(x / CHUNK_SIZE)},${Math.floor(z / CHUNK_SIZE)}`)?.length > 25 ? -1 : 0) };
  // 같은 길의 나무는 수종을 공유한다. 한두 길의 선형 변경에 비율이 흔들리지 않도록
  // 네 지역 모두 중심 청크에서 한 청크 길이까지 표본을 모은다 (3×3 범위 안).
  return { roads, blds, cx: (st.TX + 0.5) * CHUNK_SIZE, cz: (st.TZ + 0.5) * CHUNK_SIZE, R: CHUNK_SIZE, heightAt: () => 0, coverAt, pointInPoly: sp.pip, realTrees };
};
const share = (L, k) => L.filter(t => t.k === k).length / (L.length || 1);
const res = {};
for (const st of SITES) {
  const args = argsOf(st), before = placeBoulevardTrees(args);
  // 1
  assert.ok(before.length >= 40, `${st.id}: estimated street trees placed (${before.length})`);
  assert.ok(before.every(t => t.k === 0 || t.k === 1), 'today: ginkgo and zelkova only');
  const after = RT.remap(before, args, ctxOf(manifest)), stt = { ...RT.remap.last };
  assert.equal(after.length, before.length);
  after.forEach((t, i) => {
    const b = before[i];
    for (const f of ['x', 'y', 'z', 'c', 'rot']) assert.equal(t[f], b[f], 'only species and height change');
    const r0 = b.h - 8.8;
    assert.ok(Math.abs(t.h - ((t.k === 2 ? 7.5 : 8.8) + r0)) < 1e-9, 'height = base by species + same hash');
  });
  assert.deepEqual(RT.remap(before, args, ctxOf(manifest)), after, 'deterministic');
  // 생성기 판
  const w = RT.wrap(placeBoulevardTrees, ctxOf(manifest)), g = w.steps(args);
  let r; while (!(r = g.next()).done);
  assert.deepEqual(r.value, after, 'steps = sync');
  assert.deepEqual(w(args), after, 'wrapper = remap');
  // 서울 청크면 그대로
  const seoulMan = { ...manifest, chunks: { ...manifest.chunks, ...Object.fromEntries(st.built.map(c => [`${c.tx},${c.tz}`, { tx: c.tx, tz: c.tz }])) } };
  assert.deepEqual(RT.remap(before, args, ctxOf(seoulMan)), before, 'Seoul-listed chunks unchanged');
  // 같은 줄 이웃
  let same = 0, pairs = 0;
  for (let i = 0; i < after.length; i++) for (let j = i + 1; j < after.length; j++) {
    const a = after[i], b = after[j];
    if (a.c !== b.c || Math.hypot(a.x - b.x, a.z - b.z) > 25) continue;
    pairs++; if (a.k === b.k) same++;
  }
  assert.ok(pairs < 5 || same / pairs >= 0.9, `${st.id}: rows keep one species (${same}/${pairs})`);
  res[st.id] = { n: after.length, g: share(after, 0), b: share(after, 1), p: share(after, 2), coast: stt.coast, roads: stt.roads, changed: stt.changed };
}
// 2
assert.ok(res.haeundae.coast > 0 && res.haeundae.p >= 0.4, `Haeundae coastal pines ${JSON.stringify(res.haeundae)}`);
// 대구시 가로수 자료(116,628그루)는 은행 22 %, 침엽 2 %. 길마다 한 수종이라 한 자리(길 40개)로는 크게 흔들려 세 곳을 합쳐 잰다
const DG = [res.daegu, res.suseong, res.dalseo], pooled = k => DG.reduce((a, q) => a + q[k] * q.n, 0) / DG.reduce((a, q) => a + q.n, 0);
console.log(`[info] Daegu ginkgo ${(pooled('g') * 100).toFixed(1)} %, conifer ${(pooled('p') * 100).toFixed(1)} %`);
assert.ok(pooled('g') >= 0.08 && pooled('g') <= 0.36 && pooled('p') <= 0.1, `Daegu ${JSON.stringify(DG)}`);
assert.ok(res.gwangju.g >= 0.3, `Gwangju ${JSON.stringify(res.gwangju)}`);
assert.ok(res.jeju.g <= 0.15 && res.jeju.b >= 0.5, `Jeju ${JSON.stringify(res.jeju)}`);
// 3
assert.ok(/get treePlacer\(\) \{ return bvFn; \}/.test(fs.readFileSync('src/streamer.js', 'utf8')), 'streamer exposes treePlacer');
const fakeStreamer = () => { let fn = placeBoulevardTrees, n = 0; return { get treePlacer() { return fn; }, setTreePlacer(f) { fn = f; n++; }, get sets() { return n; }, korea: { regions: kr.regions, macroCoverAt: kr.macroCoverAt } }; };
{
  const fs1 = fakeStreamer(), layer = RT.create({ streamer: fs1, manifest });
  assert.ok(fs1.treePlacer.wrapped === placeBoulevardTrees && typeof fs1.treePlacer.steps === 'function', 'create wraps the placer');
  fs1.setTreePlacer(placeBoulevardTrees); layer.update();
  assert.ok(fs1.treePlacer.wrapped === placeBoulevardTrees, 're-wraps when replaced');
  const w = fs1.treePlacer; layer.update();
  assert.equal(fs1.treePlacer, w, 'no double wrap');
  layer.dispose();
  assert.equal(fs1.treePlacer, placeBoulevardTrees, 'dispose restores');
}
{
  const st = SITES[1], cc = new ChunkCollider();
  for (const c of st.built) cc.setChunk(`${c.tx},${c.tz}`, c.coll);
  function* ways(x, z) { const c = st.built.find(c => c.tx === Math.floor(x / CHUNK_SIZE) && c.tz === Math.floor(z / CHUNK_SIZE)); if (c) yield* c.roads; }
  const fs2 = Object.assign(fakeStreamer(), {});
  const streamer = { root: { children: [] }, mats: { shop: new THREE.MeshBasicMaterial(), road: new THREE.MeshBasicMaterial() }, committedCount: 1, hasTerrainAt: () => true, roadWaysAround: ways, get treePlacer() { return fs2.treePlacer; }, setTreePlacer: f => fs2.setTreePlacer(f), korea: { regions: kr.regions, macroCoverAt: kr.macroCoverAt, buildChunk: async () => ({ signs: [] }) } };
  globalThis.document = { baseURI: pathToFileURL(path.resolve('public') + '/').href, createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ data: new Uint8ClampedArray(4), width: 1 }) }), width: 0, height: 0, style: {} }) };
  globalThis.fetch = async url => { const s = String(url); if (s.startsWith('file:') && /\.json$/.test(s)) return { ok: false, json: async () => null }; return origFetch(url); };
  try {
    const { createAllStreetProps } = await import('../src/street-props-bundle.js');
    const scene = new THREE.Scene(), game = {}, layers = createAllStreetProps({ scene, streamer, coll: cc, isLowSpec: () => false, heightAt: () => 0, manifest }, game);
    const p = { x: st.x, y: 0, z: st.z };
    for (let f = 0; f < 3000 && !fs2.treePlacer.wrapped; f++) { for (const a of layers) a.update(1 / 60, p); await new Promise(r => setImmediate(r)); }
    assert.ok(fs2.treePlacer.wrapped === placeBoulevardTrees, 'regional-trees.js loaded through the bundle and wrapped the placer');
    assert.ok(game.streetPoles.life.life.life.life.life && game.streetPoles.life.life.life.life.items !== undefined, 'streetPoles.life.life.life.life.life; bridge details still at .life.life.life.life');
    for (const a of layers) a.dispose();
    assert.equal(fs2.treePlacer, placeBoulevardTrees, 'bundle dispose restores the placer');
  } finally { delete globalThis.document; globalThis.fetch = origFetch; }
}
const f = v => (v * 100).toFixed(0) + '%';
console.log(`[PASS] regional-street-trees | ${Object.entries(res).map(([k, r]) => `${k}: ${r.n} trees, ginkgo ${f(r.g)} broadleaf ${f(r.b)} pine ${f(r.p)} (coastal roads ${r.coast}/${r.roads})`).join(' | ')}`);
