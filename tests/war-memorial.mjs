import assert from 'node:assert/strict';
import { Raycaster, Vector3 } from 'three';
import { heightAt } from '../scripts/bake-props.mjs';
import { ChunkCollider } from '../src/streamer.js';
import { loadLandmarks } from './helpers/landmark-block.mjs';

const id = 'war-memorial';
const { lm, models } = await loadLandmarks(new ChunkCollider(), m => m.id === id, heightAt);
const e = lm.get(id);
await lm.ensureNear(e);
lm.update(e);
const g = e.nearGroup;
g.updateMatrixWorld(true);
const { ry, plaza } = models.specs.WAR_MEMORIAL_SPEC;
const c = Math.cos(ry), s = Math.sin(ry);
const point = (x, y, z) => new Vector3(c * x + s * z, y, c * z - s * x).add(g.position);
const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0));
function top(x, z) {
  ray.ray.origin.copy(point(x, .4, z));
  return ray.intersectObjects(g.children, false)[0]?.point.y - g.position.y;
}
const near = (a, b, where) => assert.ok(Math.abs(a - b) < .001, where + ': ' + a + ' / ' + b);

// The eight long motifs alternate with eight short ones. Probe the cut-out, both shoulders
// and both sides of the shared radial seam. A mirrored back face is invisible to this ray.
for (let i = 0; i < 16; i++) {
  const angle = i * Math.PI / 8, sn = Math.sin(angle), cs = Math.cos(angle);
  const sample = (x, z) => top(x * cs + z * sn, plaza.z + z * cs - x * sn) - plaza.y;
  const [tip, notch, arm, shoulder] = i % 2 ? [25, 24, 2, 22.8] : [32, 30, 1, 27.25];
  near(sample(0, tip), .02, 'tip ' + i);
  near(sample(0, notch), 0, 'notch ' + i);
  near(sample(0, tip + 2), 0, 'rim ' + i);
  for (const side of [-1, 1]) {
    near(sample(side * arm, notch), .02, 'arm ' + i);
    near(sample(side * 3.1, shoulder), .02, 'shoulder ' + i);
    for (const z of [13, 17, 22, 26, 27.5, 27.7, 29]) {
      const x = z * Math.tan(Math.PI / 16);
      for (const d of [-.21, .21]) near(sample(side * (x + d), z), .02, 'seam ' + i);
    }
  }
}

// The plaza should reach the top edge of the retaining wall, including the middle of each facet.
for (let i = 0; i < 48; i++) {
  const angle = (i + .5) * Math.PI / 24;
  const radius = plaza.r * Math.cos(Math.PI / 48) - .01;
  near(top(radius * Math.sin(angle), plaza.z + radius * Math.cos(angle)), plaza.y, 'paving rim ' + i);
}

// Forecourt joints must not pierce the round paving or the grass on either flank.
for (const z of [18, 28, 38, 48]) for (const side of [-1, 1]) {
  near(top(side * 14, z), plaza.y, 'paving');
  near(top(side * 50, z), plaza.y, 'lawn');
}

// Test the full width where the steps meet the circular edge, then compare real treads to the walk surface.
const start = plaza.z + plaza.r - .6;
for (const x of [-10, -9.02, -8.9, 8.9, 9.02, 10]) {
  for (const dz of [-.67, -.45, -.2, .05]) assert.ok(top(x, start + dz) > plaza.y - .1, 'landing ' + x);
}
for (const x of [-8.9, 0, 8.9]) for (let i = 0; i < 36; i++) {
  const end = start + (i + 1) * 26.4 / 36;
  const y = top(x, end - .12);
  const p = point(x, 0, end - .12);
  assert.ok(Math.abs(y + g.position.y - lm.platformAt(p.x, p.z)) < .085, 'step ' + i);
  const face = new Raycaster(point(x, y - .05, end + .03), new Vector3(-s, 0, -c));
  near(face.intersectObjects(g.children, false)[0]?.distance, .03, 'riser ' + i);
}
lm.dispose();
console.log('PASS War Memorial plaza, landings and stairs');
