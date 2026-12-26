// 용산역. 지상 상가 세 동의 회전 충돌체와 개방된 선상 구간을 실제 출구, 차도, 건물에 대조한다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DoubleSide, Raycaster, Scene, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from '../public/lib/meshopt_decoder.js';
import { polygonArea, sliverReason } from '../src/footprint-metrics.js';
import { decodeChunk, decodeTerrainOverview, decodeTerrainTile } from '../src/chunk-format.js';
import { createWalking } from '../src/walking.js';
import { createWalkCamera } from '../public/structs/walk-camera.js';
import { ChunkCollider, sampleTri } from '../src/streamer.js';
import { SEOUL_ORIGIN as origin } from '../src/districts.js';
import { createRealChunkReader } from './helpers/real-chunks.mjs';
import '../scripts/lib/world-static.mjs';

const read = name => JSON.parse(fs.readFileSync('public/data/' + name + '.json'));
const id = 'yongsan-station', meta = read('landmarks-meta');
meta.meta = meta.meta.filter(m => m.id === id);
const { document, fetch } = globalThis;
globalThis.fetch = async () => Response.json(meta);
globalThis.document = { createElement: () => ({ getContext: () => ({
  fillRect() {}, createLinearGradient: () => ({ addColorStop() {} }),
}) }) };
const { createLandmarkManager } = await import('../src/landmarks/index.js');
const coll = new ChunkCollider();
const lm = createLandmarkManager({ scene: new Scene(), coll });
globalThis.document = document;
globalThis.fetch = fetch;

try {
  const station = lm.get(id);
  const { x, z, ry } = station, c = Math.cos(ry), s = Math.sin(ry);
  const world = (u, v) => ({ x: x + c * u + s * v, z: z - s * u + c * v });
  assert.ok(station.farMesh && station.approxDims && station.footprints.length);
  station.farMesh.updateMatrixWorld();
  function silhouette(u, v, eye = 55) {
    const p = world(u, v);
    const ray = new Raycaster(new Vector3(p.x, station.y + eye, p.z), new Vector3(0, -1, 0));
    return (ray.intersectObject(station.farMesh)[0]?.point.y ?? -Infinity) - station.y;
  }
  assert.ok(silhouette(-10, -5) > 28 && silhouette(15, 10) < 24, 'lattice canopy on a flat concourse roof');
  assert.ok(Math.abs(silhouette(-46, 0) - 9.25) < .01, 'open court on the deck');
  assert.ok(silhouette(-22, 90) > 37, 'round entrance crown');
  assert.ok(silhouette(-5, 107) < 31, 'round entrance has no square corner');
  // 충돌체만 열고 GLB 바닥이 출구를 덮는 경우도 검사한다.
  const bytes = fs.readFileSync('public/' + station.glb);
  const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length), '');
  scene.rotation.y = ry;
  scene.position.set(x, 0, z);
  scene.updateMatrixWorld(true);
  scene.traverse(o => { if (o.isMesh) o.material.side = DoubleSide; });
  // 같은 위치에서 근경 GLB와 원경을 모두 본다. 원경은 뒷면을 그리지 않으므로
  // 상판 윗면으로만 통과하는 광선은 천장에 닿지 않는다.
  for (const [name, model, y] of [['near', scene, 0], ['far', station.farMesh, station.y]]) {
    const sight = new Raycaster();
    function hit(u, v, h) {
      const p = world(u, v);
      sight.ray.origin.set(p.x, y + h, p.z);
      return sight.intersectObject(model, true)[0];
    }
    sight.ray.direction.set(0, 1, 0);
    for (const [u, v, h, roof] of [
      [-175, -50.5, 1.65, 8.2], [-130, 0, 1.65, 8.2], [-6, 0, 1.65, 8.2], [100, 0, 1.65, 8.2],
      [-105, 65, 1.65, 9], [75, 20, 1.65, 15], [-19, 60, 1.65, 10], [35, 59, 1.65, 10],
      [-56, 63.5, 1.65, 8.15], [-57, 70, 10.86, 21],
    ]) {
      const ceiling = hit(u, v, h);
      assert.ok(ceiling && Math.abs(ceiling.point.y - y - roof) < .01, name + ' ceiling ' + [u, v]);
    }
    assert.ok(!hit(75, 3, 1.65), name + ' open sky beside gallery');
    sight.ray.direction.set(-s, 0, -c);
    sight.far = 107;
    for (const u of [-44.8, 42]) assert.ok(!hit(u, 53, 1.65), name + ' track sightline ' + u);
    assert.ok(Math.abs(hit(-57, 77, 10.86)?.distance - 15) < .03, name + ' lobby behind canopy');
    assert.ok(Math.abs(hit(-105, 103, 1.65)?.distance - 17) < .25, name + ' shop below overhang');
    for (const [u, v] of [[-195, 40.075], [-3, -52.3], [125, 55.15]]) {
      assert.ok(Math.abs(hit(u, v, 1.65)?.distance - 4.54) < .01, name + ' deck pier ' + u);
    }
    sight.ray.direction.set(0, -1, 0);
    for (const [u, v, roof] of [[-105, -41, 33], [-105, 10, 38], [-105, 60, 34]]) {
      assert.ok(Math.abs(hit(u, v, 55)?.point.y - y - roof) < .06, name + ' west roof ' + v);
    }
  }
  const exits = read('subway-stations').stations.find(st => st.id === 'yongsan').exits;
  assert.deepEqual(exits.map(a => a[3]).sort(), ['1', '2', '3']);
  for (const [lat, lon, , n] of exits) {
    const p = { x: (lon - origin.lon) * origin.kx, z: (origin.lat - lat) * origin.kz };
    assert.equal(coll.push(p, 2), null, 'exit ' + n);
    const down = new Raycaster(new Vector3(p.x, 5, p.z), new Vector3(0, -1, 0), 0, 7);
    assert.equal(down.intersectObject(scene, true).length, 0, 'roof over exit ' + n + ' below 5 m');
    down.ray.origin.y += station.y;
    assert.equal(down.intersectObject(station.farMesh, true).length, 0, 'far roof over exit ' + n + ' below 5 m');
  }
  // 상가 내부에서는 막히고, 두 고가 날개 아래와 2번 출구 앞 횡단 동선은 열린다.
  for (const [u, v] of [[-105, 78], [-22, 90], [36, 83]]) {
    assert.ok(coll.push(world(u, v), .4), 'ground shop ' + [u, v]);
  }
  for (const u of [-130, -44.8, -6, 42, 100]) {
    for (let v = -44; v <= 32; v++) assert.ok(!coll.hits(world(u, v), .4), 'underpass ' + [u, v]);
  }

  // 0.5 m마다 도로 반폭에 표본 사이 간격의 절반을 더해 모서리도 검사한다.
  let roads = 0, buildings = 0;
  function check(a, b, dx, dz, radius, kind) {
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) * 2));
    for (let i = 0; i <= n; i++) {
      const p = { x: a + dx * i / n, z: b + dz * i / n };
      assert.ok(!coll.hits(p, radius + .25), kind + ' at ' + [p.x, p.z]);
    }
  }
  // 지상 충돌체가 없는 북동쪽 고가도로는 실제 DEM 상판 높이에서 차량 위 공간을 검사한다.
  const file = name => {
    const b = fs.readFileSync('public/chunks/' + name + '.bin');
    return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
  };
  const overview = decodeTerrainOverview(file('terrain_overview'));
  const load = await createRealChunkReader({ init: { overview }, variant: 'yongsan' });
  const t = decodeTerrainTile(file('height_-2_4'));
  const base = sampleTri(t.heights, t.n, t.n, t.x0, t.z0, t.cell, x, z, t.cover);
  const up = new Raycaster(new Vector3(), new Vector3(0, 1, 0), 0, 3);
  const ahead = new Raycaster();
  const plaza = new ChunkCollider();
  let ramp = 0;

  for (const tx of [-3, -2]) for (const tz of [7, 8]) {
    const tile = (i, j) => file('height_' + (Math.floor(tx / 2) + i) + '_' + (Math.floor(tz / 2) + j));
    const a = tx & 1 ? 1 : -1, b = tz & 1 ? 1 : -1;
    const chunk = load(tx, tz, { demBuf: tile(0, 0), extraDemBufs: [tile(a, 0), tile(0, b), tile(a, b)] });
    plaza.setChunk(tx + ',' + tz, chunk.coll);
    for (const { pts, w, ys, bridge } of chunk.roads) {
      if (bridge && ys) for (let i = 0; i < pts.length; i++) {
        const [px, pz] = pts[i], u = (px - x) * c - (pz - z) * s, v = (px - x) * s + (pz - z) * c;
        if (u < 70 || u > 135 || v < -62 || v > 55) continue;
        up.ray.origin.set(px, ys[i] - base, pz);
        assert.equal(up.intersectObject(scene, true).length, 0, 'station slab above ramp ' + [u, v]);
        up.ray.origin.y += station.y;
        assert.equal(up.intersectObject(station.farMesh, true).length, 0, 'far slab above ramp ' + [u, v]);
        up.ray.origin.y -= station.y;
        // 수직 광선 사이의 기둥도 놓치지 않게 운전자 눈높이에서 다음 표본까지 쏜다.
        if (i + 1 < pts.length) {
          ahead.ray.origin.copy(up.ray.origin);
          ahead.ray.origin.y += 1.3;
          ahead.ray.direction.set(pts[i + 1][0] - px, ys[i + 1] - ys[i], pts[i + 1][1] - pz);
          ahead.far = ahead.ray.direction.length();
          ahead.ray.direction.normalize();
          assert.equal(ahead.intersectObject(scene, true).length, 0, 'pier on ramp ' + [u, v]);
          ahead.ray.origin.y += station.y;
          assert.equal(ahead.intersectObject(station.farMesh, true).length, 0, 'far pier on ramp ' + [u, v]);
        }
        ramp++;
      }
      for (let i = 1; i < pts.length; i++) {
        const [a, b] = pts[i - 1];
        check(a, b, pts[i][0] - a, pts[i][1] - b, w / 2, 'road');
      }
      roads++;
    }
    for (const { pts } of chunk.coll) {
      for (let i = 0, j = pts.length - 2; i < pts.length; j = i, i += 2) {
        check(pts[j], pts[j + 1], pts[i] - pts[j], pts[i + 1] - pts[j + 1], 0, 'building');
      }
      buildings++;
    }
  }
  // 1번 출구부터 OSM 406447428을 따른 폭 2.6 m의 지상 통로.
  // 시각적인 계단은 바로 옆이다. GLB만 검사하면 별도 청크의 주택을 놓친다.
  const [lat, lon] = exits.find(a => a[3] === '1');
  assert.ok(!plaza.hits({ x: (lon - origin.lon) * origin.kx, z: (origin.lat - lat) * origin.kz }, 2), 'streamed building at exit 1');
  for (let v = 61; v <= 98; v += .25) {
    const u = -69.48 + .033 * (v - 92.66);
    assert.ok(!plaza.hits(world(u, v), 1.3), 'station approach ' + v);
  }
  for (let u = -64; u <= -46; u++) for (let v = 68; v <= 98; v++) {
    assert.ok(!plaza.hits(world(u, v), .75), 'building in visual stairs ' + [u, v]);
  }
  // 패션파크와 광장이 공유하는 OSM 492722395 / 926264165 경계.
  // 잘못 들어갔던 주택이 쇼윈도와 46 m 보행로를 가리지 않아야 한다.
  const walk = new Raycaster(new Vector3(), new Vector3(-s, 0, -c), 0, 5);
  for (let u = 4; u <= 50; u += .25) {
    const v = 106.957 - .07475 * u;
    assert.ok(plaza.hits(world(u, v - .35), .28), 'shop backing ' + u);
    for (const d of [.55, 2, 4]) {
      const p = world(u, v + d);
      assert.ok(!plaza.hits(p, .35) && !coll.hits(p, .35), 'plaza obstruction ' + [u, d]);
    }
    if (u % 2) continue;
    const p = world(u, v + 4);
    walk.ray.origin.set(p.x, 1.7, p.z);
    const hit = walk.intersectObject(scene, true)[0];
    assert.ok(hit && Math.abs(hit.distance - 4) < .25, 'shopfront alignment ' + u);
  }
  // 면적이 0인 두 점을 중앙 건물 안에 남기면 역 앞을 걸을 수 있어도
  // 건물 중첩 검사에 실패한다. 세 구획은 두 이음선만 공유해야 한다.
  const tile = decodeChunk(file('c_-3_8'));
  let prev;
  for (const i of [195, 196, 193]) {
    const { pts, h } = tile.buildings[i];
    assert.ok(polygonArea(pts) > 19 && !sliverReason(pts, h), 'invalid hall bay ' + i);
    const u = j => (pts[j] - x) * c - (pts[j + 1] - z) * s;
    assert.ok(Math.min(u(0), u(6)) > Math.max(u(2), u(4)) + 4, 'inverted hall bay ' + i);
    if (prev) assert.deepEqual(Array.from(pts.slice(2, 6)), prev, 'hall seam ' + i);
    prev = [pts[0], pts[1], pts[6], pts[7]];
  }
  // ?arch=1 모드의 주거 인스턴스도 같은 자리를 다시 막으면 안 된다.
  const arch = fs.readFileSync('public/data/arch-inst/-3_8.bin');
  for (let o = 48; o < arch.length; o += 28) {
    assert.ok(![188, 189, 193, 195, 196, 199].includes(arch.readUInt16LE(o + 26)), 'old footprint on the plaza');
  }
  // Two anonymous house boxes used to cover OSM plaza 926264165. Keep their
  // tile indices, but only the model's low planter and metal units can collide.
  const front = decodeChunk(file('c_-3_8'));
  for (const [i, u, v, h] of [[188,-32.7,128.15,.5], [189,-1.36,116.66,1.82]]) {
    const b = front.buildings[i], p = world(u, v);
    assert.equal(b.pts.length, 2, 'house or point collider in plaza ' + i);
    assert.ok(!plaza.hits(p, .35) && coll.hits(p, .35), 'only station base ' + i);
    assert.ok(coll.push({ ...p }, .35, station.y + h - .1), 'base collision ' + i);
    assert.ok(!coll.push({ ...p }, .35, station.y + h + .2), 'no old house above base ' + i);
  }
  // Walk in front of the concourse and turn towards the crossing, including
  // the margin of the nearest point of the old footprint.
  for (let i = 0; i <= 96; ++i) {
    for (const p of [world(-53 + i*.5,113.45), world(-21,113.45+i*.2)]) {
      assert.ok(!coll.hits(p, 1.3) && !plaza.hits(p, 1.3), 'forecourt passage ' + i);
    }
  }
  // GLB만 열어 보면 계단이 온전해도 실제 시민은 평지로 들어가 사라질 수 있다.
  // 54개 디딤판에 경사면을 대고, 양쪽 계단참과 문 앞에서의 회전도 확인한다.
  const lanes = [-62.5, -57.3, -52, -48.35, -46.25];
  const down = new Raycaster(new Vector3(), new Vector3(0, -1, 0), 0, 11);
  const ground = (a, b) => sampleTri(t.heights, t.n, t.n, t.x0, t.z0, t.cell, a, b, t.cover);
  const support = (a, b, y, step) => Math.max(ground(a, b), lm.platformAt(a, b, y, step));
  for (const [key, list] of plaza.byChunk) coll.setChunk(key, list);
  for (let i = 0; i < 54; i++) {
    const v = 95.25 - .5 * i - 1.5 * Math.floor(i / 18);
    for (const u of lanes) {
      const p = world(u, v);
      down.ray.origin.set(p.x, 10, p.z);
      const tread = down.intersectObject(scene, true)[0];
      assert.ok(tread && Math.abs(support(p.x, p.z) - station.y - tread.point.y) < .012,
        'step out of reach at ' + [i, u]);
      assert.ok(Math.abs(silhouette(u, v, 10) - tread.point.y) < .4, 'far stair profile ' + [i, u]);
    }
  }
  for (const u of [-65.1, -60, -54.7, -49.4, -47.3, -45.2]) {
    for (const v of [94, 89, 84, 77, 71, 66]) {
      const p = world(u, v);
      assert.ok(coll.push(p, .35, support(p.x, p.z) + .5), 'open rail at ' + [u, v]);
    }
  }
  for (let u = -64.5; u < -45.7; u += .25) {
    const p = world(u, 64), y = support(p.x, p.z);
    assert.ok(Math.abs(y - station.y - 9.25) < .01 && !coll.push(p, .35, y + .5), 'upper landing ' + u);
  }
  // 1번 출구 지상 통행 때는 낮은 시야를 막지 않아야 한다. 위에서는
  // 유리문 모서리와 기둥을 향하는 사선 카메라도 실제 메시와 대조한다.
  for (const [u, v, angle] of [[-64.45, 64, 56], [-46.25, 65, -40], [-64.45, 74, 44], [-46.25, 74, -48], [-69, 65, 0]]) {
    const a = ry + angle * Math.PI / 180, p = world(u, v);
    const target = new Vector3(p.x, support(p.x, p.z) + 1.6, p.z);
    const eye = target.clone().add(new Vector3(-Math.sin(a) * 6.73, 1.93, -Math.cos(a) * 6.73));
    createWalkCamera(coll)(eye, target, 1 / 30);
    const d = eye.distanceTo(target);
    // 출구는 7m 유지. 계단참은 유리문까지 3m, 옆 기둥 샘플은 중심선상 여유가 1.1m다.
    assert.ok(d > (u === -69 ? 6.9 : v === 74 ? 1 : 3), 'camera too close at ' + [u, v]);
    const sight = new Raycaster(eye, target.clone().sub(eye).normalize(), .12, d);
    sight.ray.origin.y -= station.y;
    assert.equal(sight.intersectObject(scene, true).length, 0, 'occluded at ' + [u, v]);
  }
  // 이동은 실제 키 입력 경로를 양방향으로 밟는다. 이 구간은 위에서
  // 차도와 청크 보도가 계단에 겹치지 않는 것을 별도로 검사했다.
  const person = { position: new Vector3(), rotation: { set() {} },
    userData: Object.fromEntries(['la', 'ra', 'll', 'rl'].map(k => [k, { rotation: {} }])) };
  for (const u of lanes) {
    const start = world(u, 98);
    const pos = new Vector3(start.x, ground(start.x, start.z), start.z);
    const st = { pos, vy: 0, yaw: 0, walkPhase: 0, camYaw: ry, onGround: true };
    const keys = new Set(['KeyW']);
    const { updateWalk } = createWalking([coll, st, {}, {}, keys, new Vector3()],
      [ground, support, () => {}, () => person], {});
    for (const dir of [1, -1]) {
      if (dir < 0) {
        const target = pos.clone();
        target.y += 1.6;
        const eye = target.clone().add(new Vector3(-s * 6.73, 1.93, -c * 6.73));
        createWalkCamera(coll)(eye, target, 1 / 30);
        const v = (eye.x - x) * s + (eye.z - z) * c;
        assert.ok(v > 62.09 && eye.distanceTo(target) > 1.5, 'camera through upper doors ' + u);
        keys.add('ShiftLeft');
        st.camYaw += Math.PI;
      }
      const speed = dir > 0 ? 1.4 : 5, n = Math.ceil(34 * 30 / speed);
      for (let i = 0; i < n; ++i) {
        const before = pos.y, level = support(pos.x, pos.z);
        updateWalk(34 / (speed * n));
        const next = support(pos.x, pos.z);
        // 5 m/s × 31.33% / 30 Hz. 하행은 중력에 의해 발이 바닥을 뒤따른다.
        assert.ok(Math.abs(next - level) < .053 && Math.abs(pos.y - next) < .05, 'stair surface ' + [u, dir, i]);
        assert.ok(st.onGround && Math.abs(pos.y - before) < .08, 'step jump ' + [u, dir, i]);
      }
      const end = world(u, dir > 0 ? 64 : 98);
      assert.ok(Math.hypot(pos.x - end.x, pos.z - end.z, pos.y - support(end.x, end.z)) < .01,
        'stair route ' + [u, dir]);
    }
  }
  assert.ok(roads && buildings && ramp > 30);
  console.log('[PASS] Yongsan Station', { exits: exits.length, roads, buildings, ramp });
} finally { lm.dispose(); }
assert.equal(coll.viewWalls, undefined, 'discard the station camera walls');
