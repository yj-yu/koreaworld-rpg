// Inspect the built conservatory, including openings along its three different grids.
import assert from 'node:assert/strict';
import { Raycaster, Triangle, Vector3 } from 'three';
import { ChunkCollider } from '../src/streamer.js';
import { loadLandmarks } from './helpers/landmark-block.mjs';

const id = 'botanic-greenhouse', coll = new ChunkCollider();
const { lm, models } = await loadLandmarks(coll, m => m.id === id, () => 27);
const { WATER_UV } = await import('../src/landmarks/index.js');
const o = models.specs.BOTANIC_SPEC, entry = lm.get(id);
await lm.ensureNear(entry);
lm.update(entry);
const group = entry.nearGroup;
group.updateMatrixWorld(true);
assert.ok(group.visible);
assert.equal(entry.footprints.length, 1);
const foot = entry.footprints[0];
assert.equal(foot.x1 - foot.x0, 94);
assert.equal(foot.z1 - foot.z0, 94);
assert.equal(group.children.length, 5);
const tri = new Triangle(), center = new Vector3(), norm = new Vector3();
let count = 0, area = 0, panes = 0, high = 0, radial = 0, long = 0;
for (const mesh of group.children) {
  const { position: p, uv } = mesh.geometry.attributes;
  assert.equal(mesh.castShadow, mesh.material === lm.mats.accent);
  count += p.count / 3;
  for (let i = 0; i < p.count; i++) {
    high = Math.max(high, p.getY(i));
    const radius = Math.hypot(p.getX(i), p.getZ(i));
    assert.ok(radius <= o.Rrim + .001);
    // 기단 아래 조명 띠만 충돌선보다 2cm 더 나온다.
    const extra = p.getY(i) < o.plinthTop && mesh.material === lm.mats.glow ? .02 : 0;
    if (p.getY(i) <= 3) assert.ok(radius <= (foot.x1 - foot.x0) / 2 + extra + .001);
    if (mesh.material !== lm.mats.glass) continue;
    // No lit office window may enter the roof or the envelope.
    assert.ok(Math.abs(uv.getX(i) - WATER_UV[0]) < .09 && Math.abs(uv.getY(i) - WATER_UV[1]) < .07);
    if (i % 3) continue;
    tri.a.fromBufferAttribute(p, i);
    tri.b.fromBufferAttribute(p, i + 1);
    tri.c.fromBufferAttribute(p, i + 2);
    tri.getMidpoint(center);
    tri.getNormal(norm);
    const r = Math.hypot(center.x, center.z);
    if (r > 45 && center.y <= o.rimY - o.fascia) {
      assert.ok((norm.x * center.x + norm.z * center.z) / r > .98, 'reversed wall');
      area += tri.getArea();
      panes++;
    } else if (r > o.oculusR) {
      assert.ok(norm.y > .8, 'folded cushion');
      // 길쭉한 막의 긴 변은 대부분 중앙에서 외곽으로 향한다.
      for (const [a, b] of [[tri.a, tri.b], [tri.b, tri.c], [tri.c, tri.a]]) {
        const length = Math.hypot(a.x - b.x, a.z - b.z);
        if (length <= 4) continue;
        long++;
        if (Math.abs(Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z)) > .8 * length) radial++;
      }
    }
  }
}
assert.equal(panes, 3180);
assert.ok(radial > .75 * long, '방사형 지붕 막');
assert.ok(Math.abs(area - 5654) < 5654 * .03);
assert.ok(count < 20000 && Math.abs(high - o.rimY) < .001);

function cast(a, r, h, dr, dy) {
  const x = Math.cos(a), z = Math.sin(a);
  const pos = new Vector3(x * r, h, z * r).add(group.position);
  const ray = new Raycaster(pos, new Vector3(x * dr, dy, z * dr));
  return ray.intersectObjects(group.children, false)[0];
}
function hit(a, r, h, dr, dy) {
  const first = cast(a, r, h, dr, dy);
  assert.ok(first, 'open shell at ' + [a, r, h]);
  return first;
}
// 중앙 유리 둘레와 서쪽, 북동쪽 금속 띠. 양옆 2.5m부터는 다시 지붕 막이다.
const roofAt = (a, r) => hit(a, r, 30, 0, -1).object.material;
assert.ok(roofAt(.2, 3.5) === lm.mats.glass);
for (const a of [Math.PI, 7 * Math.PI / 4]) {
  assert.ok(roofAt(a, 5) === lm.mats.metal);
  for (const r of [13, 26, 43]) for (const s of [-2.5, -1.5, 0, 1.5, 2.5]) {
    const material = roofAt(a + Math.atan2(s, r), Math.hypot(r, s));
    assert.ok(material === (Math.abs(s) < 2 ? lm.mats.metal : lm.mats.glass));
  }
}
// 중앙 유리, 테두리, 막의 이음새와 외곽 띠를 따라 틈이 없는지 살핀다.
for (let i = 0; i < o.segs; i++) {
  const a = (i + .11) * 2 * Math.PI / o.segs;
  for (const r of [.2, 3.96, 4.01, 6.08, 6.14, 7.2, 9.75, 9.86, 15.38, 37.33, 43.9, 44.3, 45.4]) {
    const roof = hit(a, r, 30, 0, -1);
    assert.ok(roof.distance < 12.9 && roof.distance >= 5);
  }
  const vertex = i * 2 * Math.PI / o.segs;
  assert.ok(hit(vertex, o.R0 + .05, o.baseTop + .005, 0, -1).distance < .006);
  const wall = hit(a, 52, 11.3, -1, 0);
  assert.ok(wall.distance > 5 && wall.distance < 6.65);
  const cap = hit(a, 45.4, 17.9, 0, 1);
  assert.ok(cap.distance > .7 && cap.distance < 5.4);
}
// 항공사진에 맞춘 기둥의 추정 방향. 서쪽과 북동쪽 분리선 양옆은 기둥을 나눠 세운다.
const rad = d => d * Math.PI / 180;
for (const [height, angles] of [
  [25, [182.5, 225.9, 269.1, 312.5]],
  [20.6, [317.5, 361.5, 405.5, 449.5, 493.5, 537.5]],
]) {
  for (let i = 0; i < angles.length; i++) {
    const a = rad(angles[i]), leg = hit(a, 52, 8, -1, 0);
    assert.ok(leg.distance < 5.6 && leg.object.material === lm.mats.glow);
    if (!i) continue;
    // 꽃잎 정점, 가로대, 그 옆의 빈 공간이 실제로 구분돼야 한다.
    const mid = rad((angles[i - 1] + angles[i]) / 2);
    const crown = hit(mid, 49.45, 30, 0, -1);
    assert.ok(Math.abs(30 - crown.distance - height) < .03);
    assert.ok(hit(mid, 47.6, 30, 0, -1).distance < 11);
    assert.ok(!cast(mid + rad(3), 47.6, 30, 0, -1));
    const lip = hit(mid, 45.4, height - 1.815, 0, 1);
    assert.ok(lip.distance < .016);
  }
}
lm.dispose();
console.log('[PASS] Seoul Botanic Park conservatory', { panes, area, count });
