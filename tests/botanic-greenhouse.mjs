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
assert.equal(group.children.length, 5);
const tri = new Triangle(), center = new Vector3(), norm = new Vector3();
let count = 0, area = 0, panes = 0, high = 0;
for (const mesh of group.children) {
  const { position: p, uv } = mesh.geometry.attributes;
  assert.equal(mesh.castShadow, mesh.material === lm.mats.accent);
  count += p.count / 3;
  for (let i = 0; i < p.count; i++) {
    high = Math.max(high, p.getY(i));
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
    } else if (r > o.oculusR) assert.ok(norm.y > .8, 'folded cushion');
  }
}
assert.equal(panes, 3180);
assert.ok(Math.abs(area - 5654) < 5654 * .03);
assert.ok(count < 20000 && Math.abs(high - o.rimY) < .001);

function hit(a, r, h, dr, dy) {
  const x = Math.cos(a), z = Math.sin(a);
  const pos = new Vector3(x * r, h, z * r).add(group.position);
  const ray = new Raycaster(pos, new Vector3(x * dr, dy, z * dr));
  const first = ray.intersectObjects(group.children, false)[0];
  assert.ok(first, 'open shell at ' + [a, r, h]);
  return first;
}
// Probe the central skylight, interior seams, clipped cells and fascia.
for (let i = 0; i < o.segs; i++) {
  const a = (i + .11) * 2 * Math.PI / o.segs;
  for (const r of [.2, 6.08, 6.14, 7.2, 15.38, 37.33, 48.66, 49.84]) {
    const roof = hit(a, r, 30, 0, -1);
    assert.ok(roof.distance < 12.9 && roof.distance >= 5);
  }
  const vertex = i * 2 * Math.PI / o.segs;
  assert.ok(hit(vertex, o.R0 + .05, o.baseTop + .005, 0, -1).distance < .006);
  assert.ok(hit(vertex, o.Rw - .002, o.rimY - o.fascia - .015, 0, 1).distance < .016);
  assert.ok(hit(a, 52, 11.3, -1, 0).distance < 5.3);
}
for (let i = 0; i < 10; i++) {
  const joint = hit(i * Math.PI / 5, 52, 16, -1, 0);
  assert.ok(joint.distance < 3.2 && joint.object.material === lm.mats.metal);
}
lm.dispose();
console.log('[PASS] Seoul Botanic Park conservatory', { panes, area, count });
