// node tests/wolmi-hak.mjs
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { build, ready, samples } from '../public/coast/wolmi.js';
import { createSolids } from '../public/traffic-ext/moving-solids.js';

const x = (126.595781 - 126.978) * 88237.38064104556, z = (37.5665 - 37.471793) * 110950;
const points = samples({ x, z });
assert(points.length <= 70);
assert(!ready({ x, z, height: () => 0 }), '북측 접근로가 아직 전부 바다다');
assert(ready({ x, z, height: (_, v) => v < z - 21 ? 2.6 : 0 }));

// 인천 해안의 상세 지형에서 남쪽 끝부터 2m마다 잰 동쪽과 서쪽 표고. 평지와 상세 지형을 함께 확인한다.
const profile = [
  4.719, 4.480, 4.763, 4.480, 4.830, 4.480, 4.893, 4.472, 4.921, 4.407, 4.928, 4.307,
  4.868, 4.207, 4.808, 4.107, 4.751, 4.010, 4.711, 3.906, 4.649, 3.646, 4.569, 3.386,
  4.489, 3.126, 4.412, 2.861, 4.352, 2.600, 4.165, 2.600, 3.865, 2.600, 3.565, 2.600,
  3.290, 2.600, 2.917, 2.600, 2.690, 2.600, 2.600, 2.600,
];
for (const detailed of [false, true]) {
  const table = new Map(points.map((p, i) => [p.join(), detailed ? profile[i] : 2.6]));
  const height = (a, b) => table.get(a + ',' + b);
  assert(ready({ x, z, height }));
  const { mesh, solids } = build({ THREE, x, z, height });
  const g = mesh.geometry, p = g.attributes.position;
  const bytes = Object.values(g.attributes).reduce((n, a) => n + a.array.byteLength, g.index.array.byteLength);
  assert(mesh.isMesh && !mesh.children.length && mesh.material.vertexColors && !mesh.material.map);
  assert(g.groups.length === 0 && g.index.count <= 30000 && bytes <= 800000);
  g.computeBoundingBox();
  assert(g.boundingBox.max.x < -.4 && g.boundingBox.min.x > -18.95, '동쪽 보도와 서쪽 물 경계를 비운다');
  assert(g.boundingBox.max.y > 11 && g.boundingBox.max.z - g.boundingBox.min.z > 35);
  for (const a of [p, g.attributes.normal, g.attributes.color]) assert(a.array.every(Number.isFinite));

  // 보행면을 기존 이동 물체 등록부에 놓아도 오목한 모서리에서 발이 빠지지 않아야 한다.
  const decks = createSolids(), parts = [];
  for (const { pts, top, bottom, walkableRoof, rise } of solids) {
    assert(Number.isFinite(top) && Number.isFinite(bottom) && bottom < top);
    if (!walkableRoof) continue;
    const ring = pts.map(([a, b]) => [a - x, b - z]);
    for (let i = 0; i < ring.length; ++i) {
      const [a, b] = ring[i], [c, d] = ring[(i + 1) % ring.length], [e, f] = ring[(i + 2) % ring.length];
      assert((c - a) * (f - d) > (d - b) * (e - c), '반시계 방향의 볼록한 보행면');
    }
    parts.push({ low: bottom, top, rise, pts: ring });
  }
  const entry = decks.add(parts);
  decks.move(entry, x, 0, z, 0, 1);
  mesh.updateMatrixWorld();
  const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0);
  function step(dx, dz, level) {
    const surface = decks.top(x + dx, z + dz, mesh.position.y + 1.2);
    if (level != null) assert(Math.abs(surface - mesh.position.y - level) < .001, '발밑 판정');
    ray.set(new THREE.Vector3(x + dx, mesh.position.y + 1.2, z + dz), down);
    assert(Math.abs(ray.intersectObject(mesh)[0].point.y - surface) < .003, '보이는 바닥과 판정의 높이');
    return surface;
  }
  let last;
  for (let dz = -23.75; dz <= 17.75; dz += .5) {
    const y = step(-13.27, dz);
    if (last != null) assert(Math.abs(y - last) < .09);
    last = y;
  }
  assert(Math.abs(step(-13.27, -23.95) - 2.6) < .08, '북쪽 산책로 입구');
  for (let dx = -14; dx <= -3; dx += .5) for (const dz of [-12, 12]) step(dx, dz);
  for (const dx of [-1, -2.5, -4, -17.5]) step(dx, 0, 0);
  const stage = step(-8, 0, .73);
  assert.equal(decks.topOf(entry, x - 8, z, (detailed ? 4.17 : 2.6) + 4), stage, '늦게 붙은 단상');
  step(-3.59, 2.03, .457);
  decks.remove(entry);
  assert.equal(decks.top(x - 8, z, 4), -Infinity);
  mesh.geometry.dispose();
  mesh.material.dispose();
  console.log('월미도 학공연장 보행 검사 통과', { detailed, triangles: g.index.count / 3, bytes, solids: solids.length });
}
