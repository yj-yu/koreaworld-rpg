import { sampled, representativeStations } from './helpers/coverage.mjs';
import { createRealChunkReader } from './helpers/real-chunks.mjs';
import { buildingQuery, roadQuery } from './helpers/prop-spatial.mjs';
// 보도 거리 소품 회귀 테스트, 보도 안착, 차도/건물 침범 0건, 교차로 코너 배치, 시설 이격, Draw Call 3, dispose
// 사용: node tests/sidewalk-props.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseStreetTrees } from '../src/street-trees.js';
import { Scene } from 'three';
import { boulevardGrates } from '../src/props/boulevard-grates.js';
import { segD } from '../src/props/streetlight-placement.js';
import { placeSidewalkProps, placeBoulevardTrees, SIDEWALK_LIFT, PANEL_LEN, GRATE_HALF, CANOPY_R } from '../src/props/sidewalk-props-placement.js';
import { createSidewalkProps } from '../src/props/sidewalk-props.js';
import { CHUNK_SIZE, TERRAIN_TILE_SIZE, decodeTerrainOverview, decodeTerrainTile } from '../src/chunk-format.js';
import { SEOUL_HERO_LANDMARKS, heroLandmarkExclusion, inHeroLandmarkExclusion } from '../src/districts.js';
import { pointInPoly } from '../src/streamer.js';

// A sloping pavement should carry a single oriented plate per nearby tree.
// Exclude road centres, stale heights and trees beyond the detail radius.
{
  const root = new Scene();
  const place = boulevardGrates(root, {kindAt: x=>x===2 ? 1 : 0, sidewalkAt: ()=>-Infinity}, x=>10+x*.1);
  place([{x:0,z:0,y:10,yaw:Math.PI/2},{x:2,z:0,y:10.2},{x:0,z:2,y:8},{x:0,z:160,y:10}],0,0);
  const mesh = root.getObjectByName('boulevard-grates');
  assert.equal(mesh.count,1);
  const e = mesh.instanceMatrix.array;
  assert.ok(Math.abs(e[9]-.1)<1e-6 && Math.abs(e[13]+.019-10)<1e-6);
  place([],0,0);
  assert.equal(mesh.visible,false);
  assert.equal(mesh.count,0);
}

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
// A stair over a footway occupies the same plan as the sidewalk.
// No tree, grate, bollard or fence through its flight. A ground path
// and a later visit after the stairs have unloaded keep the old layout.
{
  const options = { ...base, blds: [], roads: [arterial] };
  const first = placeBoulevardTrees(options);
  const { x, z } = first.find(t => t.z > 0 && Math.abs(t.x) < 100);
  const walk = { c: 7, w: 2.2, pts: [[x-9,z],[x+9,z]] };
  const path = { ...options, roads: [arterial,walk] };
  const ramp = { ...options, roads: [arterial,{...walk,bridge:true,ys:[7,.3]}] };
  const inside = p => Math.abs(p.x-x) < 9 && Math.abs(p.z-z) < 1.1;
  assert.deepEqual(placeBoulevardTrees(path), first);
  const free = placeBoulevardTrees(ramp);
  assert.ok(free.length && !free.some(inside));
  const street = opt => Object.values(placeSidewalkProps(opt)).flat();
  assert.ok(street(path).some(inside));
  assert.ok(!street(ramp).some(inside));
  assert.deepEqual(placeBoulevardTrees(options), first);
}

// A tree can clear the building and still block the final walk to a lift.
// Keep this entrance local to the currently loaded street.
{
  const options = { ...base, roads: [arterial], treeClear: Object.freeze([]) };
  const vacant = placeBoulevardTrees({ ...options, blds: [] });
  const { x, z } = vacant.find(t => t.z > 0 && Math.abs(t.x) < 100);
  const wall = {
    x0:x-8, x1:x+8, z0:z+5, z1:z+18,
    pts:[x-8,z+5,x+8,z+5,x+8,z+18,x-8,z+18],
  };
  const trees = b => placeBoulevardTrees({ ...options, blds: [b] });
  const normal = trees(wall);
  const distance = t => Math.hypot(t.x-x, t.z-z-3);
  assert.ok(normal.some(t => distance(t) < 3.1));
  const reserved = trees({ ...wall, porch:[x, z+3, 6.6] });
  assert.deepEqual(reserved, normal.filter(t => distance(t) >= 6.6));
  assert.deepEqual(trees(wall), normal);
}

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
// 울타리,소화전의 로컬 −Z 는 차도 쪽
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
// 가로등 폴,쉘터 이격: 기존 시설 위치에는 소품이 서지 않음
const avoid = got.trees.slice(0, 5).map(p => ({ x: p.x, z: p.z, r: 0.3 }));
const avoided = placeSidewalkProps({ ...base, avoid });
for (const a of avoid) for (const k of KINDS) for (const p of avoided[k]) {
  for (const [x, z] of footprint(k, p)) assert.ok(Math.hypot(x - a.x, z - a.z) >= a.r - 1e-6, `${k} hits avoided pole`);
}
console.log(`[PASS] R04 sidewalk props synthetic: ${KINDS.map(k => `${k} ${got[k].length}`).join(', ')}, 차도 침범 0건, 코너,허브,이격 OK`);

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
  function checkUploads() {
    for (const mesh of [props.bollards, props.fences, props.fixtures]) {
      assert.deepEqual(mesh.instanceMatrix.updateRanges, [{ start: 0, count: mesh.count * 16 }]);
    }
    assert.deepEqual(props.fixtures.geometry.attributes.aType.updateRanges, [{ start: 0, count: props.fixtures.count }]);
  }
  checkUploads();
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
  checkUploads(); // The low setting replaces the previous unrendered batch.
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

// 실데이터: PR과 야간은 대표 역, 전체 검사는 모든 지하철역 주변 3×3 Near 청크(OSM ODbL) 도로,건물, 차도,건물 침범 0건
{
  const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
  const allStations = JSON.parse(fs.readFileSync('public/data/subway-stations.json', 'utf8')).stations;
  const stations = representativeStations(allStations);
  const { lat, lon, kx, kz } = manifest.origin;
  const chunk = await createRealChunkReader();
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
    const inBld = buildingQuery(blds);
    const got = placeSidewalkProps({ roads: ways, cx: x, cz: z, R: 200, heightAt: () => 0, coverAt: () => 0, isBlocked: inBld, hubs: [{ x, z }] });
    const inRoad = roadQuery(segsOf(ways), segD);
    let bad = 0, n = 0;
    for (const k of KINDS) for (const p of got[k]) {
      n++;
      for (const [fx, fz] of footprint(k, p)) {
        if (inRoad(fx, fz)) bad++;
        if (k !== 'trees' && inBld(fx, fz)) bad++;
      }
      totals[k]++;
    }
    assert.equal(bad, 0, `${st.name}: 차도/건물 침범 ${bad}건`);
    if (n) stationsWithProps++;
  }
  assert.ok(stationsWithProps >= (sampled ? stations.length : 30), `only ${stationsWithProps}/${stations.length} stations got sidewalk props`);
  console.log(`[PASS] R04 sidewalk props real chunks: ${stationsWithProps}/${stations.length}역 반경 200m, ${KINDS.map(k => `${k} ${totals[k]}`).join(', ')}, 차도,건물 침범 0건`);

  // 대학로(양측 보도) + 서울 주요 가로수길(c1~c3) 회귀 + 차도(>=0.55m),건물(>=1.8m),교량,랜드마크,광장 침범 0건
  const ab = f => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
  const toX = lo => (lo - lon) * kx, toZ = la => (lat - la) * kz;
  const OV = decodeTerrainOverview(ab(`public/${manifest.terrain.overview}`));
  const tiles = new Map();
  const getTile = (tx, tz) => {
    const k = `${tx},${tz}`;
    if (!tiles.has(k)) {
      const f = `public/${manifest.terrain.template.replace('{tx}', tx).replace('{tz}', tz)}`;
      tiles.set(k, fs.existsSync(f) ? decodeTerrainTile(ab(f)) : null);
    }
    return tiles.get(k);
  };
  const sampleTri = (H, nx, nz, x0, z0, cell, px, pz) => {
    const fx = Math.min(Math.max((px - x0) / cell, 0), nx - 1.0001);
    const fz = Math.min(Math.max((pz - z0) / cell, 0), nz - 1.0001);
    const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
    const ha = H[j * nx + i], hb = H[j * nx + i + 1], hc = H[(j + 1) * nx + i], hd = H[(j + 1) * nx + i + 1];
    return u + v <= 1 ? ha + (hb - ha) * u + (hc - ha) * v : hd + (hc - hd) * (1 - u) + (hb - hd) * (1 - v);
  };
  const hAt = (px, pz) => {
    const t = getTile(Math.floor(px / TERRAIN_TILE_SIZE), Math.floor(pz / TERRAIN_TILE_SIZE));
    if (t && px >= t.x0 && pz >= t.z0 && px <= t.x0 + (t.n - 1.0001) * t.cell && pz <= t.z0 + (t.n - 1.0001) * t.cell)
      return sampleTri(t.heights, t.n, t.n, t.x0, t.z0, t.cell, px, pz);
    return sampleTri(OV.heights, OV.nx, OV.nz, OV.x0, OV.z0, OV.cell, px, pz);
  };
  const cAt = (px, pz) => {
    const t = getTile(Math.floor(px / TERRAIN_TILE_SIZE), Math.floor(pz / TERRAIN_TILE_SIZE));
    if (t) {
      const i = Math.round((px - t.x0) / t.cell), j = Math.round((pz - t.z0) / t.cell);
      if (i >= 0 && j >= 0 && i < t.n && j < t.n) return t.cover[j * t.n + i];
    }
    return 0;
  };
  const treeClear = JSON.parse(fs.readFileSync('public/data/landmark-tree-clear.json', 'utf8')).circles.map(([la, lo, r]) => [toX(lo), toZ(la), r]);
  const landmarks = SEOUL_HERO_LANDMARKS.map(l => heroLandmarkExclusion(l, toX, toZ));
  const zones = (manifest.zones || []).map(z => z.poly).filter(p => p?.length >= 6);
  const polyDist = (px, pz, P) => {
    let best = Infinity;
    for (let i = 0; i < P.length; i += 2) {
      const j = (i + 2) % P.length;
      best = Math.min(best, segD(px, pz, { ax: P[i], az: P[i + 1], bx: P[j], bz: P[j + 1] })[0]);
    }
    return best;
  };
  const auditTrees = (label, trees, ways, blds) => {
    for (const t of trees) {
      for (const r of ways) {
        if (r.c > 5 || !r.pts) continue;
        for (let i = 1; i < r.pts.length; i++) {
          const d = segD(t.x, t.z, { ax: r.pts[i - 1][0], az: r.pts[i - 1][1], bx: r.pts[i][0], bz: r.pts[i][1] })[0];
          if (r.bridge) assert.ok(d >= r.w * 0.5 + 1.5, `${label}: bridge intrusion d=${d.toFixed(2)}`);
          else assert.ok(d >= r.w * 0.5 + 0.55, `${label}: road intrusion d=${d.toFixed(2)} hw=${r.w / 2}`);
        }
      }
      for (const b of blds) {
        if (!b.pts || b.pts.length < 6 || b.tank || b.ledge || b.bx !== undefined) continue;
        if (t.x < b.x0 - 1.8 || t.x > b.x1 + 1.8 || t.z < b.z0 - 1.8 || t.z > b.z1 + 1.8) continue;
        assert.ok(!pointInPoly(t.x, t.z, b.pts) && polyDist(t.x, t.z, b.pts) >= 1.8, `${label}: building intrusion`);
      }
      for (const [lx, lz, lr] of treeClear) assert.ok((t.x - lx) ** 2 + (t.z - lz) ** 2 >= lr * lr - 1e-6, `${label}: landmark-tree-clear intrusion`);
      for (const l of landmarks) assert.ok(!inHeroLandmarkExclusion(l, t.x, t.z, 2), `${label}: hero landmark intrusion`);
      for (const zp of zones) assert.ok(!pointInPoly(t.x, t.z, zp), `${label}: campus zone intrusion`);
    }
  };

  const heroStreetTrees = JSON.parse(fs.readFileSync('public/data/landmarks-meta.json', 'utf8')).meta.flatMap(m => m.streetTrees || []);
  const boulevards = [
    ['Daehak-ro Marronnier', 37.5803, 127.0021, 16, true],
    ['Daehak-ro SNU Hosp',   37.5775, 127.0021, 16, true],
    ['Jongno',               37.5704, 126.9860, 12, true],
    ['Sejong-daero',         37.5716, 126.9768, 10, false],
    ['Teheran-ro',           37.5015, 127.0396, 20, true],
    ['Gangnam-daero',        37.5032, 127.0246, 12, false],
    // 가로수길은 거리 GLB 메타의 treePts 자리에 엔진 은행나무를 세우고(scripts/gwanghwamun/street-trees-to-engine.mjs) landmark-tree-clear로 절차 가로수를 비운다 (968f2fb4)
    ['Garosu-gil',           37.5208, 127.0229,  0, false],
    ['Mapo-daero',           37.5425, 126.9495, 16, true],
    ['Yeouido-daero',        37.5235, 126.9260,  8, false],
    ['Apgujeong-ro',         37.5276, 127.0390,  6, true],
  ];
  const bvSummary = [], realSummary = [];
  const stBuf = fs.readFileSync(new URL('../public/data/seoul-street-trees.bin', import.meta.url));
  const streetTrees = parseStreetTrees(stBuf.buffer.slice(stBuf.byteOffset, stBuf.byteOffset + stBuf.length));
  assert.ok(streetTrees, 'seoul-street-trees.bin must parse');
  for (const [name, la, lo, minTrees, bothSides] of boulevards) {
    const x = toX(lo), z = toZ(la);
    const tx0 = Math.floor(x / CHUNK_SIZE), tz0 = Math.floor(z / CHUNK_SIZE);
    const ways = [], blds = [];
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const c = chunk(tx0 + dx, tz0 + dz);
      if (c) { ways.push(...c.roads); blds.push(...c.coll); }
    }
    const trees = placeBoulevardTrees({
      roads: ways, blds, cx: x, cz: z, R: 120, heightAt: hAt, coverAt: cAt,
      treeClear, landmarks, inLandmark: inHeroLandmarkExclusion, zones, pointInPoly,
    });
    // 거리 히어로 GLB가 직접 심은 가로수(가로수길 은행나무 등)는 절차 가로수 대신 센다 (landmarks-meta streetTrees)
    const heroTrees = heroStreetTrees.filter(([hx, hz]) => Math.hypot(hx - x, hz - z) <= 120);
    const ownTrees = trees.length;
    if (heroTrees.length) { trees.push(...heroTrees.map(([hx, hz]) => ({ x: hx, z: hz, hero: true }))); }
    assert.ok(trees.length >= minTrees, `${name}: expected >= ${minTrees} boulevard trees, got ${trees.length}`);
    const wSide = trees.filter(t => t.x < x).length, eSide = trees.filter(t => t.x >= x).length;
    const minSide = minTrees >= 12 ? 3 : 2;
    if (bothSides) assert.ok(wSide >= minSide && eSide >= minSide, `${name}: expected both sides >=${minSide} (W=${wSide}, E=${eSide})`);
    auditTrees(name, trees.filter(t => !t.hero), ways, blds);
    bvSummary.push(`${name}=${trees.length}(${wSide}/${eSide})`);
    // 서울시 가로수 위치정보 2026 격자: 실제 가로수 없는 칸은 비우고, 수종군을 격자에서 따른다
    const real = placeBoulevardTrees({
      roads: ways, blds, cx: x, cz: z, R: 120, heightAt: hAt, coverAt: cAt,
      treeClear, landmarks, inLandmark: inHeroLandmarkExclusion, zones, pointInPoly, realTrees: streetTrees,
    });
    for (const t of real) assert.equal(t.k, streetTrees.at(t.x, t.z) - 1, `${name}: tree kind must follow street tree grid`);
    assert.ok(real.length <= trees.length, `${name}: real grid can only remove trees`);
    realSummary.push(`${name}=${real.length}/${trees.length}[${[0, 1, 2].map(k => real.filter(t => t.k === k).length).join(',')}]`);
    // placeSidewalkProps도 대학로 양측 보도에 가로수 배치 확인
    if (name.startsWith('Daehak-ro')) {
      const r04 = placeSidewalkProps({
        roads: ways, cx: x, cz: z, R: 120, heightAt: () => 0, coverAt: () => 0,
        isBlocked: buildingQuery(blds), treeClear,
      });
      const rW = r04.trees.filter(t => t.x < x).length, rE = r04.trees.filter(t => t.x >= x).length;
      assert.ok(rW >= 6 && rE >= 6, `${name} R04 both sides failed (W=${rW}, E=${rE})`);
    }
  }
  // 광화문광장(r=105m) 내부 무수목 + avoid(버스정류장) 회피 검증
  {
    const gx = toX(126.9769), gz = toZ(37.5755);
    const tx0 = Math.floor(gx / CHUNK_SIZE), tz0 = Math.floor(gz / CHUNK_SIZE);
    const ways = [], blds = [];
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const c = chunk(tx0 + dx, tz0 + dz);
      if (c) { ways.push(...c.roads); blds.push(...c.coll); }
    }
    const gwTrees = placeBoulevardTrees({
      roads: ways, blds, cx: gx, cz: gz, R: 140, heightAt: hAt, coverAt: cAt,
      treeClear, landmarks, inLandmark: inHeroLandmarkExclusion, zones, pointInPoly,
    });
    assert.equal(gwTrees.filter(t => Math.hypot(t.x - gx, t.z - gz) < 105).length, 0, 'Gwanghwamun Plaza must have 0 street trees');
    if (gwTrees.length) {
      const target = gwTrees[0];
      const cleared = placeBoulevardTrees({
        roads: ways, blds, cx: gx, cz: gz, R: 140, heightAt: hAt, coverAt: cAt,
        treeClear, landmarks, inLandmark: inHeroLandmarkExclusion, zones, pointInPoly,
        avoid: [{ x: target.x, z: target.z }],
      });
      assert.ok(cleared.every(t => Math.hypot(t.x - target.x, t.z - target.z) >= 5.8), 'boulevard trees avoid bus shelters');
    }
  }
  // 같은 역 반경 200m의 가로수도 확인한다.
  let bv50 = 0;
  for (const st of stations) {
    const x = toX(st.lon), z = toZ(st.lat);
    const tx0 = Math.floor(x / CHUNK_SIZE), tz0 = Math.floor(z / CHUNK_SIZE);
    const ways = [], blds = [];
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const c = chunk(tx0 + dx, tz0 + dz);
      if (c) { ways.push(...c.roads); blds.push(...c.coll); }
    }
    const trees = placeBoulevardTrees({
      roads: ways, blds, cx: x, cz: z, R: 200, heightAt: hAt, coverAt: cAt,
      treeClear, landmarks, inLandmark: inHeroLandmarkExclusion, zones, pointInPoly,
    });
    auditTrees(st.name, trees, ways, blds);
    bv50 += trees.length;
  }
  assert.ok(bv50 > 0, 'No station trees checked');
  console.log(`[PASS] Wave 24 boulevard street trees: ${bvSummary.join(', ')} | ${stations.length}역 ${bv50}그루, 차도/건물/교량/광장/랜드마크 침범 0건`);
  console.log(`[PASS] Real street tree grid (kept/all [ginkgo,broadleaf,conifer]): ${realSummary.join(', ')}`);
}
