// The parts of a modelled block (public/app-ext/block-parts.js): the same triangles in another order, and no part left out that shows.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { PART, places, seen, split } from '../public/app-ext/block-parts.js';

// 2400 bars on the four walls of a block of 90 by 60 m, turned a little, in steps of 2 mm like the models
const S = .002, pos = [], index = []; let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
for (let i = 0; i < 2400; i++) {
  const side = i % 4, w = .05 + rnd() * .2, h = 1 + rnd() * 4, box = new THREE.BoxGeometry(w, h, .1), g = box.attributes.position, base = pos.length / 3;
  const m = new THREE.Matrix4().makeRotationY(side * Math.PI / 2 + .3).multiply(new THREE.Matrix4().makeTranslation((rnd() - .5) * (side & 1 ? 60 : 90), rnd() * 80, side & 1 ? 45 : 30)), v = new THREE.Vector3();
  for (let k = 0; k < g.count; k++) { v.fromBufferAttribute(g, k).applyMatrix4(m); pos.push(...[v.x + 70, v.y + 2, v.z + 70].map(q => Math.round(q / S))); }
  index.push(...[...box.index.array].map(k => k + base));
}
const lead = [0, 1, 2], page = new Uint32Array([...lead, ...index]), steps = split(page, 3, index.length, pos, 3, S);
let r; do r = steps.next(); while (!r.done);
const parts = r.value, n = parts.least.length, tri = (a, t) => [a[t * 3], a[t * 3 + 1], a[t * 3 + 2]].join();
assert.deepEqual([...page.subarray(0, 3)], lead, 'the block before it is left alone');
assert.deepEqual(Array.from({ length: index.length / 3 }, (_, t) => tri(page, t + 1)).sort(), Array.from({ length: index.length / 3 }, (_, t) => tri(index, t)).sort(), 'the same triangles, wound the same way');
let at = 3; for (let i = 0; i < n; i++) { assert.equal(parts.list[i * PART], at); at += parts.list[i * PART + 1]; }
assert.equal(at, page.length); assert.ok(n > 8 && n < 160, n + ' parts');

const cam = new THREE.PerspectiveCamera(60, 16 / 9, .1, 3000), model = new THREE.Matrix4().makeScale(S, S, S).setPosition(-70, 0, -70), f = new THREE.Frustum(), eye = new THREE.Vector3(), [a, b, c, q] = [0, 1, 2, 3].map(() => new THREE.Vector3());
let sent = 0, all = 0, shown = 0;
for (let k = 0; k < 24; k++) {
  cam.position.set(Math.sin(k) * (20 + k * 9), k % 5 ? 1.7 : 60, Math.cos(k) * (20 + k * 9)); cam.lookAt(Math.sin(k * 3) * 60, 20, Math.cos(k * 5) * 60); cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
  f.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(model)); eye.copy(cam.position).applyMatrix4(model.clone().invert());
  const sides = f.planes.flatMap(p => [...p.normal, p.constant]);
  for (let i = 0; i < n; i++) {
    const [first, count] = parts.list.subarray(i * PART), on = seen(parts, i, sides, eye.x, eye.y, eye.z);
    all += count; if (on) sent += count;
    for (let t = first; t < first + count; t += 3) {
      [a, b, c].forEach((v, j) => v.fromArray(pos, page[t + j] * 3));
      const faces = q.copy(b).sub(a).cross(c.clone().sub(a)).dot(eye.clone().sub(a)) > 0;
      if (faces && [a, b, c].some(v => f.containsPoint(v))) { shown += 3; assert.ok(on, `view ${k}: part ${i} shows and is left out`); }
    }
  }
}
assert.ok(shown > 0 && sent < all * .6, `sends ${(sent / all * 100).toFixed(0)} %, ${(shown / all * 100).toFixed(0)} % show`);
const world = places(parts, model.elements); for (let i = 0; i < n; i++) assert.ok(world[i * 8] < world[i * 8 + 4] && world[i * 8 + 5] < 90);
console.log(`block-parts: ok, ${n} parts, ${(sent / all * 100).toFixed(0)} % sent, ${(shown / all * 100).toFixed(0)} % show`);
