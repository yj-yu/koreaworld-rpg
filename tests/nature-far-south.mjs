// The shared mesh of public/nature far from the origin: shapes keep their size on the south coast, and sites with different anchors meet in the right place
import assert from 'node:assert/strict';
import * as THREE from 'three';
import * as NS from '../src/three-ns.js';
import { naturePool, sculpt } from '../public/nature/kit.js';

const X = 91234.5;
const Z = 389876.25;
const grey = [.5, .5, .5];
const post = (x, z, ...anchor) => sculpt().at(x, 0, z).box(0, 0, 0, .05, 1, .05, grey).done(...anchor);

const scene = new THREE.Scene();
const pool = naturePool(NS, scene);
const near = post(X, Z, Math.round(X), Math.round(Z));
const other = post(X + 40, Z - 25, Math.round(X + 40), Math.round(Z - 25));
const plain = post(3, 4); // without an anchor, as before
assert.equal(pool.show([{ id: 'a', g: near }, { id: 'b', g: other }]), near.n + other.n);

const mesh = pool.mesh;
const at = mesh.geometry.attributes.position;
const width = (from, axis) => {
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = from; i < from + near.n; i++) {
    lo = Math.min(lo, at.array[i * 3 + axis]);
    hi = Math.max(hi, at.array[i * 3 + axis]);
  }
  return { size: hi - lo, middle: (hi + lo) / 2 + mesh.position.getComponent(axis) };
};
for (const [from, x, z] of [[0, X, Z], [near.n, X + 40, Z - 25]]) {
  for (const [axis, place] of [[0, x], [2, z]]) {
    const w = width(from, axis);
    assert(Math.abs(w.size - .05) < 1e-4, `a post of 5 cm is ${w.size} m wide`);
    assert(Math.abs(w.middle - place) < 1e-3, `${w.middle} against ${place}`);
  }
}
// culling follows the mesh
const ball = mesh.geometry.boundingSphere.clone().applyMatrix4(mesh.matrixWorld);
assert(ball.containsPoint(new THREE.Vector3(X, .5, Z)) && ball.containsPoint(new THREE.Vector3(X + 40, .5, Z - 25)) && ball.radius < 40);

pool.show([{ id: 'c', g: plain }]);
assert(Math.abs(width(0, 0).middle - 3) < 1e-3 && mesh.position.x === 0);
assert.equal(pool.show([]), 0);
console.log('[OK] shared mesh keeps its precision on the south coast');
