import { WORKER_TABLES } from '../src/worker-tables.js';
// R05 공원 조경 소품 회귀 테스트 — 공원 내부 한정 · 산책로/차도/건물 침범 0건 · 지형 밀착 · 수간 회피 · Draw Call 3 · TOD · dispose
// 사용: node tests/park-props.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Scene } from 'three';
import { segD } from '../src/props/streetlight-placement.js';
import {
  localParks, parkIndex, placeParkProps, proceduralTrunks, FOOT, PAVILION_HALF,
} from '../src/props/park-props-placement.js';
import { createParkProps } from '../src/props/park-props.js';
import { buildMaterial } from '../src/props/sidewalk-props.js';
import { CHUNK_SIZE } from '../src/chunk-format.js';
globalThis.postMessage = (...a) => globalThis.self?.postMessage(...a); // [6c7b890f] 워커가 전역 postMessage 직접 호출

const PARK_JSON = JSON.parse(fs.readFileSync('public/data/seoul-park-boundaries.json', 'utf8'));
const SEOUL_PARKS = PARK_JSON.parks;
assert.match(PARK_JSON.license, /ODbL/);

const KINDS = ['lamps', 'benches', 'signs', 'pavilions'];
// 로컬 발자국 → 월드 (makeRotationY(yaw): +X → (cos, −sin), +Z → (sin, cos))
const propFootprint = (kind, p) => FOOT[kind].map(([u, v]) => [
  p.x + Math.cos(p.yaw) * u + Math.sin(p.yaw) * v, p.z - Math.sin(p.yaw) * u + Math.cos(p.yaw) * v,
]);
const segsOf = roads => roads.filter(r => r.c <= 7).flatMap(r => r.pts.slice(1).map((b, i) => ({ w: r.w, ax: r.pts[i][0], az: r.pts[i][1], bx: b[0], bz: b[1] })));

// 데이터: 6대 공원 외곽선(OSM) 존재 · 구별 고유
assert.deepEqual(SEOUL_PARKS.map(p => p.id).sort(), ['boramae', 'childrens-grand', 'dream-forest', 'olympic', 'seoul-forest', 'yeouido']);
for (const p of SEOUL_PARKS) {
  assert.match(p.osm, /^(way|relation)\/\d+$/);
  for (const r of p.rings) assert.ok(r.length >= 8 && r.every(([la, lo]) => la > 37.4 && la < 37.7 && lo > 126.8 && lo < 127.2), `${p.id} ring`);
}

// 합성: 300×300 공원 사각형 안 동서 보행로(c6) + 남북 산책로(c7) 교차 + 공원 밖 산책로 + 관통 차도
const slope = (x, z) => 20 + 0.01 * x - 0.008 * z;
const square = [{ id: 'sq', name: '합성공원', rings: [Float64Array.from([-150, -150, 150, -150, 150, 150, -150, 150])], x0: -150, z0: -150, x1: 150, z1: 150 }];
const walk = { c: 6, w: 2.4, pts: [[-140, 0], [0, 0], [140, 0]] };
const trail = { c: 7, w: 1.6, pts: [[0, -140], [0, 0]] };
const trail2 = { c: 7, w: 1.6, pts: [[0, 0], [0, 140]] };
const outside = { c: 7, w: 1.6, pts: [[200, -100], [200, 100]] };
const service = { c: 5, w: 4, pts: [[-150, 90], [150, 90]] };
const roads = [walk, trail, trail2, outside, service];
const base = { roads, parks: square, cx: 0, cz: 0, R: 400, heightAt: slope, coverAt: () => 2 };
const got = placeParkProps(base);
for (const k of KINDS) assert.ok(got[k].length > 0, `${k} placed: ${got[k].length}`);
const inPark = parkIndex(square);
const synth = segsOf(roads);
for (const k of KINDS) for (const p of got[k]) {
  const foot = propFootprint(k, p);
  for (const [x, z] of foot) {
    assert.equal(inPark(x, z), 'sq', `${k} outside park at ${x},${z}`);
    for (const s of synth) assert.ok(segD(x, z, s)[0] >= s.w / 2, `${k} on path/road at ${p.x},${p.z}`);
  }
  // 지형 밀착: 기준점 = 발자국 최저 지반
  const ys = foot.map(([x, z]) => slope(x, z));
  assert.ok(Math.abs(p.y - Math.min(...ys)) < 1e-9, `${k} ground snap`);
  assert.ok(Math.max(...ys) - p.y <= (k === 'pavilions' ? 0.35 : 0.15) + 1e-9, `${k} grade`);
  // 정면(+Z) 이 가장 가까운 산책로를 향함
  const fx = p.x + Math.sin(p.yaw) * 0.5, fz = p.z + Math.cos(p.yaw) * 0.5;
  const dist = (x, z) => Math.min(...segsOf([walk, trail, trail2]).map(s => segD(x, z, s)[0]));
  assert.ok(dist(fx, fz) < dist(p.x, p.z), `${k} faces the path`);
}
assert.ok(got.lamps.every(p => Math.abs(p.x - 200) > 10), 'no props on paths outside the park');
// 교차점(3갈래)에 안내판
assert.ok(got.signs.some(p => Math.hypot(p.x, p.z) < 6), 'junction sign');
// 소품끼리 겹치지 않음
const all = KINDS.flatMap(k => got[k].map(p => ({ k, p })));
for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
  const a = all[i], b = all[j];
  const min = a.k === 'pavilions' || b.k === 'pavilions' ? 3 : 0.5;
  assert.ok(Math.hypot(a.p.x - b.p.x, a.p.z - b.p.z) > min, `${a.k}/${b.k} overlap`);
}
assert.deepEqual(placeParkProps(base), got, 'deterministic');
assert.equal(KINDS.reduce((n, k) => n + placeParkProps({ ...base, coverAt: () => 3 })[k].length, 0), 0, 'water blocks');
assert.equal(KINDS.reduce((n, k) => n + placeParkProps({ ...base, isBlocked: () => true })[k].length, 0), 0, 'buildings block');
assert.equal(KINDS.reduce((n, k) => n + placeParkProps({ ...base, parks: [] })[k].length, 0), 0, 'parks only');
// 절차 수목 수간 회피(chunk-worker 해시 재현)
const grid = { x0: -1000, z0: -1000, cell: 10 };
const trunks = proceduralTrunks(grid, () => 1);
const treed = placeParkProps({ ...base, treeAt: trunks });
for (const p of treed.pavilions) assert.ok(!trunks(p.x, p.z, PAVILION_HALF * 1.5), 'pavilion clears trunks');
for (const p of treed.benches) assert.ok(!trunks(p.x, p.z, 1.2), 'bench clears trunks');
// 가로등 폴 회피
const avoid = got.lamps.slice(0, 4).map(p => ({ x: p.x, z: p.z, r: 0.3 }));
const avoided = placeParkProps({ ...base, avoid });
for (const a of avoid) for (const k of KINDS) for (const p of avoided[k]) {
  for (const [x, z] of propFootprint(k, p)) assert.ok(Math.hypot(x - a.x, z - a.z) >= a.r, `${k} hits avoided pole`);
}
console.log(`[PASS] R05 park props synthetic: ${KINDS.map(k => `${k} ${got[k].length}`).join(' · ')}, 공원 외부·산책로/차도 침범 0건, 지형 밀착·수간 회피 OK`);

// 렌더 모듈: Draw Call 3, 인스턴스 타입 분기, 공원 밖 0개, TOD, dispose 1회
{
  const scene = new Scene();
  let lowSpec = false;
  // 합성 공원을 여의도공원 위치로 옮겨 실제 SEOUL_PARKS 경계 안에서 검증
  const manifest = { origin: { lat: 37.5665, lon: 126.978, kx: 88237.38064104556, kz: 110950 } };
  const yeouido = localParks(SEOUL_PARKS, manifest.origin).find(p => p.id === 'yeouido');
  const ox = (yeouido.x0 + yeouido.x1) / 2, oz = (yeouido.z0 + yeouido.z1) / 2;
  const shift = r => ({ ...r, pts: r.pts.map(([x, z]) => [x + ox, z + oz]) });
  const props = createParkProps({
    scene, manifest, heightAt: slope, coverAt: () => 2, isLowSpec: () => lowSpec,
    streamer: { hasTerrainAt: () => true, roadWaysAround: () => roads.map(shift), committedCount: 1 },
    coll: { push: () => null }, streetlights: { lamps: [], version: 1 }, parkData: SEOUL_PARKS,
  });
  assert.equal(scene.children.length, 3, 'three InstancedMesh draw calls');
  const sidewalkMaterial = buildMaterial({ value: 0 });
  assert.notEqual(props.lamps.material.customProgramCacheKey(), sidewalkMaterial.customProgramCacheKey());
  assert.equal(props.pavilions.material, props.lamps.material);
  assert.equal(props.furniture.material, props.lamps.material);
  sidewalkMaterial.dispose();
  props.update(1, { x: 0, z: 0 }, 'day');
  assert.ok(KINDS.every(k => props.placed[k].length === 0), 'nothing outside the six parks');
  assert.ok(!props.lamps.visible && !props.pavilions.visible && !props.furniture.visible);
  props.update(1, { x: ox, z: oz }, 'day');
  const pl = props.placed;
  assert.equal(props.pavilions.count, pl.pavilions.length);
  assert.equal(props.lamps.count, pl.lamps.length);
  assert.equal(props.furniture.count, pl.benches.length + pl.signs.length);
  assert.ok(props.lamps.count > 0 && props.furniture.count > 0, 'props inside 여의도공원');
  assert.ok(KINDS.every(k => pl[k].every(p => p.park === 'yeouido')));
  const type = props.furniture.geometry.attributes.aType.array;
  for (let i = 0; i < props.furniture.count; i++) assert.equal(type[i], i < pl.benches.length ? 0 : 1, 'furniture type split');
  assert.equal(props.glow, 0);
  for (let i = 0; i < 10; i++) props.update(1, { x: ox, z: oz }, 'night');
  assert.ok(props.glow > 0.99, 'lamps lit at night');
  for (let i = 0; i < 10; i++) props.update(1, { x: ox, z: oz }, 'day');
  assert.equal(props.glow, 0, 'lamps off by day');
  lowSpec = true;
  props.update(1, { x: ox, z: oz }, 'night');
  assert.ok(props.lamps.count > 0);
  let released = 0;
  const seen = new Set();
  for (const mesh of [props.pavilions, props.lamps, props.furniture]) for (const r of [mesh, mesh.geometry, mesh.material]) {
    if (seen.has(r)) continue;
    seen.add(r);
    r.addEventListener('dispose', () => released++);
  }
  props.dispose();
  props.dispose();
  assert.equal(scene.children.length, 0);
  assert.equal(released, 7, 'three meshes, three geometries and shared material released exactly once');
}

// 실데이터: 6대 공원 전체 Near 청크(OSM ODbL) 산책로·도로·건물 — 공원 외부·리본·건물 침범 0건
{
  const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
  const parks = localParks(SEOUL_PARKS, manifest.origin);
  let built;
  globalThis.self = { postMessage: message => { built = message; } };
  await import('../src/chunk-worker.js');
  self.onmessage({ data: { type: 'init', tables: WORKER_TABLES } });
  const pip = (x, z, f) => {
    let c = false;
    for (let i = 0, n = f.length / 2, j = n - 1; i < n; j = i++) {
      const xi = f[i * 2], zi = f[i * 2 + 1], xj = f[j * 2], zj = f[j * 2 + 1];
      if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;
    }
    return c;
  };
  const inPark = parkIndex(parks);
  const totals = Object.fromEntries(KINDS.map(k => [k, 0]));
  const lines = [];
  for (const park of parks) {
    const ways = [], blds = [];
    for (let tz = Math.floor(park.z0 / CHUNK_SIZE); tz <= Math.floor(park.z1 / CHUNK_SIZE); tz++) {
      for (let tx = Math.floor(park.x0 / CHUNK_SIZE); tx <= Math.floor(park.x1 / CHUNK_SIZE); tx++) {
        const f = `public/chunks/c_${tx}_${tz}.bin`;
        if (!fs.existsSync(f)) continue;
        const b = fs.readFileSync(f);
        self.onmessage({ data: { type: 'build', buffer: b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), lod: 'near' } });
        assert.equal(built.type, 'built', built.message);
        ways.push(...built.roadSegs);
        blds.push(...built.coll);
      }
    }
    const inBld = (px, pz) => blds.some(b => px > b.x0 - 0.3 && px < b.x1 + 0.3 && pz > b.z0 - 0.3 && pz < b.z1 + 0.3 && pip(px, pz, b.pts));
    const cx = (park.x0 + park.x1) / 2, cz = (park.z0 + park.z1) / 2, R = Math.hypot(park.x1 - park.x0, park.z1 - park.z0) / 2 + 10;
    const got = placeParkProps({ roads: ways, parks, cx, cz, R, heightAt: () => 0, coverAt: () => 2, isBlocked: inBld });
    const rs = segsOf(ways);
    let bad = 0;
    for (const k of KINDS) for (const p of got[k]) {
      assert.equal(p.park, park.id);
      for (const [fx, fz] of propFootprint(k, p)) {
        if (inPark(fx, fz) !== park.id) bad++;
        if (rs.some(s => segD(fx, fz, s)[0] < s.w / 2)) bad++;
        if (inBld(fx, fz)) bad++;
      }
      totals[k]++;
    }
    assert.equal(bad, 0, `${park.name}: 공원 외부/산책로·차도/건물 침범 ${bad}건`);
    for (const k of ['lamps', 'benches', 'pavilions']) assert.ok(got[k].length > 0, `${park.name}: ${k} 0개`);
    lines.push(`${park.name} ${got.pavilions.length}/${got.lamps.length}/${got.benches.length}/${got.signs.length}`);
  }
  console.log(`[PASS] R05 park props real chunks (정자/공원등/벤치/안내판): ${lines.join(' · ')} — 합계 ${KINDS.map(k => `${k} ${totals[k]}`).join(' · ')}, 침범 0건`);
}
