// 가로등 보도 스냅 회귀 테스트, 차도 침범 0건, 교차로 진입부 회피, 교량 제외, 간격/상한
// 사용: node tests/streetlights.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { OneMinusDstColorFactor, Scene } from 'three';
import { placeStreetlights, segD, PAD, ARM, GAP, SPACING, FOOT_CLEAR } from '../src/props/streetlight-placement.js';
import { createStreetlights, setTrafficMeta } from '../src/props/streetlights.js';
import { CHUNK_SIZE } from '../src/chunk-format.js';
import { WORKER_TABLES } from '../src/worker-tables.js'; // 워커 상수 표는 init 메시지로
import '../scripts/lib/world-static.mjs'; // [JS-DIET] SEOUL_HERO_LANDMARKS ← public/data/world-static.json

// 600m 격자: c=1 간선(30m) 2개 교차 + c=2 보조간선(20m) + c=4 이면도로(8m) + c=1 교량
const roads = [
  { c: 1, w: 30, pts: [[-300, 0], [-100, 2], [100, -3], [300, 0]] },
  { c: 1, w: 30, pts: [[0, -300], [0, 300]] },
  { c: 2, w: 20, pts: [[-300, 150], [300, 170]] },
  { c: 4, w: 8, pts: [[150, -300], [150, 300]] },
  { c: 4, w: 8, pts: [[-300, -120], [300, -120]] },
  { c: 1, w: 26, bridge: true, pts: [[-300, -220], [300, -220]] },
];
globalThis.postMessage = (...a) => globalThis.self?.postMessage(...a); // [6c7b890f] 워커가 전역 postMessage 직접 호출
const slope = (x, z) => 20 + 0.03 * x - 0.02 * z;
const lamps = placeStreetlights({
  roads, cx: 0, cz: 0, R: 420, maxCount: 600,
  heightAt: slope, coverAt: () => 0, isBlocked: () => false,
});
assert.ok(lamps.length >= 40, `expected ≥ 40 lamps, got ${lamps.length}`);

const segs = [];
for (const r of roads) for (let i = 1; i < r.pts.length; i++) {
  segs.push({ w: r.w, ax: r.pts[i - 1][0], az: r.pts[i - 1][1], bx: r.pts[i][0], bz: r.pts[i][1], bridge: r.bridge });
}
let intrusions = 0;
for (const p of lamps) {
  for (const s of segs) if (segD(p.x, p.z, s)[0] < s.w / 2 + PAD - 1e-6) intrusions++;
  // 지반 밀착: 보도 연석 높이(+0.42~0.44)만큼만 지형 위
  const dy = p.y - slope(p.x, p.z);
  assert.ok(dy > 0.4 && dy < 0.45, `ground snap drift ${dy}`);
  // 헤드는 암 길이만큼 차도 쪽, 자기 기준 도로에 더 가까워야 함
  assert.ok(Math.abs(Math.hypot(p.hx - p.x, p.hz - p.z) - ARM) < 1e-6, 'arm offset');
  assert.ok(Math.abs(Math.cos(p.yaw) - (p.hx - p.x) / ARM) < 1e-6 && Math.abs(-Math.sin(p.yaw) - (p.hz - p.z) / ARM) < 1e-6, 'yaw faces road');
  assert.ok(p.c === 1 || p.c === 2, 'only arterial classes');
}
assert.equal(intrusions, 0, `차도 침범 ${intrusions}건`);
// 교량 데크 위 0건
assert.ok(!lamps.some(p => Math.abs(p.z + 220) < 13 + 0.9 + 0.5 && Math.abs(p.x) < 300 && segD(p.x, p.z, segs.at(-1))[0] < 16), 'no lamps on bridge');
// 최소 간격
for (let i = 0; i < lamps.length; i++) for (let j = i + 1; j < lamps.length; j++) {
  assert.ok(Math.hypot(lamps[i].x - lamps[j].x, lamps[i].z - lamps[j].z) >= GAP - 1e-6, 'lamp spacing');
}
// 상한, 차단 콜백
// A road drawn wider than its data: the lamps step out to the drawn kerb, and stay away where there is none.
{
  const drawn = half => placeStreetlights({ roads: [{ c: 1, w: 14, pts: [[-150, 0], [150, 0]] }], cx: 0, cz: 0, R: 420, maxCount: 600, heightAt: () => 0, coverAt: () => 0, isBlocked: () => false, asphaltAt: (x, z) => Math.abs(z) < half });
  const plain = drawn(7), wide = drawn(9.6);
  assert.ok(plain.length > 8 && plain.every(l => Math.abs(l.z) < 8), 'narrow road keeps its lamps');
  assert.equal(wide.length, plain.length, 'no lamp is lost');
  assert.ok(wide.every(l => Math.abs(l.z) >= 9.9 && Math.abs(l.z) < 11 && Math.abs(l.hz) < Math.abs(l.z)), 'lamps stand behind the drawn kerb and reach over the road');
  assert.equal(drawn(40).length, 0, 'no lamp on asphalt');
}
assert.equal(placeStreetlights({ roads, cx: 0, cz: 0, R: 420, maxCount: 7, heightAt: slope, coverAt: () => 0, isBlocked: () => false }).length, 7);
assert.equal(placeStreetlights({ roads, cx: 0, cz: 0, R: 420, maxCount: 600, heightAt: slope, coverAt: () => 3, isBlocked: () => false }).length, 0, 'water cover blocks');
assert.equal(placeStreetlights({ roads, cx: 0, cz: 0, R: 420, maxCount: 600, heightAt: slope, coverAt: () => 0, isBlocked: () => true }).length, 0, 'isBlocked blocks');
const straight = { c: 1, w: 30, pts: [[0, 0], [128, 0]], sidewalkRuns: [[[30, 0], [60, 0]]] };
const trimmed = { roads: [straight], cx: 0, cz: 0, R: 150, maxCount: 20, heightAt: slope, coverAt: () => 0 };
assert.deepEqual(placeStreetlights({ ...trimmed, isBlocked: () => false }).map(p => p.x), [48, 48]);
assert.equal(placeStreetlights({ ...trimmed, isBlocked: (_, z) => Math.abs(Math.abs(z) - 14.6) < 0.25 }).length, 0, 'arm sweep catches an obstacle between base and head');
console.log(`[PASS] R02 streetlights synthetic: ${lamps.length} lamps, 차도 침범 0건, spacing ≥ ${GAP}m (c1 ${SPACING[1]}m / c2 ${SPACING[2]}m)`);

const scene = new Scene();
const traffic = JSON.parse(fs.readFileSync('public/data/traffic-meta.json'));
setTrafficMeta(traffic);
const roadWays = [straight];
const lights = createStreetlights({
  scene, manifest: { origin: { lat: 37.56, lon: 126.97, kx: 88000, kz: 111000 } },
  heightAt: slope, coverAt: () => 0, isLowSpec: () => false,
  streamer: { hasTerrainAt: () => true, roadWaysAround: () => roadWays },
  coll: { push: () => null },
  getPoles: () => [{ x: 3, y: 0, z: 5, yaw: 0 }],
});
lights.update(1, { x: 0, z: 0 }, 'day');
assert.equal(lights.poles.count, 2);
assert.ok(lights.poles.castShadow && lights.poles.receiveShadow);
const bolts = traffic.poleFoot.filter(([c,r,,,s])=>c && s===6 && r<.03);
assert.equal(bolts.length,6);
assert.ok(bolts.every(b=>Math.abs(Math.hypot(b[5],b[7])-.244)<.001));
assert.equal(lights.pools.count, 2);
assert.equal(lights.pools.visible, false);
lights.update(1, { x: 0, z: 0 }, 'night');
assert.equal(lights.pools.visible, true);
// The glint must follow the LED, not the tilted light on the road. Check
// both sides of a cross slope using the actual underside from the model.
const led = traffic.poleParts.find(part => part[8] === 2);
const pool = lights.pools, head = pool.geometry.getAttribute('aType');
// A placement can change again before a hidden light reaches the GPU.
function checkUpload(mesh) {
  assert.ok(mesh.count > 0 && mesh.count < mesh.instanceMatrix.count);
  assert.deepEqual(mesh.instanceMatrix.updateRanges, [{ start: 0, count: 16 * mesh.count }]);
}
checkUpload(lights.poles);
checkUpload(pool);
checkUpload(scene.getObjectByName('alley-light-pools'));
assert.deepEqual(head.updateRanges, [{ start: 0, count: pool.count }]);
assert.equal(pool.geometry.index.count, 12);
assert.equal(pool.material.depthTest, true);
assert.equal(pool.material.depthWrite, false);
assert.equal(pool.material.blendSrc, OneMinusDstColorFactor);
assert.equal(scene.getObjectByName('alley-light-pools').geometry.index.count, 6);
assert.equal(scene.getObjectByName('alley-light-pools').material, pool.material);
for (const [i, lamp] of lights.lamps.entries()) {
  const [dx, dy, dz] = pool.instanceMatrix.array.slice(i * 16 + 12, i * 16 + 15);
  assert.ok(Math.hypot(dx - lamp.hx, dy + head.getX(i) - (lamp.y + led[6] - led[2] * .5), dz - lamp.hz) < .01);
}
const upload = head.version;
roadWays[0] = { ...straight, lit: { tee: true, start: 48, count: 1 } };
lights.update(1, { x: 125, z: 0 }, 'night');
assert.equal(pool.count, 2);
assert.ok(head.version > upload);
checkUpload(scene.getObjectByName('streetlights-tee'));
checkUpload(pool);
assert.deepEqual(head.updateRanges, [{ start: 0, count: pool.count }]);
assert.equal(head.getX(0), 0, 'no false glint between the two LEDs');
assert.equal(head.getX(1), 0);
let released = 0;
for (const mesh of [lights.poles, lights.pools]) {
  for (const resource of [mesh, mesh.geometry, mesh.material]) {
    resource.addEventListener('dispose', () => released++);
  }
}
lights.dispose();
lights.dispose();
assert.equal(scene.children.length, 0);
assert.equal(released, 6, 'both meshes, geometries and materials are released exactly once');

// 실데이터: 시청, 강남역, 여의도 3×3 Near 청크 도로(OSM ODbL) + 건물 외곽, 차도,건물 침범 0건
{
  let built;
  globalThis.self = { postMessage: message => { built = message; } };
  await import('../src/chunk-worker.js');
  self.onmessage({ data: { type: 'init', tables: WORKER_TABLES } });
  const { origin } = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
  const pip = (x, z, f) => {
    let c = false;
    for (let i = 0, n = f.length / 2, j = n - 1; i < n; j = i++) {
      const xi = f[i * 2], zi = f[i * 2 + 1], xj = f[j * 2], zj = f[j * 2 + 1];
      if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;
    }
    return c;
  };
  const spots = { 시청: [37.5665, 126.978], 강남역: [37.4979, 127.0276], 여의도: [37.5219, 126.9245] };
  let total = 0;
  for (const [name, [lat, lon]] of Object.entries(spots)) {
    const cx = (lon - origin.lon) * origin.kx, cz = (origin.lat - lat) * origin.kz;
    const tx0 = Math.floor(cx / CHUNK_SIZE), tz0 = Math.floor(cz / CHUNK_SIZE);
    const ways = [], blds = [];
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const f = `public/chunks/c_${tx0 + dx}_${tz0 + dz}.bin`;
      if (!fs.existsSync(f)) continue;
      const b = fs.readFileSync(f);
      self.onmessage({ data: { type: 'build', buffer: b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), lod: 'near' } });
      assert.equal(built.type, 'built', built.message);
      ways.push(...built.roadSegs);
      blds.push(...built.coll);
    }
    const inBld = (x, z) => blds.some(b => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && pip(x, z, b.pts));
    const got = placeStreetlights({
      roads: ways, cx, cz, R: 420, maxCount: 600,
      heightAt: () => 0, coverAt: () => 0, isBlocked: inBld, requireSidewalk: true,
    });
    const rs = [];
    for (const r of ways) for (let i = 1; i < r.pts.length; i++) {
      rs.push({ c: r.c, w: r.w, ax: r.pts[i - 1][0], az: r.pts[i - 1][1], bx: r.pts[i][0], bz: r.pts[i][1] });
    }
    let bad = 0;
    for (const p of got) {
      // 차도(c <= 5)는 반폭 + PAD 밖, 보행로 선(c >= 6)은 가운데 FOOT_CLEAR 밖(빈 구간 채우기는 보도 가장자리에 둠)
      if (rs.some(s => segD(p.x, p.z, s)[0] < (s.c >= 6 ? FOOT_CLEAR : s.w / 2 + PAD) - 1e-6)) bad++;
      if (inBld(p.x, p.z)) bad++;
    }
    assert.equal(bad, 0, `${name}: 차도/건물 침범 ${bad}건`);
    assert.ok(got.length > 0, `${name}: no arterial streetlights placed`);
    total += got.length;
    console.log(`  ${name}: ${got.length} lamps (roads ${ways.length}, buildings ${blds.length}) 침범 0건`);
  }
  console.log(`[PASS] R02 streetlights real chunks: ${total} lamps, 차도,건물 침범 0건`);
}
