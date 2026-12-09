import assert from 'node:assert/strict';
import { Group, MeshBasicMaterial, Object3D, PerspectiveCamera, Scene } from 'three';
import { createShellPool } from '../src/shell-pool.js';

const scene = new Scene(), root = new Group(), material = new MeshBasicMaterial();
const pool = createShellPool(root, scene);
const camera = new PerspectiveCamera();
camera.position.z = 5;
camera.updateMatrixWorld();
const values = new Map(), uploaded = new Set();
let bound;
const gl = {
  COPY_WRITE_BUFFER: 36663, getParameter: () => ({}), bufferData() {},
  bindBuffer(_, buffer) { bound = buffer; },
  bufferSubData(_, offset, array) {
    if (array instanceof Uint32Array) values.set(offset, array.slice());
  },
};
const renderer = { getContext: () => gl };
const pack = length => ({
  pos: new Float32Array(9), idx: Uint32Array.from({ length }, (_, i) => i % 3), bs: [0, 0, 0, 2],
});
const drain = () => {
  scene.onBeforeRender(renderer, scene, camera);
  for (const mesh of root.children) {
    for (const attr of [mesh.geometry.attributes.position, mesh.geometry.index]) {
      if (!uploaded.has(attr)) { uploaded.add(attr); attr.onUploadCallback(); }
    }
    mesh.onBeforeRender(renderer, scene, camera);
  }
  assert.equal(bound, null);
};
const first = pool.prepare('wall', material, true, true, pack(3), new Object3D(), false).next().value;
const large = pack(32769), proxy = new Object3D();
proxy.visible = false;
const cancelled = pool.prepare('wall', material, true, true, large, proxy, true);
assert.equal(cancelled.next().done, false);
cancelled.return();
drain();
assert.equal(values.size, 1, 'a cancelled preparation must not upload');

const next = pool.prepare('wall', material, true, true, large, proxy, true);
assert.equal(next.next().done, false);
assert.equal(next.next().done, false);
const final = next.next();
assert.equal(final.done, true);
assert.equal(final.value.vs, 3, 'cancelled vertex space is available again');
drain();
assert.deepEqual(values.get(12), Uint32Array.from(large.idx, n => n + 3));
assert.deepEqual(large.idx.subarray(0, 3), new Uint32Array([0, 1, 2]));
assert.equal(root.children[0]._multiDrawCount, 1, 'hidden prepared range does not draw');
proxy.visible = true;
root.children[0].onBeforeRender(renderer, scene, camera);
assert.equal(root.children[0]._multiDrawCount, 2);

pool.free(first);
pool.free(final.value);
const queued = pool.prepare('wall', material, true, true, pack(3), new Object3D(), false).next().value;
pool.free(queued);
values.clear();
drain();
assert.equal(values.size, 0, 'freed queued upload must not write to a reused page');
assert.equal(root.children[0]._multiDrawCount, 0);
console.log('[PASS] Shell preparation slices, cancellation, index bytes and visibility');
