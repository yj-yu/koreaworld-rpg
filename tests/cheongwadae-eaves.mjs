// The model has its own eave and tile profiles. Test them after the shared
// Korean roof builder emits the four slopes, trim, ridge and hip beams.
import assert from 'node:assert/strict';
import { Raycaster, Vector3 } from 'three';
import { ChunkCollider } from '../src/streamer.js';
import { loadLandmarks } from './helpers/landmark-block.mjs';

const id = 'cheongwadae';
const { lm } = await loadLandmarks(new ChunkCollider(), m => m.id === id, () => 64);
const entry = lm.get(id);
await lm.ensureNear(entry);
lm.update(entry);
const group = entry.nearGroup;
const materials = { ...lm.mats, heritage: entry.heritageMaterial };
group.updateMatrixWorld(true);
assert.ok(group.visible);
assert.equal(group.children.length, 5);
let tris = 0, lightArea = 0;
const lo = [Infinity, Infinity, Infinity], hi = lo.map(v => -v);
for (const mesh of group.children) {
  const { position, normal, color } = mesh.geometry.attributes;
  const p = position.array;
  assert.equal(p.length % 9, 0);
  for (const a of [position, normal, color]) {
    assert.equal(a.count, position.count);
    assert.ok(a.array.every(Number.isFinite));
  }
  tris += p.length / 9;
  for (let i = 0; i < p.length; i++) {
    const j = i % 3;
    lo[j] = Math.min(lo[j], p[i]);
    hi[j] = Math.max(hi[j], p[i]);
  }
  if (mesh.material === lm.mats.glow) for (let i = 0; i < p.length; i += 9) {
    const dx = k => p[i + k] - p[i], dy = k => p[i + k + 1] - p[i + 1];
    lightArea += Math.max(0, dx(3) * dy(6) - dy(3) * dx(6)) / 2;
  }
}
assert.ok(tris <= 5500);
assert.ok(lightArea > 1 && lightArea < 2, 'short eave lights');
assert.deepEqual([...lo, ...hi].map(v => +v.toFixed(3)), [-50.968, -8, -17, 50.968, 23, 31]);

const up = new Vector3(0, 1, 0), down = new Vector3(0, -1, 0), north = new Vector3(0, 0, -1);
function hit(p, direction, material) {
  const ray = new Raycaster(new Vector3(...p).add(group.position), direction);
  const first = ray.intersectObjects(group.children, false)[0];
  assert.ok(first && first.object.material === materials[material], material + ' from ' + p);
  return first.point.sub(group.position);
}
const front = (x, y, m) => hit([x, y, 32], north, m).z;
const top = (x, z) => hit([x, 28, z], down, 'heritage').y;
const close = (a, b) => assert.ok(Math.abs(a - b) < .002, a + ' vs ' + b);
for (let i = 0; i < 16; i++) {
  close(hit([.01, 3.5, 17 + (i + .5) * 14 / 16], down, 'stone').y, 2.6 - i * 5.1 / 16);
}
for (const side of [-1, 1]) {
  close(hit([side * 45, 1, 9], up, 'stone').y, 2.6);
  close(hit([side * 12.5, 21.7, .01], up, 'heritage').y, 22.05);
  close(front(side * 37.8, 5, 'glass'), 11.2175);
  front(side * 37.8, 9.72, 'glow');
  assert.ok(front(side * .19, 4, 'dark') > front(side * .7, 4, 'glass') + .09);
  front(side * 8.8, 12.64, 'glow');
  front(side * 9.3, 7.5, 'stone');
  assert.ok(front(side * 8.8, 4.5, 'dark') > front(side * 9.3, 4.5, 'glass'));
}
for (const p of [[14, 4, 13.5], [.01, 6, -13], [35, 7, 13], [-35, 7, 13], [.01, 4, 17.7]]) {
  const gap = top(p[0], p[2]) - hit(p, up, 'heritage').y;
  assert.ok(gap > .15 && gap < .45, 'soffit must be below the tiles at ' + p);
}
assert.ok(top(1.16, 10.09) > top(1.4, 10.09) + .09);
close(hit([.01, 6, 16.7], up, 'heritage').y, 6.75);
close(front(15.4, 13.05, 'heritage'), 12.57);
lm.dispose();
console.log('[PASS] Cheongwadae entrance, steps, column brackets and roof', { tris, lightArea });
