import assert from 'node:assert/strict';
import * as THREE from 'three';
import { shapes } from '../public/visit/rig.js';
import { lantern, small, hanging } from '../public/visit/east/jinju/lanterns.js';
import { FLOATS, KEEP } from '../public/visit/east/jinju/plan.js';

// Look through the opening from both banks. The arch narrows above the jambs.
const gate = shapes(THREE);
lantern(gate, 1, 'gate', 1);
const mesh = new THREE.Mesh(gate.finish(false), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
for (const s of [-1, 1]) {
  const hit = (x, y) => new THREE.Raycaster(new THREE.Vector3(x, y, 5 * s),
    new THREE.Vector3(0, 0, -s)).intersectObject(mesh).length > 0;
  assert.equal(hit(0, .65), false);
  assert.equal(hit(0, 1.5), false);
  assert.equal(hit(.65, 1.5), true);
  assert.equal(hit(1, .65), true);
  assert.equal(hit(0, 1.8), true);
}
mesh.geometry.dispose();
mesh.material.dispose();

// On a slope and off axis, paper tags must leave room for a pedestrian.
const tunnel = shapes(THREE);
hanging(tunnel, 0, [1, 2, -1], [34.6, 5, 24.2], 12, 2.7);
const path = tunnel.finish(false);
const { position, aWave } = path.attributes;
let lit = 0;
for (let i = 0; i < position.count; i++) {
  if (aWave.getX(i) >= 0) continue;
  const along = .8 * (position.getX(i) - 1) + .6 * (position.getZ(i) + 1);
  const height = position.getY(i) - (2 + 3 * along / 42);
  assert.ok(height > 2.05 && height < 2.71);
  lit++;
}
assert.ok(lit > 0 && lit < position.count, 'lanterns glow, supports do not');
path.dispose();

// One batch with the full site inventory, including personal lantern slots.
const t = shapes(THREE);
for (const [i, [kind, , , scale]] of FLOATS.entries()) lantern(t, i + 1, kind, scale);
for (let i = 0; i < KEEP; i++) small(t, FLOATS.length + i + 1, i);
hanging(t, 0, [0, 0, 0], [42, 0, 0], 12, 2.7);
assert.equal(t.lit, 0);
const g = t.finish(false);
const bones = new Set();
for (let i = 0; i < g.attributes.position.count; i++) {
  bones.add(g.attributes.skinIndex.getX(i));
  assert.ok(new THREE.Vector3().fromBufferAttribute(g.attributes.normal, i).length() > .98);
}
assert.equal(bones.size, FLOATS.length + KEEP + 1);
assert.ok(g.attributes.position.array.every(Number.isFinite));
const bytes = Object.values(g.attributes).reduce((sum, a) => sum + a.array.byteLength, 0);
assert.ok(t.triangles <= 7138 && bytes <= 728076, 'stay within the original WebGL buffer budget');
console.log('Jinju lanterns', t.triangles, 'triangles,', bytes, 'bytes');
g.dispose();
