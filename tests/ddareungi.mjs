import { WORKER_TABLES } from '../src/worker-tables.js';
// R06 따릉이 대여소 회귀 테스트 — 보도 안착 · 차도/건물 침범 0건 · R04 소품/기존 시설 이격 · Draw Call 2 · TOD · dispose
// 사용: node tests/ddareungi.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Matrix4, Scene, Vector3 } from 'three';
import { segD } from '../src/props/streetlight-placement.js';
import { placeSidewalkProps, GRATE_HALF } from '../src/props/sidewalk-props-placement.js';
import { placeDdareungi, HANGANG_GATES, BIKE_LEN, REAR_WHEEL, FRONT_WHEEL } from '../src/props/ddareungi-placement.js';
import { createDdareungi } from '../src/props/ddareungi.js';
import { CHUNK_SIZE } from '../src/chunk-format.js';
globalThis.postMessage = (...a) => globalThis.self?.postMessage(...a); // [6c7b890f] 워커가 전역 postMessage 직접 호출

// 자전거 지면 발자국(바퀴 접지선 + 핸들 폭) / 거치대·표지 점
const footprint = (kind, p) => {
  if (kind !== 'bikes') return [[p.x, p.z]];
  const fx = Math.cos(p.yaw), fz = -Math.sin(p.yaw), out = [];
  for (const u of [-0.86, -0.43, 0, 0.43, 0.86]) out.push([p.x + fx * u, p.z + fz * u]);
  out.push([p.x + fz * 0.28, p.z - fx * 0.28], [p.x - fz * 0.28, p.z + fx * 0.28]);
  return out;
};
const KINDS = ['docks', 'bikes', 'signs'];
const segsOf = roads => roads.filter(r => r.c <= 5).flatMap(r => r.pts.slice(1).map((b, i) => ({ w: r.w, ax: r.pts[i][0], az: r.pts[i][1], bx: b[0], bz: b[1] })));

// 합성: 동서 간선(30m, 보도 4m) + 동서 보조간선(20m, 보도 3m) + 남북 이면도로, 앵커 3곳
const slope = (x, z) => 15 + 0.02 * x + 0.01 * z;
const arterial = { c: 1, w: 30, pts: [[-200, 0], [200, 0]], sidewalkRuns: [[[-200, 0], [-24, 0]], [[24, 0], [200, 0]]] };
const minor = { c: 2, w: 20, pts: [[-200, 120], [200, 120]], sidewalkRuns: [[[-200, 120], [-20, 120]], [[20, 120], [200, 120]]] };
const cross = { c: 4, w: 8, pts: [[0, -200], [0, 200]] };
const roads = [arterial, minor, cross];
const anchors = [{ x: 60, z: 25, snap: 60 }, { x: -80, z: 100, snap: 60 }, { x: 150, z: -40, snap: 250 }];
const base = { roads, anchors, cx: 0, cz: 0, R: 300, heightAt: slope, coverAt: () => 0, isBlocked: () => false };
const got = placeDdareungi(base);
assert.equal(got.stations, 3, `stations ${got.stations}`);
assert.equal(got.signs.length, 3);
assert.ok(got.docks.length >= 15 && got.bikes.length > 0 && got.bikes.length <= got.docks.length, 'docks & bikes');
const rs = segsOf(roads);
for (const k of KINDS) for (const p of got[k]) {
  for (const [x, z] of footprint(k, p)) {
    assert.ok(!rs.some(s => segD(x, z, s)[0] < s.w / 2 + 0.1), `${k} on carriageway`);
    // 보도 리본 안(간선: 연석 15~19m, 보조간선: 110~100 / 130~140 사이)
    const v = Math.abs(z) < 60 ? Math.abs(z) - 15 : Math.abs(z - 120) - 10;
    assert.ok(v > 0 && v < (Math.abs(z) < 60 ? 4 : 3), `${k} off sidewalk v=${v}`);
  }
  assert.ok(Math.abs(p.y - (slope(p.x, p.z) + (Math.abs(p.z) < 60 ? 0.44 : 0.42))) < 0.1, `${k} ground snap`);
}
// 자전거 앞바퀴 → 거치대(연석 쪽): 자전거 전진축이 차도 쪽을 향함
for (const b of got.bikes) {
  const road = Math.abs(b.z) < 60 ? 0 : 120;
  assert.ok(Math.abs(b.z - Math.sin(b.yaw) * 0.5 - road) < Math.abs(b.z - road), 'bike front faces curb/dock');
  assert.ok(got.docks.some(d => Math.hypot(d.x - b.x, d.z - b.z) < BIKE_LEN / 2 + 0.3), 'bike docked');
}
// 자전거끼리 겹치지 않음
for (let i = 0; i < got.bikes.length; i++) for (let j = i + 1; j < got.bikes.length; j++) {
  assert.ok(Math.hypot(got.bikes[i].x - got.bikes[j].x, got.bikes[i].z - got.bikes[j].z) > 0.5, 'bikes overlap');
}
assert.equal(placeDdareungi({ ...base, coverAt: () => 3 }).stations, 0, 'water blocks');
assert.equal(placeDdareungi({ ...base, isBlocked: () => true }).stations, 0, 'buildings block');
assert.equal(placeDdareungi({ ...base, anchors: [{ x: 0, z: 0, snap: 5 }] }).stations, 0, 'snap radius');
// 기존 시설·R04 소품 회피: 가로수 보호판 열 사이로 미끄러져 들어감
const r04 = placeSidewalkProps({ roads, cx: 0, cz: 0, R: 300, heightAt: slope, coverAt: () => 0, isBlocked: () => false });
const avoid = r04.trees.map(t => ({ x: t.x, z: t.z, r: GRATE_HALF * 1.45 })).concat(r04.bollards.map(b => ({ x: b.x, z: b.z, r: 0.2 })));
const av = placeDdareungi({ ...base, avoid });
assert.ok(av.stations >= 2, `stations with R04 avoid ${av.stations}`);
for (const a of avoid) for (const k of KINDS) for (const p of av[k]) {
  for (const [x, z] of footprint(k, p)) assert.ok(Math.hypot(x - a.x, z - a.z) >= a.r - 1e-6, `${k} hits R04 prop`);
}
console.log(`[PASS] R06 ddareungi synthetic: ${got.stations} stations · docks ${got.docks.length} · bikes ${got.bikes.length}, 차도 침범 0건, 보도 안착·지면 밀착·R04 이격 OK (R04 회피 ${av.stations}곳)`);

// 렌더 모듈: Draw Call 2, 인스턴스 타입 분기, TOD, dispose 1회
{
  const scene = new Scene();
  let lowSpec = false;
  const manifest = { origin: { lat: 37.56, lon: 126.97, kx: 88000, kz: 111000 } };
  const station = { x: 60, z: 30, exitX: 60, exitZ: 25, totemX: 64, totemZ: 25 };
  const sidewalkProps = { placed: { bollards: [], hydrants: [], trees: [], fences: [] }, version: 1 };
  const dd = createDdareungi({
    scene, manifest, heightAt: slope, coverAt: () => 0, isLowSpec: () => lowSpec,
    streamer: { hasTerrainAt: () => true, roadWaysAround: () => roads, committedCount: 1 },
    coll: { push: () => null }, streetlights: { lamps: [], version: 1 }, busStops: { stops: [] }, sidewalkProps,
    getHubs: () => [station],
  });
  assert.equal(scene.children.length, 2, 'two InstancedMesh draw calls');
  dd.update(1, { x: 0, z: 0 }, 'day');
  const pl = dd.placed;
  assert.ok(pl.stations >= 1, 'exit station placed');
  assert.equal(dd.racks.count, pl.docks.length + pl.signs.length);
  assert.equal(dd.bikes.count, pl.bikes.length);
  const matrix = new Matrix4();
  dd.bikes.getMatrixAt(0, matrix);
  for (const wheel of [REAR_WHEEL, FRONT_WHEEL]) {
    const tire = new Vector3(wheel, -0.003, 0).applyMatrix4(matrix);
    const lift = Math.abs(tire.z) < 60 ? 0.44 : 0.42;
    assert.ok(Math.abs(tire.y - slope(tire.x, tire.z) - lift) < 0.005, 'both tires rest on the sloped sidewalk');
  }
  const type = dd.racks.geometry.attributes.aType.array;
  for (let i = 0; i < dd.racks.count; i++) assert.equal(type[i], i < pl.docks.length ? 0 : 1, 'rack type split');
  // 지하철 출구 캐노피(반경 3.5m) 회피
  for (const k of KINDS) for (const p of pl[k]) for (const [x, z] of footprint(k, p)) assert.ok(Math.hypot(x - 60, z - 25) > 3.5, `${k} clears exit`);
  // R04 소품 버전 변화 → 쿨다운 후 리빌드, 새 가로수 보호판 회피
  const blocker = pl.docks[0];
  sidewalkProps.placed = { bollards: [], hydrants: [], fences: [], trees: [{ x: blocker.x, z: blocker.z }] };
  sidewalkProps.version = 2;
  dd.update(2, { x: 0, z: 0 }, 'day');
  for (const k of KINDS) for (const p of dd.placed[k]) for (const [x, z] of footprint(k, p)) {
    assert.ok(Math.hypot(x - blocker.x, z - blocker.z) >= 0.9 - 1e-6, `${k} avoids R04 tree grate`);
  }
  assert.equal(dd.glow, 0);
  for (let i = 0; i < 10; i++) dd.update(1, { x: 0, z: 0 }, 'night');
  assert.ok(dd.glow > 0.99, 'night glow');
  lowSpec = true;
  dd.update(1, { x: 0, z: 0 }, 'night');
  assert.ok(dd.racks.count > 0);
  let released = 0;
  const seen = new Set();
  for (const mesh of [dd.racks, dd.bikes]) for (const r of [mesh, mesh.geometry, mesh.material]) {
    if (seen.has(r)) continue;
    seen.add(r);
    r.addEventListener('dispose', () => released++);
  }
  dd.dispose();
  dd.dispose();
  assert.equal(scene.children.length, 0);
  assert.equal(released, 5, 'two meshes, two geometries and shared material released exactly once');
  console.log('[PASS] R06 ddareungi render: Draw Call 2 (racks+signs / bikes), aType 분기, R04 버전 연동 리빌드, TOD 점등, dispose 누수 0');
}

// 실데이터: 50개 지하철역 + 11개 한강공원 진입로 주변 3×3 Near 청크(OSM ODbL) 도로·건물 — 차도·건물 침범 0건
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
  const totals = { docks: 0, bikes: 0, signs: 0 };
  let subwayOk = 0, hanOk = 0;
  const sites = [
    ...stations.map(s => ({ name: s.name, lat: s.lat, lon: s.lon, snap: 120, han: false })),
    ...HANGANG_GATES.map(([la, lo], i) => ({ name: `한강공원#${i + 1}`, lat: la, lon: lo, snap: 250, han: true })),
  ];
  for (const st of sites) {
    const x = (st.lon - lon) * kx, z = (lat - st.lat) * kz;
    const tx0 = Math.floor(x / CHUNK_SIZE), tz0 = Math.floor(z / CHUNK_SIZE);
    const ways = [], blds = [];
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const c = chunk(tx0 + dx, tz0 + dz);
      if (c) { ways.push(...c.roads); blds.push(...c.coll); }
    }
    const inBld = (px, pz) => blds.some(b => px > b.x0 - 0.3 && px < b.x1 + 0.3 && pz > b.z0 - 0.3 && pz < b.z1 + 0.3 && pip(px, pz, b.pts));
    // 실제 런타임처럼 R04 보도 소품을 먼저 배치하고 그 발자국을 회피
    const r04 = placeSidewalkProps({ roads: ways, cx: x, cz: z, R: 300, heightAt: () => 0, coverAt: () => 0, isBlocked: inBld, hubs: [{ x, z }] });
    const avoid = [
      ...r04.trees.map(t => ({ x: t.x, z: t.z, r: 0.9 })), ...r04.bollards.map(b => ({ x: b.x, z: b.z, r: 0.2 })),
      ...r04.hydrants.map(h => ({ x: h.x, z: h.z, r: 0.35 })),
    ];
    const got = placeDdareungi({ roads: ways, anchors: [{ x, z, snap: st.snap }], cx: x, cz: z, R: 300, heightAt: () => 0, coverAt: () => 0, isBlocked: inBld, avoid });
    const segs = segsOf(ways);
    let bad = 0;
    for (const k of KINDS) for (const p of got[k]) {
      for (const [fx, fz] of footprint(k, p)) {
        if (segs.some(s => segD(fx, fz, s)[0] < s.w / 2)) bad++;
        if (inBld(fx, fz)) bad++;
        if (avoid.some(a => Math.hypot(fx - a.x, fz - a.z) < a.r - 1e-6)) bad++;
      }
      totals[k]++;
    }
    assert.equal(bad, 0, `${st.name}: 차도/건물/R04 침범 ${bad}건`);
    if (got.stations) st.han ? hanOk++ : subwayOk++;
  }
  assert.ok(subwayOk >= 30, `only ${subwayOk}/${stations.length} subway stations got a ddareungi station`);
  console.log(`[PASS] R06 ddareungi real chunks: 지하철 ${subwayOk}/${stations.length}역 · 한강공원 진입로 ${hanOk}/${HANGANG_GATES.length} — docks ${totals.docks} · bikes ${totals.bikes} · signs ${totals.signs}, 차도·건물·R04 소품 침범 0건`);
}
