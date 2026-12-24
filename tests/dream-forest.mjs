// Measure the on-screen tower and clearance above the sloping access path.
import assert from 'node:assert/strict';
import { Raycaster, Triangle, Vector3 } from 'three';
import { heightAt } from '../scripts/bake-props.mjs';
import { ChunkCollider } from '../src/streamer.js';
import { loadLandmarks } from './helpers/landmark-block.mjs';

const id = 'dream-forest-tower', coll = new ChunkCollider();
const { lm, models } = await loadLandmarks(coll, m => m.id === id, heightAt);
const entry = lm.get(id), spec = models.specs.DREAM_FOREST_SPEC;
await lm.ensureNear(entry);
lm.update(entry);
const { nearGroup: group, footprints } = entry;
group.updateMatrixWorld(true);
assert.ok(group.visible && entry.demSynced);
assert.equal(footprints.length, 5);
assert.equal(group.children.length, 5);
const world = (x, y, z) => new Vector3(x, y, z).add(group.position);
const up = (p, dy = 1) => new Raycaster(p, new Vector3(0, dy, 0)).intersectObjects(group.children, false)[0];
const close = (a, b) => assert.ok(Math.abs(a - b) < .01, a + ' vs ' + b);

// The hidden mesh supplies the far batch, including the shaft over the path.
const far = entry.farMesh;
far.updateMatrixWorld(true);
assert.ok(far.geometry.attributes.position.count / 3 <= 130);
for (const [x, y, z, dy, expected] of [
  [11.2, -1, -34.99, 1, 2.154], [10.4, 6, -40, -1, 3.45],
  [8.65, 32, -4.1, 1, 32.7], [10.4, 37, -5.3, -1, 36.4], [6, 3, 1, -1, .3],
]) {
  const ray = new Raycaster(world(x, y, z), new Vector3(0, dy, 0));
  close(ray.intersectObject(far, false)[0].point.y - group.position.y, expected);
  const surfaces = y < 0 ? group.children.filter(m => m.material === lm.mats.glass) : group.children;
  close(ray.intersectObjects(surfaces, false)[0].point.y - group.position.y, expected);
}
for (const z of spec.piers) {
  const ray = new Raycaster(world(19, 2, z), new Vector3(-1, 0, 0));
  close(ray.intersectObject(far, false)[0].point.x - group.position.x, spec.elev.x + .45);
}

// Projecting lintels, shaft, landing, roof shade and the cross beam over a pier.
for (const [x, y, z, dir, target, bucket] of [
  [7.12, 37.9, -10, 1, 38, 'metal'], [-5.16, 41, -23.38, 1, 44.2, 'metal'],
  [13.13, 30, -3, 1, 32.7, 'accent'], [10.4, 37, -5.3, -1, 36.4, 'metal'],
  [-4.1, 3.85, -1.64, 1, 4.3, 'metal'], [9.25, 6.85, -27.02, 1, 9.303, 'metal'],
  [8.65, 32, -4.1, 1, 32.7, 'accent'], [12.29, -1.03, -34.99, 1, 1.4, 'metal'],
  [0, 47, -13.5, 1, 48.42, 'metal'],
]) {
  const hit = up(world(x, y, z), dir);
  assert.ok(hit && hit.object.material === lm.mats[bucket], 'missing face ' + [x, y, z]);
  close(hit.point.y - group.position.y, target);
}
for (let x = 9.56; x < 12.86; x += .16) for (let z = -34.99; z < -33.7; z += .16) {
  const p = world(x, 0, z);
  p.y = heightAt(p.x, p.z) + .05;
  const hit = up(p);
  assert.ok(hit && hit.distance > 2.3, 'access path headroom at ' + [x, z]);
}

// A full window row is a quarter of the shared texture. Count all four walls
// of both rooms. The roof guards must not introduce any more lit panes.
let area = 0, windows = 0, triangles = 0, high = 0;
const tri = new Triangle();
for (const m of group.children) {
  const { position: p, uv, normal } = m.geometry.attributes;
  triangles += p.count / 3;
  for (let i = 0; i < p.count; i += 3) {
    tri.a.fromBufferAttribute(p, i);
    tri.b.fromBufferAttribute(p, i + 1);
    tri.c.fromBufferAttribute(p, i + 2);
    const top = Math.max(tri.a.y, tri.b.y, tri.c.y);
    high = Math.max(high, top);
    if (m.material === lm.mats.glow && normal.getY(i) < -.999) area += tri.getArea();
    if (m.material !== lm.mats.glass) continue;
    const v = [0, 1, 2].map(k => uv.getY(i + k));
    if (tri.a.y >= spec.roofTop - .001) {
      close(Math.max(...v) - Math.min(...v), 0);
    } else if ([spec.deck1, spec.deck2].some(d => Math.abs(tri.a.y - d.y0) < .001 && Math.abs(top - d.y1 + .6) < .001)) {
      close(Math.max(...v) - Math.min(...v), .25);
      windows++;
    }
  }
}
assert.equal(windows, 16);
assert.ok(area > 15 && area < 20, 'downward light area ' + area);
assert.ok(triangles < 2000);
close(high, spec.mastTop);
lm.dispose();
console.log('[PASS] Dream Forest glazing, lift approach, soffits and rooftop', { area, triangles });
