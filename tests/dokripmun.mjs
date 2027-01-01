import assert from 'node:assert/strict';
import { Raycaster, Vector3 } from 'three';
import { heightAt } from '../scripts/bake-props.mjs';
import { ChunkCollider } from '../src/streamer.js';
import { loadLandmarks } from './helpers/landmark-block.mjs';

const id = 'dokripmun', coll = new ChunkCollider();
const { lm, models } = await loadLandmarks(coll, m => m.id === id, heightAt);
const e = lm.get(id);
await lm.ensureNear(e);
lm.update(e);
const g = e.nearGroup, o = models.specs.DOKRIPMUN_SPEC;
g.updateMatrixWorld(true);
assert.equal(e.footprints.length, 4);
assert.equal(g.children.length, 4);
const c = Math.cos(o.ry), s = Math.sin(o.ry);
const local = (x, y, z) => new Vector3(c * x + s * z, y, c * z - s * x);
const point = (x, y, z) => local(x, y, z).add(g.position);
const ray = (p, dy, dz) =>
  new Raycaster(p, local(0, dy, dz)).intersectObjects(g.children, false)[0]?.distance ?? Infinity;
const near = (a, b) => assert.ok(Math.abs(a - b) < .003, a + ' / ' + b);

for (const face of [-1, 1]) {
  const depth = (x, y) => 5 - ray(point(face * x, y, face * 5), 0, -face);
  // 앞뒤 이맛돌의 오얏꽃, 양쪽 기둥에서 이어지는 홍예석과 줄눈.
  const flower = depth(.01, 7.38);
  near(flower, 3.316);
  assert.ok(flower > depth(.26, 7.38) + .04);
  const spring = o.passH - o.passW / 2;
  for (const side of [-1, 1]) {
    const ring = (r, a) => depth(side * r * Math.cos(a), spring + r * Math.sin(a));
    for (const deg of [6, 19, 32, 45, 58, 70]) {
      const a = deg * Math.PI / 180;
      near(ring(2.1, a), o.D / 2 + .13);
      near(ring(2.7, a), o.D / 2);
      assert.equal(ring(1.4, a), -Infinity);
    }
    near(ring(2.1, Math.PI / 14), o.D / 2 + .115);
    // 홍예석 아랫면이 벽 앞에서 통로 안쪽까지 끊김 없이 이어진다.
    const vault = z => ray(point(side * .95, 1, face * z), 1, 0);
    near(vault(o.D / 2 + .06), vault(.1));
  }
  // Seen from outside, the plaques read right to left on both sides.
  // Sample a stroke and its negative space on each of the three characters.
  for (const [x, y] of [[-1.65, 12.6], [.4, 12.54], [1.25, 12.45]])
    assert.equal(depth(x, y) > 3.08, face === 1);
  for (const [x, y] of [[-1.75, 12.15], [.45, 11.75], [1.75, 12.64]])
    assert.equal(depth(x, y) > 3.08, face === -1);
  for (const side of [-1, 1]) {
    const x = side * 3.75;
    for (const t of [-1, 1]) {
      near(depth(x + t * .25, 12.25), 3.03);
      near(depth(x + t * .75, 12.75), 2.98);
      assert.ok(depth(x + t * .75, 11.75) > 2.99);
    }
    near(15 - ray(point(side * 5.25, 15, face * 2.75), -1, 0), 14.28);
  }
  for (let x = -5.9; x < 6; x += .2)
    near(ray(point(x, 10.6, face * 3.4), 1, 0), .1);
  for (const x of [-1.4, 0, 1.4]) {
    const p = point(x, 0, face * 8);
    p.y = heightAt(p.x, p.z) + 1.7;
    assert.ok(ray(p, 0, -face) > 16);
  }
}
near(ray(point(0, 1, 0), 1, 0), 5.75);
near(ray(point(.35, 1, 0), 1, 0), 5.8);
for (const { lx, lz } of o.pillars) {
  near(4 - ray(point(lx, 4, lz), -1, 0), 2.95);
  near(4 - ray(point(lx + .8, 4, lz), -1, 0), .5);
}
for (let z = -8; z <= 8; z += .25) {
  for (const x of [-1.4, 0, 1.4]) {
    const p = point(x, 0, z);
    p.y = heightAt(p.x, p.z);
    assert.ok(!coll.push(p, .35, p.y));
  }
}
lm.dispose();
console.log('[PASS] Dongnimmun inscriptions, flags, passage and Yeongeunmun pillar bases');
