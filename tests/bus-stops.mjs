import { spread } from './helpers/coverage.mjs';
// 버스정류장 쉘터 배치 회귀 테스트, 보도 안착, 차도/건물 침범 0건, 우측 보도, 가로등 이격, dispose
// 사용: node tests/bus-stops.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Mesh, Raycaster, Scene, ShaderLib, Vector3 } from 'three';
import { segD } from '../src/props/streetlight-placement.js';
import { placeBusStops, stopAnchors, SHELTER_LEN, SHELTER_DEPTH, SIGN_DX, SIGN_DV, SIDEWALK_LIFT } from '../src/props/bus-stop-placement.js';
import { createBusStops } from '../src/props/bus-stops.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { buildRoadGraph } from '../src/traffic/index.js';
import { fuseBusStops, fuseBusStopsAsync } from '../public/traffic-ext/regional.js';
import { trafficDeck } from '../public/traffic-ext/ramp-traffic.js';
import { mkEdge } from '../src/traffic/road-graph.js';
import { parseTransitPoints, TRANSIT_KIND } from '../src/transit-points.js';
import { CHUNK_SIZE } from '../src/chunk-format.js';
import { createRealChunkReader } from './helpers/real-chunks.mjs';
import { buildingQuery, roadQuery } from './helpers/prop-spatial.mjs';
import '../scripts/lib/world-static.mjs'; // [JS-DIET] SEOUL_HERO_LANDMARKS ← public/data/world-static.json
import '../scripts/lib/han-river.mjs'; // 한강 교량 프로파일 ← public/data/han-river.json

const footprint = p => {
  const ux = Math.cos(p.yaw), uz = -Math.sin(p.yaw), nx = Math.sin(p.yaw), nz = Math.cos(p.yaw), out = [];
globalThis.postMessage = (...a) => globalThis.self?.postMessage(...a); // [6c7b890f] 워커가 전역 postMessage 직접 호출
  const add = (u, v) => out.push([p.x + ux * u + nx * v, p.z + uz * u + nz * v]);
  for (let i = 0; i <= 32; i++) {
    const u = (SHELTER_LEN / 2 + 0.15) * (i / 16 - 1);
    for (const v of [-SHELTER_DEPTH / 2 - 0.35, -0.6, 0, 0.6, SHELTER_DEPTH / 2 + 0.08]) add(u, v);
  }
  for (const u of [SIGN_DX - 0.31, SIGN_DX, SIGN_DX + 0.31]) {
    for (const dv of [-0.065, 0, 0.065]) add(u, -SHELTER_DEPTH / 2 + SIGN_DV + dv);
  }
  return out;
};
// 차도 = c0~c5 (c6 보행자도로,c7 footway/sidewalk 은 보도 시설 공존 허용)
const segsOf = roads => roads.filter(r => r.c <= 5).flatMap(r => r.pts.slice(1).map((b, i) => ({ w: r.w, ax: r.pts[i][0], az: r.pts[i][1], bx: b[0], bz: b[1] })));

// 합성: 동서 간선(30m, 보도 4m) 중앙 교차로 컷 + 남북 이면도로
const slope = (x, z) => 15 + 0.02 * x + 0.01 * z;
const arterial = { c: 1, w: 30, pts: [[-200, 0], [200, 0]], sidewalkRuns: [[[-200, 0], [-24, 0]], [[24, 0], [200, 0]]] };
const cross = { c: 4, w: 8, pts: [[0, -200], [0, 200]] };
const roads = [arterial, cross];
// 동행(+x) 정류장은 우측 법선 (−tz, tx) = (0, +1) 쪽 보도 / 서행(−x)은 z<0 쪽. 교차로 위 앵커는 미끄러뜨려야 한다.
const anchors = [
  { name: 'E', x: 80, z: 5, tx: 1, tz: 0 },
  { name: 'W', x: -80, z: -5, tx: -1, tz: 0 },
  { name: 'J', x: 14, z: 5, tx: 1, tz: 0 },
  { name: 'far', x: 900, z: 0, tx: 1, tz: 0 },
];
const base = { anchors, roads, cx: 0, cz: 0, R: 300, heightAt: slope, coverAt: () => 0, isBlocked: () => false };
const got = placeBusStops(base);
assert.deepEqual(got.map(p => p.name), ['E', 'W', 'J']);
const byName = Object.fromEntries(got.map(p => [p.name, p]));
assert.ok(byName.E.z > 15 && byName.E.z < 19, `E on +z sidewalk: ${byName.E.z}`);
assert.ok(byName.W.z < -15 && byName.W.z > -19, `W on −z sidewalk: ${byName.W.z}`);
assert.ok(byName.J.x - SHELTER_LEN / 2 >= 24, `J slid past junction cut: ${byName.J.x}`);
const synthSegs = segsOf(roads);
for (const p of got) {
  for (const [x, z] of footprint(p)) for (const s of synthSegs) assert.ok(segD(x, z, s)[0] >= s.w / 2, `${p.name} 차도 침범`);
  // 로컬 −Z(승차면)가 차도 쪽: 정면 방향으로 1m 가면 도로 중심선에 가까워진다
  const fz = p.z - Math.cos(p.yaw);
  assert.ok(Math.abs(fz) < Math.abs(p.z), `${p.name} faces the road`);
  const dy = p.y - SIDEWALK_LIFT[1];
  assert.ok(dy <= slope(p.x, p.z) + 1e-9 && slope(p.x, p.z) - dy < 0.35, `${p.name} ground snap ${dy}`);
}
// A rotated road far from the origin must not depend on floating-point contact at ROAD_PAD.
{
  const ox = 314159.25, oz = -271828.75, tx = Math.cos(0.73), tz = Math.sin(0.73);
  const at = (u, v = 0) => [ox + tx * u - tz * v, oz + tz * u + tx * v];
  const pts = [at(-100), at(100)];
  const road = { c: 2, w: 14, pts, sidewalkRuns: [pts] };
  const [x, z] = at(0, 3);
  const [p] = placeBusStops({ ...base, anchors: [{ name: 'rotated', x, z, tx, tz }], roads: [road], cx: ox, cz: oz, heightAt: () => 0 });
  assert.ok(p && !p.flipped, 'rotated arterial has a right-side shelter');
  for (const [px, pz] of footprint(p)) {
    const d = segD(px, pz, segsOf([road])[0])[0];
    assert.ok(d >= 7.25 && d <= 9.9, 'canopy stays clear of carriageway and inside sidewalk');
  }
}
assert.equal(placeBusStops({ ...base, coverAt: () => 3 }).length, 0, 'water blocks');
assert.equal(placeBusStops({ ...base, isBlocked: () => true }).length, 0, 'buildings block');
assert.equal(placeBusStops({ ...base, heightAt: (x, z) => z * 0.5 }).length, 0, 'steep cross slope rejected');
// 가로등 폴이 쉘터 자리에 있으면 다른 미끄럼 후보로 이동
const lamp = { x: byName.E.x, z: byName.E.z };
const moved = placeBusStops({ ...base, avoid: [lamp] }).find(p => p.name === 'E');
assert.ok(moved && Math.abs(moved.x - byName.E.x) >= 4.75, 'shelter moves off a streetlight pole');
const fasciaObstacle = (x, z) => Math.abs(x - 80) < 0.25 && z > 15.15 && z < 15.3;
const clearFascia = placeBusStops({ ...base, isBlocked: fasciaObstacle }).find(p => p.name === 'E');
assert.ok(clearFascia && !footprint(clearFascia).some(([x, z]) => fasciaObstacle(x, z)), 'front overhang clears obstacle');
console.log(`[PASS] R03 bus stops synthetic: ${got.length} shelters, 차도 침범 0건, 교차로 컷 회피, 가로등 이격`);

// A nearby parallel road can have a cut sidewalk. The next aligned road must be tried.
{
  const close = { c: 2, w: 4, pts: [[-100, 0], [100, 0]], sidewalkRuns: [[[80, 0], [100, 0]]] };
  const next = { c: 2, w: 4, pts: [[-100, 5], [100, 5]], sidewalkRuns: [[[-100, 5], [100, 5]]] };
  const result = placeBusStops({ ...base, roads: [close, next], anchors: [{ name: 'parallel', x: 0, z: 0, tx: 1, tz: 0 }], heightAt: () => 0 });
  assert.equal(result.length, 1, 'tries another aligned road when nearest sidewalk is cut');
  assert.ok(result[0].z > 7, 'prefers the usable right-hand sidewalk');
}

// 렌더 모듈: Draw Call 2(쉘터 + 광원 풀), TOD, dispose 1회
{
  setTrafficMeta(JSON.parse(fs.readFileSync(new URL('../public/data/traffic-meta.json', import.meta.url))));
  const scene = new Scene();
  let lowSpec = false;
  const graph = { busStops: [{ name: 'E', edgeId: 0 }], edges: [{ pts: new Float32Array([0, 5, 200, 5]), cumLen: new Float32Array([0, 200]), stopS: 80 }] };
  const stops = createBusStops({
    scene, graph, manifest: { origin: { lat: 37.56, lon: 126.97, kx: 88000, kz: 111000 } },
    heightAt: slope, coverAt: () => 0, isLowSpec: () => lowSpec,
    streamer: { hasTerrainAt: () => true, roadWaysAround: () => roads, committedCount: 1 },
    coll: { push: () => null }, streetlights: { lamps: [], version: 1 },
  });
  assert.equal(scene.children.length, 2, 'two InstancedMesh draw calls');
  const { geometry, material } = stops.shelters;
  assert.ok(!Array.isArray(material) && !geometry.groups.length, 'one merged shelter material');
  assert.ok(geometry.index.count <= 932 * 3 && geometry.attributes.position.count <= 1852, 'stay within original mesh cost');
  assert.ok(material.transparent && material.depthWrite, 'blend panes with the street, keep depth for the metalwork');
  const shader = { ...ShaderLib.standard, uniforms: {} };
  material.onBeforeCompile(shader);
  assert.match(shader.fragmentShader, /diffuseColor\.a\s*=/, 'glass opacity is set in the compiled shader');
  const kinds = Array.from(geometry.index.array, i => geometry.attributes.aKind.getX(i));
  const firstPane = kinds.indexOf(1);
  assert.ok(firstPane > 0 && kinds.slice(firstPane).every(k => k === 1), 'nothing opaque is drawn after the glazing');
  // The roof and frame cast. The panes stay out of the shadow pass.
  assert.ok(stops.shelters.castShadow);
  assert.equal(geometry.userData.solid, firstPane);
  stops.shelters.onBeforeShadow();
  assert.equal(geometry.drawRange.count, firstPane);
  stops.shelters.onAfterShadow();
  assert.equal(geometry.drawRange.count, Infinity);

  // Cast through the actual merged model. A metal pipe used to protrude through
  // both faces of the sign. The glass must still sit behind the bench.
  const model = new Mesh(geometry, material);
  const hit = (x, y, z, dx, dy, dz) => {
    const [h] = new Raycaster(new Vector3(x, y, z), new Vector3(dx, dy, dz)).intersectObject(model);
    assert.ok(h, 'missing shelter panel at ' + [x, y, z]);
    return { k: geometry.attributes.aKind.getX(h.face.a), p: h.point };
  };
  for (const side of [-1, 1]) {
    for (const y of [1.58, 2.1, 2.35, 2.94]) {
      const { k, p } = hit(SIGN_DX, y, side * 2, 0, 0, -side);
      assert.equal(k, y > 2.7 ? 6 : 8, 'pole is behind the sign');
      assert.ok(Math.abs(p.z + .45) <= .065, 'sign fits its placement clearance');
    }
    const screen = hit(.6, 2.15, side * 2, 0, 0, -side);
    assert.equal(screen.k, side < 0 ? 3 : 1, 'BIS in front, clear glass behind it');
    const bis = hit(.6, 2.15, side * .57, 0, 0, -side);
    assert.equal(bis.k, 3);
    assert.ok(Math.abs(bis.p.z + .42) < .086, 'BIS glyphs stand proud of both faces');
  }
  assert.equal(hit(5, 1.55, .1, -1, 0, 0).k, 1, 'transparent side return');
  assert.equal(hit(0, 2.64, -2, 0, 0, 1).k, 4, 'shelter name is clear of the fascia');
  for (const x of [-1.2, .3, 1.8]) {
    const seat = hit(x, 1.6, .37, 0, -1, 0);
    assert.ok(seat.k === 7 && Math.abs(seat.p.y - .493) < .001, 'continuous seat at the original height');
  }
  stops.update(1, { x: 0, z: 0 }, 'day');
  assert.equal(stops.shelters.count, 1);
  assert.equal(stops.pools.visible, false);
  for (let i = 0; i < 10; i++) stops.update(1, { x: 0, z: 0 }, 'night');
  assert.equal(stops.pools.visible, true);
  assert.ok(stops.glow > 0.99);
  const shelter = stops.shelters.instanceMatrix, pool = stops.pools.instanceMatrix;
  assert.deepEqual(shelter.updateRanges, [{ start: 0, count: 16 }]);
  assert.deepEqual(pool.updateRanges, [{ start: 0, count: 16 }]);
  const version = pool.version;
  pool.clearUpdateRanges();
  let labels = 0;
  scene.userData.refreshBusLabels = () => labels++;
  lowSpec = true;
  stops.update(1, { x: 0, z: 0 }, 'night');
  assert.deepEqual(scene.userData.busLabelView, { x: 0, z: 0 });
  stops.update(1, { x: 1, z: 1 }, 'night');
  assert.equal(labels, 1, 'low-spec updates labels on placement only');
  assert.equal(stops.shelters.count, 1);
  assert.equal(stops.pools.count, 0);
  assert.equal(pool.version, version, 'no empty light upload on low');
  assert.deepEqual(shelter.updateRanges, [{ start: 0, count: 16 }]);
  assert.equal(stops.pools.visible, false);
  const commits = [];
  scene.userData.refreshBusLabels = (x, z) => commits.push([x, z]);
  lowSpec = false;
  stops.update(1, { x: 1, z: 1 }, 'night');
  stops.update(1, { x: 2, z: 2 }, 'night');
  assert.ok(pool.version > version);
  assert.deepEqual(pool.updateRanges, [{ start: 0, count: 16 }]);
  assert.deepEqual(commits, [[1, 1]], 'desktop refreshes once per placement, even at rest');
  let released = 0;
  for (const mesh of [stops.shelters, stops.pools]) for (const r of [mesh, mesh.geometry, mesh.material]) r.addEventListener('dispose', () => released++);
  stops.dispose();
  stops.dispose();
  assert.equal(scene.userData.busLabelView, undefined);
  assert.equal(scene.children.length, 0);
  assert.equal(released, 6, 'meshes, geometries and materials released exactly once');
}

// A stop must be on the right after the bus moves away from the
// intersection, not just at the nearest point on the original polyline.
{
  const BUS = TRANSIT_KIND.BUS;
  function streets(...edges) {
    const nodes = [];
    edges.forEach((e, id) => {
      e.id = id;
      for (const n of [e.u, e.v]) nodes[n] ||= [0, 0, 2, [], -1, n];
      nodes[e.u][3].push(id);
    });
    return { edges, nodes, busStops: [], edgeBuckets: new Map() };
  }
  const road = (pts, u = 0, v = 1) => mkEdge(0, u, v, 2, 8, pts);
  function serve(g, ...samples) {
    return fuseBusStops(g, {
      count: samples.length, xs: samples.map(p => p[0]), zs: samples.map(p => p[1]),
      kinds: samples.map(p => p[3] ?? BUS), nameOf: i => samples[i][2],
    }, BUS);
  }

  // The ends of the same street are over a kilometre apart. Neither
  // end can be found by a small search centred on its midpoint.
  const east = road([-950, 0, -130, 0, 350, 0]);
  const west = road([350, 0, -950, 0], 1, 0);
  const regional = Object.assign(road([-950, 3, 350, 3], 2, 3), { kr: 1, stopS: 420, sn: '지역' });
  const g = streets(east, west, regional);
  g.busStops.push({ edgeId: 2, name: regional.sn });
  for (let repeat = 1; repeat <= 2; repeat++) {
    assert.equal(serve(g, [-905, 4, '동'], [300, -4, '서'], [-904, 1, '지하철', BUS + 1]), 2);
    assert.deepEqual([east.stopS, east.sn, west.stopS, west.sn], [45, '동', 50, '서']);
    assert.deepEqual([regional.stopS, regional.sn], [420, '지역']);
    assert.deepEqual(g.busStops.map(s => s.name), ['지역', '동', '서']);
    assert.equal(g.busStopsVersion, repeat);
  }
  assert.equal(serve(g, [100, 100, '밖']), 0);
  assert.equal(g.busStops.length, 3, 'empty match keeps the previous service');
  assert.equal(g.busStopsVersion, 2);

  const flat = z => road([0, z, 120, z]);
  const parallel = streets(flat(0), flat(3), ...[
    { bridge: true }, { ys: [8, 8] }, { deckLanes: [[]] }, { c: 0 }, { dead: true },
  ].map(flags => Object.assign(flat(5), flags)));
  assert.equal(serve(parallel, [7, 6, '끝'], [60, 7, '중간'], [90, 7, '동률']), 1);
  assert.deepEqual(parallel.busStops, [{ edgeId: 1, name: '중간', x: 60, z: 7, real: 1 }]);
  assert.equal(parallel.edges[1].stopS, 60);

  const refresh = streets(flat(0), flat(50));
  assert.equal(serve(refresh, [63, 3, '기존']), 1);
  const original = refresh.busStops.slice(), stopsRef = refresh.busStops;
  const updates = { count: 2, xs: [75, 35], zs: [4, 55], kinds: [BUS, BUS],
    nameOf: i => ['동쪽', '북쪽'][i] };
  const unchanged = () => {
    assert.deepEqual(refresh.busStops, original);
    assert.equal(refresh.busStopsVersion, 1);
    assert.deepEqual(refresh.edges.map(e => [e.sn, e.stopS]), [['기존', 63], ['', -1]]);
  };
  assert.throws(() => fuseBusStops(refresh, { ...updates, nameOf(i) {
    if (i) throw Error('invalid name offset');
    return '첫째';
  } }, BUS), /invalid name offset/);
  unchanged();
  let closed = false;
  const interrupted = { ...updates, nameOf(i) { closed = true; return updates.nameOf(i); } };
  assert.equal(await fuseBusStopsAsync(refresh, interrupted, BUS, () => closed), 0);
  assert.ok(closed);
  unchanged();
  assert.equal(await fuseBusStopsAsync(refresh, updates, BUS, () => false), 2);
  assert.ok(refresh.busStops === stopsRef, 'retain the list used by riders');
  assert.deepEqual(stopsRef.map(p => p.name), ['동쪽', '북쪽']);
  assert.equal(refresh.busStopsVersion, 2);

  const corner = streets(road([0, 0, 10, 0, 10, 100]));
  assert.equal(serve(corner, [12, 4, '굽은 길']), 0, 'nearest segment faces the other curb');
  const turn = streets(road([0, 0, 10, 0, 10, -100]));
  assert.equal(serve(turn, [6, 4, '모퉁이']), 0, 'setback would put the stop on the left');
  const main = flat(0), incoming = Object.assign(road([0, -80, 0, 0], 2, 0), { ow: 1, b: false });
  const crossing = streets(main, incoming);
  assert.equal(serve(crossing, [3, 5, '교차로']), 1);
  assert.equal(main.stopS, 30, 'one-way side street ends here');
  assert.equal(serve(crossing, [-1, 5, '너머']), 0, 'more than 30 m along the road');
  assert.equal(main.sn, '교차로');
  const short = streets(road([0, 0, 38, 0]), incoming);
  assert.equal(serve(short, [15, 4, '연결로']), 1);
  assert.equal(short.edges[0].stopS, 20, 'keep at least 18 m at the other end');
}

// 실데이터: traffic buildRoadGraph 53개 정류장 앵커 × 주변 3×3 Near 청크(OSM ODbL) 도로,건물, 차도,건물 침범 0건
const chunk = await createRealChunkReader();
async function checkRealAnchors(all, label, minRatio) {
  const placedAll = [];
  for (const a of all) {
    const tx0 = Math.floor(a.x / CHUNK_SIZE), tz0 = Math.floor(a.z / CHUNK_SIZE);
    const ways = [], blds = [];
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const c = chunk(tx0 + dx, tz0 + dz);
      if (c) { ways.push(...c.roads); blds.push(...c.coll); }
    }
    const inBld = buildingQuery(blds);
    const [p] = placeBusStops({ anchors: [a], roads: ways, cx: a.x, cz: a.z, R: 50, heightAt: () => 0, coverAt: () => 0, isBlocked: inBld });
    if (!p) continue;
    const inRoad = roadQuery(segsOf(ways), segD);
    let bad = 0;
    for (const [x, z] of footprint(p)) {
      if (inRoad(x, z)) bad++;
      if (inBld(x, z)) bad++;
    }
    assert.equal(bad, 0, `${a.name}: 차도/건물 침범 ${bad}건`);
    // 정류장 앵커(정차 지점)에서 56m 이내
    assert.ok(Math.hypot(p.x - a.x, p.z - a.z) < 56, `${a.name}: shelter drifted ${Math.hypot(p.x - a.x, p.z - a.z).toFixed(1)}m`);
    placedAll.push(p);
  }
  assert.ok(placedAll.length >= Math.ceil(all.length * minRatio), `${label}: only ${placedAll.length}/${all.length} stops placed on sidewalks`);
  console.log(`[PASS] R03 bus stops real chunks (${label}): ${placedAll.length}/${all.length} 정류장 쉘터 보도 안착, 차도,건물 침범 0건`);
}
{
  const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
  const graph = buildRoadGraph(manifest.mapRoads, manifest.places, manifest.zones);
  const all = stopAnchors(graph);
  assert.equal(all.length, graph.busStops.length);
  assert.equal(all.length, 53, `expected 53 traffic bus stops, got ${all.length}`);
  await checkRealAnchors(spread(all, 8), '역,구청 임시', 0.6);

  // 실제 서울 버스정류장(Overture ODbL, public/data/seoul-transit-points.bin) 융합: 우측 진행 엣지, 엣지당 1곳
  const pts = parseTransitPoints(fs.readFileSync('public/data/seoul-transit-points.bin'));
  let nBus = 0;
  for (let i = 0; i < pts.count; i++) if (pts.kinds[i] === TRANSIT_KIND.BUS) nBus++;
  assert.ok(nBus >= 8000, `expected 8000+ real Seoul bus stops, got ${nBus}`);
  function verifyStops(g) {
    const count = fuseBusStops(g, pts, TRANSIT_KIND.BUS);
    assert.equal(count, g.busStops.length);
    assert.ok(count >= 2500, `only ${count} real stops fused onto bus edges`);
    assert.equal(new Set(g.busStops.map(s => s.edgeId)).size, count);
    const anchors = stopAnchors(g);
    assert.equal(anchors.length, count);
    for (const [i, stop] of g.busStops.entries()) {
      const e = g.edges[stop.edgeId], a = anchors[i];
      assert.ok(stop.real && e.b && !trafficDeck(e), stop.name);
      assert.ok(e.stopS >= 18 && e.L - e.stopS >= 18, stop.name);
      const dx = stop.x - a.x, dz = stop.z - a.z, side = dz*a.tx - dx*a.tz;
      assert.ok(side > 0 && side <= e.w*.5 + 9, `wrong curb at ${stop.name}`);
      assert.ok(Math.abs(dx*a.tx + dz*a.tz) <= 30.00001, `setback at ${stop.name}`);
    }
    return anchors;
  }
  const realAnchors = verifyStops(graph), fused = realAnchors.length;
  // The game uses the surveyed widths, one-way flags and lane routes.
  const live = buildRoadGraph(manifest.mapRoads, manifest.places, manifest.zones, manifest.mapOW, manifest.mapW, manifest);
  const anchors = verifyStops(live), previous = live.busStops.slice();
  assert.equal(await fuseBusStopsAsync(live, pts, TRANSIT_KIND.BUS, () => false), anchors.length);
  assert.deepEqual(live.busStops, previous, 'loading in slices keeps source order and identities');
  assert.deepEqual(stopAnchors(live), anchors);
  console.log(`[PASS] Seoul curb checks on ${anchors.length} in-game approaches`);
  const sample = realAnchors.filter((_, i) => i % 25 === 0);
  await checkRealAnchors(spread(sample, 16), `실제 ${fused}곳 중 표본`, 0.45);
}
