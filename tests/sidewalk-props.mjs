import { WORKER_TABLES } from '../src/worker-tables.js';
// R04 보도 거리 소품 회귀 테스트 — 보도 안착 · 차도/건물 침범 0건 · 교차로 코너 배치 · 시설 이격 · Draw Call 3 · dispose
// 사용: node tests/sidewalk-props.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Scene } from 'three';
import { segD } from '../src/props/streetlight-placement.js';
import { placeSidewalkProps, SIDEWALK_LIFT, PANEL_LEN, GRATE_HALF, CANOPY_R } from '../src/props/sidewalk-props-placement.js';
import { createSidewalkProps } from '../src/props/sidewalk-props.js';
import { CHUNK_SIZE } from '../src/chunk-format.js';
globalThis.postMessage = (...a) => globalThis.self?.postMessage(...a); // [6c7b890f] 워커가 전역 postMessage 직접 호출

// 각 소품의 지면 발자국 샘플(차도 침범 판정용) + 가로수 수관 투영
const footprint = (kind, p) => {
  const ux = Math.cos(p.yaw), uz = -Math.sin(p.yaw), nx = Math.sin(p.yaw), nz = Math.cos(p.yaw), out = [];
  const add = (u, v) => out.push([p.x + ux * u + nx * v, p.z + uz * u + nz * v]);
  if (kind === 'bollards') for (const [u, v] of [[0, 0], [0.16, 0], [-0.16, 0], [0, 0.16], [0, -0.16]]) add(u, v);
  if (kind === 'hydrants') for (const [u, v] of [[0, 0], [0.25, 0], [-0.25, 0], [0, -0.26], [0, 0.2]]) add(u, v);
  if (kind === 'fences') for (let i = 0; i <= 8; i++) for (const v of [-0.04, 0.04]) add((i / 8 - 0.5) * p.len, v);
  if (kind === 'trees') {
    for (const u of [-GRATE_HALF, 0, GRATE_HALF]) for (const v of [-GRATE_HALF, 0, GRATE_HALF]) add(u, v);
    for (let a = 0; a < 8; a++) add(Math.cos(a * Math.PI / 4) * CANOPY_R, Math.sin(a * Math.PI / 4) * CANOPY_R);
  }
  return out;
};
const KINDS = ['bollards', 'fences', 'hydrants', 'trees'];
const segsOf = roads => roads.filter(r => r.c <= 5).flatMap(r => r.pts.slice(1).map((b, i) => ({ w: r.w, ax: r.pts[i][0], az: r.pts[i][1], bx: b[0], bz: b[1] })));

// 합성: 동서 간선(30m, 보도 4m) 중앙 교차로 컷 + 남북 이면도로 + 동서 보조간선(20m, 보도 3m)
const slope = (x, z) => 15 + 0.02 * x + 0.01 * z;
const arterial = { c: 1, w: 30, pts: [[-200, 0], [200, 0]], sidewalkRuns: [[[-200, 0], [-24, 0]], [[24, 0], [200, 0]]] };
const minor = { c: 2, w: 20, pts: [[-200, 120], [200, 120]], sidewalkRuns: [[[-200, 120], [-20, 120]], [[20, 120], [200, 120]]] };
const cross = { c: 4, w: 8, pts: [[0, -200], [0, 200]] };
const bridge = { c: 1, w: 26, bridge: true, pts: [[-200, -150], [200, -150]], sidewalkRuns: [[[-200, -150], [200, -150]]] };
const roads = [arterial, minor, cross, bridge];
const base = { roads, cx: 0, cz: 0, R: 300, heightAt: slope, coverAt: () => 0, isBlocked: () => false };
const got = placeSidewalkProps(base);
for (const k of KINDS) assert.ok(got[k].length > 0, `${k} placed`);
// 교차로 코너 4곳(간선 컷 양측 × 2 끝)마다 볼라드 3기
assert.equal(got.bollards.filter(p => p.c === 1).length, 12, `arterial corner bollards: ${got.bollards.filter(p => p.c === 1).length}`);
// way 끝점(±200, 데이터 경계)에는 코너 소품 없음
assert.ok(got.bollards.every(p => Math.abs(p.x) < 40), 'bollards only at junction cuts');
// 교량은 제외
for (const k of KINDS) assert.ok(got[k].every(p => Math.abs(p.z + 150) > 20), `${k} not on bridge`);
const synthSegs = segsOf(roads);
for (const k of KINDS) for (const p of got[k]) {
  for (const [x, z] of footprint(k, p)) for (const s of synthSegs) assert.ok(segD(x, z, s)[0] >= s.w / 2 - 1e-6, `${k} 차도 침범 at ${p.x},${p.z}`);
  // 지반 밀착: 보도 상면(지형 + 0.42~0.44) 이하, 0.3m 이내
  const dy = p.y - SIDEWALK_LIFT[p.c];
  if (k === 'fences') {
    const ys = footprint(k, p).map(([x, z]) => slope(x, z));
    assert.ok(dy >= Math.max(...ys) - 1e-9 && dy - Math.min(...ys) < 0.3, 'fence posts reach the pavement');
  } else {
    assert.ok(Math.abs(dy - slope(p.x, p.z)) < 1e-9, `${k} ground snap`);
  }
}
assert.deepEqual(placeSidewalkProps({ ...base, roads: [...roads, arterial] }).fences, got.fences);
const raised = {
  ...arterial,
  sidewalkSurfaces: arterial.sidewalkRuns.map(run => Float32Array.from(
    [1, -1].flatMap(side => run.flatMap(([x]) => [x, 25, side * 19, x, 25, side * 15])),
  )),
};
const onRibbon = placeSidewalkProps({ ...base, roads: [raised, cross], hubs: [{ x: 0, z: 0 }] });
for (const k of KINDS) {
  assert.ok(onRibbon[k].length, `${k} on rendered pavement`);
  assert.ok(onRibbon[k].every(p => p.y === 25), `${k} follows rendered height`);
}
// 울타리·소화전의 로컬 −Z 는 차도 쪽
for (const p of [...got.fences, ...got.hydrants]) {
  const road = p.c === 1 ? 0 : 120;
  assert.ok(Math.abs(p.z - Math.cos(p.yaw) - road) < Math.abs(p.z - road), 'faces carriageway');
}
for (const p of got.fences) assert.ok(Math.abs(p.len - PANEL_LEN) < 0.2, 'panel length');
// 소품끼리 겹치지 않음
const all = KINDS.flatMap(k => got[k].map(p => ({ k, p })));
for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
  const a = all[i], b = all[j];
  if (a.k === 'fences' && b.k === 'fences') continue;
  assert.ok(Math.hypot(a.p.x - b.p.x, a.p.z - b.p.z) > 0.3, `${a.k}/${b.k} overlap`);
}
assert.equal(KINDS.reduce((n, k) => n + placeSidewalkProps({ ...base, coverAt: () => 3 })[k].length, 0), 0, 'water blocks');
assert.equal(KINDS.reduce((n, k) => n + placeSidewalkProps({ ...base, isBlocked: () => true })[k].length, 0), 0, 'buildings block');
// 지하철 출구 인근은 방호울타리 연장(4 → 8패널) + c2 코너에도 울타리
const hubbed = placeSidewalkProps({ ...base, hubs: [{ x: 0, z: 60 }] });
assert.ok(hubbed.fences.length > got.fences.length, `hub densifies fences ${hubbed.fences.length} > ${got.fences.length}`);
assert.ok(hubbed.fences.some(p => p.c === 2), 'hub adds fences on c2 corners');
// 가로등 폴·쉘터 이격: 기존 시설 위치에는 소품이 서지 않음
const avoid = got.trees.slice(0, 5).map(p => ({ x: p.x, z: p.z, r: 0.3 }));
const avoided = placeSidewalkProps({ ...base, avoid });
for (const a of avoid) for (const k of KINDS) for (const p of avoided[k]) {
  for (const [x, z] of footprint(k, p)) assert.ok(Math.hypot(x - a.x, z - a.z) >= a.r - 1e-6, `${k} hits avoided pole`);
}
console.log(`[PASS] R04 sidewalk props synthetic: ${KINDS.map(k => `${k} ${got[k].length}`).join(' · ')}, 차도 침범 0건, 코너·허브·이격 OK`);

// 렌더 모듈: Draw Call 3, 인스턴스 타입 분기, TOD, dispose 1회
{
  const scene = new Scene();
  let lowSpec = false;
  const station = { x: 0, z: 60, exitX: 40, exitZ: 20, totemX: 44, totemZ: 20 };
  const props = createSidewalkProps({
    scene, manifest: { origin: { lat: 37.56, lon: 126.97, kx: 88000, kz: 111000 } },
    heightAt: slope, coverAt: () => 0, isLowSpec: () => lowSpec,
    streamer: { hasTerrainAt: () => true, roadWaysAround: () => roads, committedCount: 1 },
    coll: { push: () => null }, streetlights: { lamps: [], version: 1 }, busStops: { stops: [] },
    getHubs: () => [station],
  });
  assert.equal(scene.children.length, 3, 'three InstancedMesh draw calls');
  props.update(1, { x: 0, z: 0 }, 'day');
  const pl = props.placed;
  assert.equal(props.bollards.count, pl.bollards.length);
  assert.equal(props.fences.count, pl.fences.length);
  assert.equal(props.fixtures.count, pl.hydrants.length + pl.trees.length);
  assert.ok(props.bollards.count > 0 && props.fences.count > 0 && props.fixtures.count > 0);
  const type = props.fixtures.geometry.attributes.aType.array;
  for (let i = 0; i < props.fixtures.count; i++) assert.equal(type[i], i < pl.hydrants.length ? 0 : 1, 'fixture type split');
  // 지하철 출구 캐노피(반경 3.5m) 회피
  for (const k of KINDS) for (const p of pl[k]) assert.ok(Math.hypot(p.x - 40, p.z - 20) > 3.5, `${k} clears subway exit`);
  assert.equal(props.glow, 0);
  const occupied = pl.bollards[0];
  station.exitX = occupied.x;
  station.exitZ = occupied.z;
  props.update(2, { x: 0, z: 0 }, 'day');
  assert.ok(props.placed.bollards.every(p => Math.hypot(p.x - station.exitX, p.z - station.exitZ) > 3.5));
  for (let i = 0; i < 10; i++) props.update(1, { x: 0, z: 0 }, 'night');
  assert.ok(props.glow > 0.99);
  lowSpec = true;
  props.update(1, { x: 0, z: 0 }, 'night');
  assert.ok(props.bollards.count > 0);
  let released = 0;
  const seen = new Set();
  for (const mesh of [props.bollards, props.fences, props.fixtures]) for (const r of [mesh, mesh.geometry, mesh.material]) {
    if (seen.has(r)) continue;
    seen.add(r);
    r.addEventListener('dispose', () => released++);
  }
  props.dispose();
  props.dispose();
  assert.equal(scene.children.length, 0);
  assert.equal(released, 7, 'three meshes, three geometries and shared material released exactly once');
}

// 실데이터: 50개 지하철역 주변 3×3 Near 청크(OSM ODbL) 도로·건물 — 차도·건물 침범 0건
{
  const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
  const stations = JSON.parse(fs.readFileSync('public/data/subway-stations.json', 'utf8')).stations;
  const { lat, lon, kx, kz } = manifest.origin;
  let built;
  globalThis.self = { postMessage: message => { built = message; } };
  await import('../src/chunk-worker.js');
  self.onmessage({ data: { type: 'init', tables: WORKER_TABLES } });
  const cache = new Map();
  const chunk = (tx, tz) => {
    const k = `${tx}_${tz}`;
    if (!cache.has(k)) {
      const f = `public/chunks/c_${k}.bin`;
      if (!fs.existsSync(f)) cache.set(k, null);
      else {
        const b = fs.readFileSync(f);
        self.onmessage({ data: { type: 'build', buffer: b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), lod: 'near' } });
        assert.equal(built.type, 'built', built.message);
        for (const way of built.roadSegs) for (const surface of way.sidewalkSurfaces || []) {
          assert.equal(surface.buffer, built.road.pos.buffer, 'sidewalk uses the transferred road position buffer');
        }
        cache.set(k, { roads: built.roadSegs, coll: built.coll });
      }
    }
    return cache.get(k);
  };
  const pip = (x, z, f) => {
    let c = false;
    for (let i = 0, n = f.length / 2, j = n - 1; i < n; j = i++) {
      const xi = f[i * 2], zi = f[i * 2 + 1], xj = f[j * 2], zj = f[j * 2 + 1];
      if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;
    }
    return c;
  };
  const totals = Object.fromEntries(KINDS.map(k => [k, 0]));
  let stationsWithProps = 0;
  for (const st of stations) {
    const x = (st.lon - lon) * kx, z = (lat - st.lat) * kz;
    const tx0 = Math.floor(x / CHUNK_SIZE), tz0 = Math.floor(z / CHUNK_SIZE);
    const ways = [], blds = [];
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const c = chunk(tx0 + dx, tz0 + dz);
      if (c) { ways.push(...c.roads); blds.push(...c.coll); }
    }
    const inBld = (px, pz) => blds.some(b => px > b.x0 - 0.3 && px < b.x1 + 0.3 && pz > b.z0 - 0.3 && pz < b.z1 + 0.3 && pip(px, pz, b.pts));
    const got = placeSidewalkProps({ roads: ways, cx: x, cz: z, R: 200, heightAt: () => 0, coverAt: () => 0, isBlocked: inBld, hubs: [{ x, z }] });
    const rs = segsOf(ways);
    let bad = 0, n = 0;
    for (const k of KINDS) for (const p of got[k]) {
      n++;
      for (const [fx, fz] of footprint(k, p)) {
        if (rs.some(s => segD(fx, fz, s)[0] < s.w / 2)) bad++;
        if (k !== 'trees' && inBld(fx, fz)) bad++;
      }
      totals[k]++;
    }
    assert.equal(bad, 0, `${st.name}: 차도/건물 침범 ${bad}건`);
    if (n) stationsWithProps++;
  }
  assert.ok(stationsWithProps >= 30, `only ${stationsWithProps}/${stations.length} stations got sidewalk props`);
  console.log(`[PASS] R04 sidewalk props real chunks: ${stationsWithProps}/${stations.length}역 반경 200m — ${KINDS.map(k => `${k} ${totals[k]}`).join(' · ')}, 차도·건물 침범 0건`);
}
