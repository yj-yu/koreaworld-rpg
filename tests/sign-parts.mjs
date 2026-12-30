// The shop signs of a tile are drawn in parts: whatever is in the picture must be sent, and little else.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { byCell, cellOf, pack, record, signView } from '../src/sign-view.js';
import { getSignMaterial, setSignGlow } from '../src/sign-glyphs.js';

// 600 boards on a tile of 500 m, two triangles each, far from Seoul too
for (const [ox, oz] of [[0, 0], [-41200, 230500]]) {
  const wall = (x, z) => { const f = []; f[0] = x; f[1] = z; f[8] = 1; f[9] = 0; return f; };
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const items = byCell(Array.from({ length: 600 }, (_, i) => [wall(ox + rnd() * 500, oz + rnd() * 500), 1, i]));
  const pos = [], index = [], runs = [];
  for (const it of items) {
    const v = pos.length / 3, i = index.length, x = it[0][0] + 1, z = it[0][1], y = 3;
    pos.push(x - 1, y, z, x + 1, y, z, x + 1, y + 1, z, x - 1, y + 1, z); index.push(v, v + 1, v + 2, v, v + 2, v + 3);
    record(runs, cellOf(it), pos, v, v + 4, i, index.length);
  }
  assert.ok(runs.length > 100 && runs.length <= 13 * 13 + 26, `${runs.length} squares`);
  assert.equal(runs.reduce((n, r) => n + r.end - r.first, 0), index.length, 'every index belongs to one square');
  const geometry = new THREE.BufferGeometry(); geometry.setIndex(new THREE.BufferAttribute(new Uint16Array(index), 1));
  assert.ok(!signView(new THREE.Mesh(geometry, getSignMaterial()), null).isBatchedMesh, 'nothing recorded: an ordinary mesh');
  const parts = new THREE.Mesh(geometry, getSignMaterial()); parts.userData.runs = pack(runs);
  let hide = false; signView(parts, { run: () => hide });
  assert.ok(parts.isBatchedMesh && parts.material !== getSignMaterial() && parts.material.userData.plain === getSignMaterial());
  const cam = new THREE.PerspectiveCamera(60, 16 / 9, .1, 3000); let sent = 0;
  const drawn = () => { const on = new Set(); for (let k = 0; k < parts._multiDrawCount; k++) { const a = parts._multiDrawStarts[k] / 2; for (let i = a; i < a + parts._multiDrawCounts[k]; i++) { assert.ok(!on.has(i), 'sent once'); on.add(i); } } return on; };
  for (let h = 0; h < 12; h++) {
    cam.position.set(ox + 250, 1.7, oz + 250); cam.rotation.set(0, h * Math.PI / 6, 0); cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    parts.onBeforeRender(null, null, cam); const on = drawn(); sent += on.size;
    const fr = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    items.forEach((_, k) => { if ([0, 1, 2, 3].some(c => fr.containsPoint(new THREE.Vector3(...pos.slice((k * 4 + c) * 3, (k * 4 + c) * 3 + 3))))) assert.ok(on.has(k * 6), `sign ${k} is in view and not sent`); });
  }
  assert.ok(sent / 12 < index.length * .42, `sends ${(sent / 12 / index.length * 100).toFixed(0)} % of the tile`);
  // Behind buildings only for the camera of the player. Mirrors and other views still see everything.
  hide = true; parts.onBeforeRender(null, null, cam); assert.ok(parts._multiDrawCount > 0);
  cam.userData.main = true; parts.onBeforeRender(null, null, cam); assert.equal(parts._multiDrawCount, 0);
}
setSignGlow(1.5);
assert.equal(getSignMaterial(undefined, true).emissiveIntensity, 1.5, 'the night glow reaches both materials');
assert.doesNotThrow(() => JSON.stringify(getSignMaterial(undefined, true).userData));
console.log('sign-parts: ok');
