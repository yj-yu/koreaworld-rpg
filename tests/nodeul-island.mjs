import assert from 'node:assert/strict';
import { Raycaster, Vector3 } from 'three';
import { heightAt } from '../scripts/bake-props.mjs';
import { ChunkCollider } from '../src/streamer.js';
import { loadLandmarks } from './helpers/landmark-block.mjs';

const id = 'nodeul-island';
const { lm, models } = await loadLandmarks(new ChunkCollider(), m => m.id === id, heightAt);
const e = lm.get(id);
await lm.ensureNear(e);
lm.update(e);
const g = e.nearGroup, spec = models.specs.NODEUL_SPEC;
g.updateMatrixWorld(true);
assert.equal(e.farMesh, null);
assert.equal(e.footprints.length, 2);
assert.equal(g.children.length, 5);
const c = Math.cos(spec.ry), s = Math.sin(spec.ry);
function hit(x, y, z, dx, dy) {
  const p = new Vector3(x * c + z * s, y, -x * s + z * c).add(g.position);
  const d = new Vector3(dx * c, dy, -dx * s);
  return new Raycaster(p, d).intersectObjects(g.children, false)[0]?.distance ?? Infinity;
}
const near = (a, b) => assert.ok(Math.abs(a - b) < .003, a + ' / ' + b);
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
lm.dispose();
console.log('[PASS] Nodeul Island soffits, shopfronts and roof access');
