// 화면에 드는 선로 구간만 그리기(public/props-ext/axis-cull.js): 보이는 삼각형을 하나도 빠뜨리지 않고, 등 뒤 것은 던다
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { axisOrder, cullAlong } from '../public/props-ext/axis-cull.js';

const P = [], I = [];
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
for (let i = 0; i < 6000; i++) { // 굽은 3 km 선로에 작은 삼각형
  const s = (rnd() - .5) * 3000, x = s * .6 + 9000, z = s * .8 + s * s / 9000 - 7000 + (rnd() - .5) * 60, o = P.length / 3;
  P.push(x, rnd() * 8, z, x + rnd() * 10, rnd() * 8, z, x, rnd() * 8, z + rnd() * 10); I.push(o, o + 1, o + 2);
}
const fP = new Float32Array(P), fI = new Uint16Array(I), run = axisOrder(fP, fI);
let r; do r = run.next(); while (!r.done);
const O = r.value, key = (A, t) => A[3 * t] + ',' + A[3 * t + 1] + ',' + A[3 * t + 2], n = I.length / 3;
assert.deepEqual(Array.from({ length: n }, (_, t) => key(O.index, t)).sort(), Array.from({ length: n }, (_, t) => key(fI, t)).sort());

const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(fP, 3)); g.setIndex(new THREE.BufferAttribute(O.index, 1));
const mesh = new THREE.Mesh(g), cam = new THREE.PerspectiveCamera(60, 16 / 9, .1, 5000), F = new THREE.Frustum(), tri = new THREE.Box3(), v = new THREE.Vector3();
cullAlong(THREE, mesh, O); mesh.updateMatrixWorld();
let drawn = 0, seen = 0;
for (let k = 0; k < 24; k++) {
  cam.position.set(9000 + (rnd() - .5) * 300, 3, -7000 + (rnd() - .5) * 300); cam.rotation.set(0, k / 24 * Math.PI * 2, 0); cam.updateMatrixWorld();
  mesh.onBeforeRender(null, null, cam);
  F.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
  const { start, count } = g.drawRange; drawn += count / 3;
  for (let t = 0; t < n; t++) {
    tri.makeEmpty(); for (let c = 0; c < 3; c++) tri.expandByPoint(v.fromArray(fP, O.index[3 * t + c] * 3));
    const inView = [0, 1, 2].some(c => F.containsPoint(v.fromArray(fP, O.index[3 * t + c] * 3)));
    if (inView) { seen++; assert.ok(3 * t >= start && 3 * t < start + count, `heading ${k * 15}: triangle ${t} is in view but not drawn`); }
  }
}
assert.ok(seen > 1000); assert.ok(drawn < .6 * n * 24, `draws ${(drawn / n / 24 * 100).toFixed()} % on average`);
console.log('PASS axis-cull', (drawn / n / 24 * 100).toFixed() + ' % of the triangles drawn on average');
