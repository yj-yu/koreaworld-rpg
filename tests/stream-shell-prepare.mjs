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
    if (!(array instanceof Float32Array)) values.set(offset, array.slice());
  },
};
const renderer = { getContext: () => gl };
const pack = length => ({
  pos: new Float32Array(9), idx: Uint32Array.from({ length }, (_, i) => i % 3), bs: [0, 0, 0, 2],
});
const terrainPack16 = () => ({
  pos: new Float32Array(9), idx: new Uint16Array([0, 1, 2]), bs: [0, 0, 0, 500],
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

// Regression: 16-bit terrain index packs (buildTerrainTileMesh) at vs === 0 (boot & post-eviction reuse)
// must be widened to Uint32Array before bufferSubData into the 32-bit ELEMENT_ARRAY_BUFFER.
values.clear();
const terr0 = pool.prepare('terrain', material, true, false, terrainPack16(), new Object3D(), false).next().value;
const terr1 = pool.prepare('terrain', material, true, false, terrainPack16(), new Object3D(), false).next().value;
assert.equal(terr0.vs, 0);
assert.equal(terr1.vs, 3);
drain();
assert.ok(values.get(0) instanceof Uint32Array, 'vs === 0 terrain Uint16Array indices must upload as Uint32Array');
assert.deepEqual(values.get(0), new Uint32Array([0, 1, 2]));
assert.ok(values.get(12) instanceof Uint32Array, 'vs > 0 terrain Uint16Array indices must upload as Uint32Array');
assert.deepEqual(values.get(12), new Uint32Array([3, 4, 5]));
pool.free(terr0);
values.clear();
const terrReused = pool.prepare('terrain', material, true, false, terrainPack16(), new Object3D(), true);
let terrStep;
do terrStep = terrReused.next(); while (!terrStep.done);
assert.equal(terrStep.value.vs, 0, 'evicted vs === 0 slot is reused by next terrain tile');
drain();
assert.ok(values.get(0) instanceof Uint32Array, 'reused vs === 0 terrain slot must also upload as Uint32Array');
assert.deepEqual(values.get(0), new Uint32Array([0, 1, 2]));
pool.free(terr1);
pool.free(terrStep.value);
console.log('[PASS] Shell preparation slices, cancellation, Uint16->Uint32 vs=0 terrain widening and visibility');
