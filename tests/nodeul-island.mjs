import assert from 'node:assert/strict';
import { Raycaster, Vector3 } from 'three';
import { heightAt } from '../scripts/bake-props.mjs';
import { ChunkCollider } from '../src/streamer.js';
import { loadLandmarks } from './helpers/landmark-block.mjs';

const id = 'nodeul-island', coll = new ChunkCollider();
const { lm, models } = await loadLandmarks(coll, m => m.id === id, heightAt);
const e = lm.get(id);
await lm.ensureNear(e);
lm.update(e);
const g = e.nearGroup, spec = models.specs.NODEUL_SPEC;
g.updateMatrixWorld(true);
assert.equal(e.farMesh, null);
assert.equal(e.footprints.length, 8);
assert.deepEqual(e.footprints.slice(0,2).map(f => f.top), [e.y + spec.east.h, e.y + spec.west.h]);
assert.equal(g.children.length, 5);
const c = Math.cos(spec.ry), s = Math.sin(spec.ry);
function hit(x, y, z, dx, dy) {
  const p = new Vector3(x * c + z * s, y, -x * s + z * c).add(g.position);
  const d = new Vector3(dx * c, dy, -dx * s);
  return new Raycaster(p, d).intersectObjects(g.children, false)[0]?.distance ?? Infinity;
}
const near = (a, b, tolerance = .003) => assert.ok(Math.abs(a - b) < tolerance, a + ' / ' + b);
for (const [x, z, h] of [[1, -1, 5.48], [1, 0, 5.4], [1, 15, 4.56], [1, 16.1, 4.46], [8.5, 14.5, 4.72], [3.45, -8, 6.68], [-7.45, -8, 5.58]])
  near(hit(x, 1.7, z, 0, 1), h - 1.7);
for (const z of [-14, -8, -4, 0, 2]) {
  near(hit(0, 1.8, z, 1, 0), 3.775);
  near(hit(0, 1.8, z, -1, 0), 7.675);
  near(hit(4.38, 6.35, z, 0, -1), .35);
  near(hit(-8.22, 5.45, z, 0, -1), .27);
}
for (let z = 3.35; z < 8.25; z += .1) {
  assert.ok(hit(-11, 11.6, z, -1, 0) > 4, 'blocked at ' + z);
  near(hit(-13, 11.65, z, 0, -1), 11.65 - spec.west.h);
}
for (const z of [3.25, 8.3]) near(hit(-11, 11.6, z, -1, 0), 1.61);
// March on both sides of the tread centre line. Check the rendered height,
// headroom, and the actual collision response, including the top opening.
const point = (x, y, z) => new Vector3(x * c + z * s, y, z * c - x * s).add(g.position);
for (const x of [-6.94, -6.25, -5.57]) {
  const path = [[25.1,.12], [23.55,.22], [22.4,.32], [21.86,.32], [18,.36], [13.08,.36]];
  for (let i = 1; i <= 31; i++) {
    const z = 13 - (i - .5) * .285 - (i < 16 ? 0 : i === 16 ? .4825 : .965);
    path.push([z, .36 + i * 5.7 / 32]);
  }
  path.push([3.17,6.06], [3.05,6.06], [0,6.06]);
  for (const route of [path, path.slice().reverse()]) {
    let last = route[0][1];
    for (const [z, y] of route) {
      const p = point(x, y, z);
      near(lm.platformAt(p.x, p.z, g.position.y + last, .24), p.y);
      assert.ok(!coll.push(p, .4, p.y), 'blocked on the stair at ' + [x, z]);
      near(hit(x, y + .5, z, 0, -1), .5);
      assert.ok(hit(x, y + .1, z, 0, 1) > 2);
      last = y;
    }
  }
}
// A solid stair end and rail stop side entry. Pass under the high deck
// and over its opening without colliding with the same barriers.
const blocked = (x,y,z) => {
  const p = point(x,y,z);
  return !!coll.push(p, .25, p.y);
};
assert.ok(blocked(-6.25, 1, 3.2) && !blocked(-6.25, 6.06, 3.2));
for (const z of [-3.05, 3.05]) assert.ok(blocked(0, 6.06, z) && !blocked(0, 1, z));
for (const [z,y] of [[5.26,4.635], [8,3.21], [10.86,1.785]]) {
  assert.ok(blocked(-5.08,y,z) && !blocked(-5.08,y+1.3,z));
  for (const x of [-5.08,-7.3]) near(hit(x, y + 1.6, z, 0, -1), .47, .02);
}
// 중앙통로, 뒷문 앞, 북서 모서리와 Gate 4를 그린 바닥과 대조한다.
for (const [x,z,y] of [[-3,13.03,.36],[-3,12.96,.36],[3.08,4,.36],
  [-7.09,-10,.36],[0,-18.99,.36],[0,-19.08,.22],[-3,-21.9,.22],
  [0,-32.8,.24],[-29,-18.35,.22],[-43,-28.68,.24],
  [-38.4,-12,.24],[-44.6,14.5,.24],[-38.4,14.5,.36]]) {
  const p = point(x,y,z);
  near(lm.platformAt(p.x,p.z,p.y,.2),p.y);
  near(hit(x,y+.4,z,0,-1),.4);
  assert.ok(!blocked(x,y+.5,z));
}
near(hit(-43,1.16,11,-1,0),2.15);
for (const z of [13,14.5,16]) assert.ok(hit(-43,1.16,z,-1,0)>3);
lm.dispose();
console.log('[PASS] Nodeul Island soffits, shopfronts and roof access');
