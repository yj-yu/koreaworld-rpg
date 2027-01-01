// BLDG 메인 스레드 소품 경로 스모크 회귀, 어떤 node 테스트도 로드하지 않던 모듈(A5ch 1번 목록)을 가짜 건물,가짜 streamer로 한 번씩 실행
//   ① 배치 함수 직접 호출: rooftop(placeRooftop,placeRooftopSteps),civic,wall-units,projecting-signs,alley-pots,sidewalk-boards,apt-numbers,street-poles
//      → throw 없음, 배열 비어 있지 않음, 좌표(x*y,z)가 모두 유한수(NaN 배치도 잡음)
//   ② 런타임 생성 층(A5ch 3번 '높음'): street-props-bundle의 createAllStreetProps로 8개 create* + build*Geometry를 가짜 scene,streamer,collider 위에서
//      update 프레임을 돌려 각 레이어 items가 채워지는지, dispose가 throw 없이 끝나는지
// ③ src/props/rooftop-props.js 입면 소품(현관 17,대문 6,차양 5,캐노피 4,편의점 18, C81b~C96 깊이 탐침,경사 보정,상가 띠 판정)을
//      mock streamer(root 없음 / root,mats.shop 있음) 두 가지로 update → throw 없음, 슬롯마다 배치 > 0, 행렬,장애물 좌표 유한수
//   A5cf-1(A42 rnd 재수출이 rooftop-props.js 안 바인딩을 만들지 않던 오류, 1471db90)은 ①의 rooftop에서 ReferenceError로 실패한다.
//   런타임 코드는 건드리지 않음(테스트만). 브라우저,WebGL,실제 청크 파일 불필요.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from 'three';
import { encodeChunk } from '../src/chunk-format.js';
import { ChunkCollider } from '../src/streamer.js';
import { WORKER_TABLES } from '../src/worker-tables.js';
globalThis.postMessage = (...a) => globalThis.self?.postMessage(...a); // [6c7b890f] 워커가 전역 postMessage 직접 호출

// ── 가짜 청크(0,0): 큰길 c2, 길 c4, 골목 c5, 세로 골목 c6, 그 옆에 아파트,빌라,상가,학교,교회,공공 건물 ──
const rect = (x, z, w, d) => [x, z, x + w, z, x + w, z + d, x, z + d];
const roads = [
  { c: 2, w: 20, pts: [10, 100, 490, 100] },
  { c: 4, w: 10, pts: [10, 250, 490, 250] },
  { c: 5, w: 6, pts: [10, 400, 490, 400] },
  { c: 6, w: 4, pts: [250, 110, 250, 390] },
];
const buildings = [
  // 큰길(z = 100) 북쪽 상가(k=3), 상가 띠,돌출 간판,입간판,실외기
  ...[20, 45, 70, 95, 120].map(x => ({ h: 14, k: 3, flags: 0, pts: rect(x, 113, 20, 14) })),
  // 큰길 남쪽 아파트 판상(k=1), 남향,북향 장변(캐노피,주차선,단지 놀이터,동 번호)
  { h: 45, k: 1, flags: 0, pts: rect(150, 40, 60, 14) },
  // 길(z = 250) 남쪽 학교(k=4), 캐노피,담,시계,교문, 운동장은 아래 manifest.playgrounds
  { h: 16, k: 4, flags: 0, pts: rect(300, 200, 70, 18) },
  // 길(z = 250) 북쪽 공공(k=7), 캐노피,게양대, 교회(k=5), 첨탑
  { h: 18, k: 7, flags: 0, pts: rect(300, 262, 40, 20) },
  { h: 12, k: 5, flags: 0, pts: rect(360, 262, 18, 14) },
  // 골목(z = 400),세로 골목 양옆 빌라(k=2), 화분,대야,옥상 소품
  ...[20, 40, 60, 80, 100, 130, 160].map(x => ({ h: 10, k: 2, flags: 0, pts: rect(x, 405, 16, 12) })),
  ...[20, 40, 60, 80, 100, 130, 160].map(x => ({ h: 10, k: 2, flags: 0, pts: rect(x, 383, 16, 12) })),
  ...[150, 180, 210, 240, 270].map(z => ({ h: 9, k: 2, flags: 0, pts: rect(254, z, 12, 16) })),
  ...[150, 180, 210, 240].map(z => ({ h: 9, k: 2, flags: 0, pts: rect(232, z, 12, 16) })),
];
const H = () => 0;
// 북촌 범위(rooftop-props inBuk: x −1200~1700, z −2500~−450) 청크(0,−2)의 낮은 다세대(h < 8), 한옥 대문(slot 6) 경로
const bukRoads = [{ c: 5, w: 6, pts: [10, -750, 490, -750] }];
// 입면 소품 청크(1,0): 길에서 8m 물러선 중층(h 14, 캐노피 4,차양 5),고층(h 40, 길 c4 옆 줄에서 캐노피 4,편의점 18), x마다 해시(hv)가 달라 슬롯이 갈림
const facRoads = [{ c: 2, w: 20, pts: [510, 100, 990, 100] }, { c: 4, w: 10, pts: [510, 300, 990, 300] }];
const facBuildings = [520, 555, 590, 625, 660, 695, 730, 765, 800, 835, 870, 905, 940].flatMap((x, i) => [{ h: 14, k: 3, flags: 0, pts: rect(x, 118, 30, 16) }, { h: 40, k: 1, flags: 0, pts: rect(x + (i % 3) * 2, 175, 30, 16) }, { h: [12, 22, 40][i % 3], k: 3, flags: 0, pts: rect(x, 313, 30, 14) }]);
const bukBuildings = [20, 40, 60, 80, 100, 120, 140, 160, 180, 200].flatMap(x => [{ h: 6, k: 2, flags: 0, pts: rect(x, -743, 16, 12) }, { h: 7, k: 2, flags: 0, pts: rect(x + 3, -771, 14, 14) }]);

// ── 워커로 청크 빌드(regress-rooftops와 같은 방식) ──
let message, signalReady;
const ready = new Promise(r => { signalReady = r; });
const worker = { location: { href: 'https://example.test/src/chunk-worker.js' }, postMessage(v) { message = v; if (v.type === 'ready') signalReady(); } };
const originalFetch = globalThis.fetch;
globalThis.self = worker;
globalThis.postMessage = (...a) => globalThis.self.postMessage(...a); // 6c7b890f: 워커가 전역 postMessage를 씀(브라우저 워커 전역과 같음), 목은 self로 보냄
globalThis.fetch = async () => ({ json: async () => ({ circles: [] }) });
let built, buk, fac;
try {
  await import('../src/chunk-worker.js');
  worker.onmessage({ data: { type: 'init', grid: { x0: 0, z0: 0, nx: 2, nz: 2, cell: 500 }, tables: WORKER_TABLES } });
  await ready;
  worker.onmessage({ data: { type: 'build', lod: 'near', buffer: encodeChunk(0, 0, buildings, roads) } });
  assert.equal(message.type, 'built', message.message);
  built = message;
  worker.onmessage({ data: { type: 'build', lod: 'near', buffer: encodeChunk(0, -2, bukBuildings, bukRoads) } });
  assert.equal(message.type, 'built', message.message);
  buk = message;
  worker.onmessage({ data: { type: 'build', lod: 'near', buffer: encodeChunk(1, 0, facBuildings, facRoads) } });
  assert.equal(message.type, 'built', message.message);
  fac = message;
} finally {
  delete globalThis.self;
  globalThis.fetch = originalFetch;
}
assert.ok(built.coll?.length && built.roadSegs?.length, 'worker output has colliders and road segments');

// streamer.js makeGeo와 같은 꼴(포장 버퍼 → BufferGeometry)
const makeGeo = p => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(p.norm, 3)); g.setAttribute('color', new THREE.BufferAttribute(p.col, 3)); g.setIndex(new THREE.BufferAttribute(p.idx, 1)); g.computeBoundingSphere(); return g; };
assert.ok(built.shop, 'worker built a shop strip (needed by signs/boards/pots)');
const shopGeo = makeGeo(built.shop), roadGeo = built.road && makeGeo(built.road);

// apt-numbers 아틀라스용 최소 canvas(그리기 호출은 모두 무시)
globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => new Proxy({}, { get: () => () => {}, set: () => true }) }) };

const sp = await import('../src/street-props.js');
const mods = {
  rooftop: await import('../src/rooftop-props.js'), civic: await import('../src/civic-props.js'), units: await import('../src/wall-units.js'),
  signs: await import('../src/projecting-signs.js'), pots: await import('../src/alley-pots.js'), boards: await import('../src/sidewalk-boards.js'),
  apt: await import('../src/apt-numbers.js'), poles: await import('../src/street-poles.js'),
};

// ── ① 배치 함수 직접 호출(공용부 near()와 같은 입력: 이웃 목록,건물 격자,길 색인) ──
const coll = new ChunkCollider();
coll.setChunk('0,0', built.coll);
const own = built.roadSegs, blds = built.coll.filter(b => !b.bx && !b.tank && !b.ledge).flatMap(b => coll.quads(b));
const ctx = {
  tx: 0, tz: 0, own, coll: built.coll, roads: own, blds, bAt: sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]),
  rd: sp.run(sp.roadIndex(own, 9, undefined, 0.3)), shop: shopGeo, H, ter: () => true, rm: roadGeo ? [roadGeo] : [],
  pg: [[335, 160, 0, 30, 1]],
};
const finite = it => [it.x, it.y, it.z].every(Number.isFinite);
const calls = {
  rooftop: () => mods.rooftop.placeRooftop(ctx),
  rooftopSteps: () => sp.run(mods.rooftop.placeRooftopSteps(ctx)),
  civic: () => mods.civic.placeCivic(ctx),
  units: () => mods.units.placeUnits(ctx),
  signs: () => mods.signs.placeSigns(ctx),
  pots: () => sp.run(mods.pots.placePotsSteps(ctx)),
  boards: () => mods.boards.placeBoards(ctx),
  apt: () => mods.apt.placeNumbers(ctx),
  poles: () => mods.poles.placePoles({ roads: own, index: own, heightAt: H, isBlocked: () => false }),
};
const counts = {}, errors = [];
for (const [k, f] of Object.entries(calls)) {
  let v;
  try { v = f(); } catch (e) { errors.push(`${k}: ${e.name}: ${e.message}`); continue; }
  if (!Array.isArray(v) || !v.length) { errors.push(`${k}: empty result`); continue; }
  const bad = v.filter(it => !finite(it)).length;
  if (bad) errors.push(`${k}: ${bad} item(s) with non-finite position`);
  counts[k] = v.length;
}
assert.deepEqual(errors, [], 'placement functions');

// ── ② 런타임 생성 층: 가짜 scene,streamer(root,mats,roadWaysAround,hasTerrainAt),collider로 8개 레이어를 update ──
const { createAllStreetProps, shopLayer } = await import('../src/street-props-bundle.js');
// 실외기 층은 번들 밖(public/props/wall-units.js)이라 document.baseURI = public/ 로 URL 적재까지 함께 봄
const oldDocument = globalThis.document, ctx2d = new Proxy({}, { get: (t, k) => k in t ? t[k] : () => ({ width: 1, data: new Uint8ClampedArray(4), addColorStop() {} }) });
globalThis.document = { baseURI: new URL('../public/', import.meta.url).href, createElement: () => ({ width: 0, height: 0, style: {}, getContext: () => ctx2d }) };
const mats = { shop: new THREE.MeshBasicMaterial(), road: new THREE.MeshBasicMaterial() };
const group = new THREE.Group();
group.add(new THREE.Mesh(shopGeo, mats.shop));
if (roadGeo) group.add(new THREE.Mesh(roadGeo, mats.road));
const streamer = {
  root: { children: [group] }, mats, committedCount: 1,
  hasTerrainAt: () => true,
  *roadWaysAround(x, z, r) { if (x - r < 500 && x + r > 0 && z - r < 500 && z + r > 0) yield* own; },
};
const scene = new THREE.Scene(), game = {};
const street = {
  scene, streamer, coll, isLowSpec: () => false, heightAt: H,
  manifest: { origin: { lat: 0, lon: 0, kx: 111320, kz: 110950 }, zones: [], playgrounds: { '0,0': ctx.pg } },
};
const p = { x: 250, y: 0, z: 250 }, live = {};
// The player can walk while roads are loading. This layer must survive the
// switch to the normal props list, including any open shop doors.
const shopFronts = shopLayer(street);
for (let f = 0; f < 3000 && !scene.userData.shopEntrances; f++) {
  shopFronts.update(1 / 60, p);
  await new Promise(r => setImmediate(r));
}
const entries = scene.userData.shopEntrances;
assert.ok(entries, 'doors publish before the rest of the street');
const layers = createAllStreetProps({ ...street, shopFronts }, game);
assert.equal(layers.length, 8);
assert.ok(shopFronts.mesh && game.boards.life.mesh === shopFronts.mesh, 'reuse the same frontage mesh');
assert.ok(scene.userData.shopEntrances === entries, 'preserve live doors');
// 프레임 사이에 마이크로태스크를 비움, 공용 프레임 예산(F.end)은 queueMicrotask로 풀림(브라우저 프레임과 같은 동작)
for (let f = 0; f < 3000 && layers.some(l => !l.items.length); f++) {
  for (const l of layers) l.update(1 / 60, p);
  await new Promise(r => setImmediate(r));
}
for (const [k, l] of Object.entries(game)) live[k] = l.items.length;
const emptyLayers = Object.entries(live).filter(([, n]) => !n).map(([k]) => k);
assert.deepEqual(emptyLayers, [], 'every runtime layer places items');
for (const l of layers) l.dispose();
assert.equal(scene.children.length, 0, 'dispose removes every mesh');
if (oldDocument) globalThis.document = oldDocument; else delete globalThis.document;

// ── ③ src/props/rooftop-props.js 입면 소품: 가짜 collider(두 청크) + streamer 두 가지(root 없음 / 있음) ──
// 입면 소품 판정은 빌드 단계(scripts/bake-street-props.mjs)로, 판정 코드는 scripts/lib/street-props-place.mjs(옛 런타임 rebuild 그대로)에서 시험, ④ bake put은 런타임에서
const facade = await import('../scripts/lib/street-props-place.mjs'), runtime = await import('../src/props/rooftop-props.js');
// 지면 기복 ±0.25m, C92~C94 경사 보정(6점 최고,최저 바닥)이 평지와 다른 값으로 돌게(워커 청크는 평지로 빌드해 건물 높이 h = 지붕 − 지면이 거의 그대로)
const HS = (x, z) => 0.15 * Math.sin(x / 5) + 0.1 * Math.cos(z / 4);
const SLOTS = { 4: 'building-glass-canopy', 5: 'commercial-awning', 6: 'hanok-gate', 17: 'villa-stair-entry', 18: 'seoul-convenience-front' };
const ways = [...own, ...buk.roadSegs, ...fac.roadSegs];
// streamer.js roadSegsAround와 같은 식(길 → 구간, 등급,상자 거름)
const roadSegsAround = (x, z, maxR = 80, maxCls = 5) => ways.filter(s => s.c <= maxCls).flatMap(s => s.pts.slice(1).map((b, i) => [s.pts[i], b]).filter(([[ax, az], [bx, bz]]) => !(Math.min(ax, bx) > x + maxR || Math.max(ax, bx) < x - maxR || Math.min(az, bz) > z + maxR || Math.max(az, bz) < z - maxR)).map(([[ax, az], [bx, bz]]) => ({ c: s.c, w: s.w, ax, az, bx, bz })));
const fColl = new ChunkCollider();
fColl.setChunk('0,0', built.coll);
fColl.setChunk('0,-2', buk.coll);
fColl.setChunk('1,0', fac.coll);
const fGroup = new THREE.Group();
fGroup.add(new THREE.Mesh(shopGeo, mats.shop));
for (const c of [buk, fac]) if (c.shop) fGroup.add(new THREE.Mesh(makeGeo(c.shop), mats.shop));
const loadFetch = globalThis.fetch;
const rooftopMetaBuf = await readFile(new URL('../public/data/rooftop-props-meta.json', import.meta.url));
globalThis.fetch = async path => path === 'data/rooftop-props-meta.json' ? new Response(rooftopMetaBuf) : path.endsWith('.glb') ? new Response(await readFile(new URL('../public/models/' + path.split('/').at(-1), import.meta.url))) : Response.json([]);
const facadeCounts = {};
try {
  for (const [label, extra] of [['noRoot', {}], ['root', { root: fGroup, mats }]]) {
    const fScene = new THREE.Scene();
    const props = facade.createRooftopProps({
      scene: fScene, coll: fColl, heightAt: HS, isLowSpec: () => false,
      manifest: { origin: { lat: 0, lon: 0, kx: 111320, kz: 110950 }, zones: [] },
      streamer: { committedCount: 1, roadSegsAround, *roadWaysAround(x, z, r) { yield* ways; }, ...extra },
    });
    await props.readyPromise;
    const got = facadeCounts[label] = {};
    for (const p of [{ x: 250, z: 250 }, { x: 110, z: -750 }, { x: 730, z: 200 }]) {
      props.update(1, p, 'day');
      for (const [slot, name] of Object.entries(SLOTS)) {
        const m = fScene.getObjectByName(name);
        assert.ok(m, `${label}: facade mesh ${name} loaded`);
        assert.ok(Array.from(m.instanceMatrix.array.subarray(0, m.count * 16)).every(Number.isFinite), `${label}: finite ${name} matrices`);
        got[slot] = (got[slot] || 0) + m.count;
      }
      assert.ok((fColl.propObstacles || []).every(o => o.pts.every(Number.isFinite) && Number.isFinite(o.top)), `${label}: finite prop obstacles`);
    }
    const missing = Object.keys(SLOTS).filter(k => !got[k]).map(k => SLOTS[k]);
    assert.deepEqual(missing, [], `${label}: every facade slot places at least once`);
    props.dispose();
    assert.equal(fColl.propObstacles, null, `${label}: dispose clears prop obstacles`);
  }
} finally {
  globalThis.fetch = loadFetch;
}

// ── ④ 빌드 단계 배치(chunks/bake.json 행 → rooftop-props FILES 슬롯 put): bake 빈 파일 / 행 있음 / 받기 실패 세 번 돌려
// 행은 부팅 manifest가 아니라 별도 파일(fetch), 실패하면 조용히 무시하고 기존 배치 그대로
//   기존 슬롯 행렬,장애물 그대로(bake는 rebuild 끝에 덧붙음), 반경 400m 안 행만, 행렬 = RotationY(yaw),Scale,위치(행 값), 장애물 슬롯(11 소화전)은 장애물도 추가
// 런타임은 행 있는 1km 타일 키 목록(chunks/bake-tiles.json) → 400m가 걸치는 타일 bake_{tx}_{tz}.json만 받음(비동기, 도착 뒤 update 한 번 더). 아래 픽스처가 bakeRows를 타일로 나눠 줌
// 4번째 행: 받은 타일(0_0) 안이지만 400m 밖(650m), 반경 판정이 타일 안에서도 도는지
const bakeRows = [[14, 260, 1.5, 240, 0.5, 2, 1, 3], [11, 255, 0.2, 245, -1.2], [14, 1300, 0, 240, 0], [14, 900, 0, 240, 0]];
const tileOf = r => Math.floor(r[1] / 1e3) + '_' + Math.floor(r[3] / 1e3);
const bakeRun = async bake => {
  globalThis.fetch = async path => { if (path === 'data/rooftop-props-meta.json') return new Response(rooftopMetaBuf); if (path.endsWith('.glb')) return new Response(await readFile(new URL('../public/models/' + path.split('/').at(-1), import.meta.url))); const t = path.match(/bake_(-?\d+_-?\d+)\.json$/); if (t && bake === 'fail') throw new Error('offline'); return Response.json(path.endsWith('bake-tiles.json') ? (bake === 'fail' ? ['0_0'] : [...new Set((bake || []).map(tileOf))]) : t && bake ? bake.filter(r => tileOf(r) === t[1]) : []); };
  const bScene = new THREE.Scene(), props = runtime.createRooftopProps({
    scene: bScene, coll: fColl, heightAt: HS, isLowSpec: () => false,
    manifest: { origin: { lat: 0, lon: 0, kx: 111320, kz: 110950 }, zones: [], bake: { '0,0': bakeRows } }, // 예전 manifest.bake 키는 런타임이 읽지 않음(남아 있어도 그리지 않아야)
    streamer: { committedCount: 1, roadSegsAround, *roadWaysAround(x, z, r) { yield* ways; }, root: fGroup, mats },
  });
  await props.readyPromise;
  props.update(1, { x: 250, z: 250 }, 'day');
  await new Promise(r => setTimeout(r, 20)); props.update(1, { x: 250, z: 250 }, 'day'); // 타일 도착 뒤 다시 rebuild
  const snap = { mats: Object.fromEntries(bScene.children.filter(m => m.isInstancedMesh).map(m => [m.name, Array.from(m.instanceMatrix.array.subarray(0, m.count * 16))])), obs: JSON.stringify(fColl.propObstacles) };
  props.dispose();
  return snap;
};
let bakeInfo;
try {
  const warn = console.warn; console.warn = () => {};
  const a = await bakeRun(null), b = await bakeRun(bakeRows), f = await bakeRun('fail'), m4 = new THREE.Matrix4();
  console.warn = warn;
  assert.deepEqual(f, a, 'A50,A51: bake tile fetch failure is ignored (same as empty, existing placements and obstacles unchanged)');
  const want = r => Array.from(m4.makeRotationY(r[4]).scale(new THREE.Vector3(r[5] ?? 1, r[6] ?? 1, r[7] ?? 1)).setPosition(r[1], r[2], r[3]).elements, v => Math.fround(v));
  // The hydrant stands on the pavement of this scene (y 0), not at its baked height.
  for (const [name, arr] of Object.entries(a.mats)) {
    const extra = { 'park-pavilion': [bakeRows[0]], 'seoul-hydrant': [bakeRows[1].with(2, 0)] }[name] || [];
    assert.deepEqual(b.mats[name].slice(0, arr.length), arr, `A48: bake keeps existing ${name} matrices`);
    assert.equal(b.mats[name].length, arr.length + extra.length * 16, `A48: ${name} gets exactly the in-radius bake rows (400m 밖 행 제외)`);
    extra.forEach((r, i) => assert.deepEqual(b.mats[name].slice(arr.length + i * 16, arr.length + i * 16 + 16), want(r), `A48: ${name} bake matrix = row`));
  }
  const oa = JSON.parse(a.obs) || [], ob = JSON.parse(b.obs) || [];
  assert.deepEqual(ob.slice(0, oa.length), oa, 'A48: bake keeps existing prop obstacles');
  assert.ok(ob.length > oa.length && Math.hypot(ob.at(-1).x0 - 255, ob.at(-1).z0 - 245) < 2, 'A48: obstacle slot (hydrant) bake row adds its obstacle');
  bakeInfo = { pavilion: (b.mats['park-pavilion'].length - a.mats['park-pavilion'].length) / 16, hydrant: (b.mats['seoul-hydrant'].length - a.mats['seoul-hydrant'].length) / 16, obstacles: ob.length - oa.length };
} finally {
  globalThis.fetch = loadFetch;
}

console.log('[PASS] B83 BLDG prop paths, ', JSON.stringify(counts), '| layers', JSON.stringify(live), '| B84 facade', JSON.stringify(facadeCounts), '| A48 bake', JSON.stringify(bakeInfo));
