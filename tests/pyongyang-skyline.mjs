import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import * as T from 'three';
import { createDistantBlocks } from '../public/app-ext/pyongyang.js';

const blocks = JSON.parse(inflateRawSync(readFileSync('public/north/skyline.bin')));
const scene = new T.Scene(), group = new T.Group(), camera = new T.PerspectiveCamera(60, 390 / 664, .3, 12000);
const gl = { isWebGLRenderer: true }, before = scene.onBeforeRender, game = globalThis.__game;
globalThis.__game = { camera };
scene.add(group);
const layer = createDistantBlocks(T, scene, group, new T.MeshLambertMaterial(), blocks);
const mesh = group.children[0], loaded = new Set(), pos = camera.position.set(-108750, 35, -164250);
layer.update(pos, loaded);
const matrix = mesh.instanceMatrix, color = mesh.instanceColor, v = matrix.version, original = mesh.count;
assert.ok(original > 256 && original < matrix.count);
assert.deepEqual(matrix.updateRanges, [{ start: 0, count: original * 16 }]);
loaded.add('0,0');
layer.update(pos, loaded);
assert.equal(matrix.version, v, 'unrelated tiles leave the source and view intact');

const current = new T.Matrix4(), transform = new T.Matrix4(), frustum = new T.Frustum(), box = new T.Box3();
mesh.geometry.computeBoundingBox();
let full = 0, drawn = 0;
for (let i = 0; i < 24; i++) {
  if (i === 8) loaded.add('-218,-329');
  if (i === 16) loaded.delete('-218,-329');
  layer.update(pos, loaded);
  const n = mesh.count;
  assert.equal(n, original - (loaded.has('-218,-329') ? blocks['-218,-329'].length : 0));
  camera.rotation.y = i * Math.PI / 12;
  camera.updateMatrixWorld();
  frustum.setFromProjectionMatrix(transform.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  scene.onBeforeRender(gl, scene, camera);
  for (const a of Object.values(mesh.geometry.attributes)) if (a.isInstancedBufferAttribute) a.onUploadCallback();
  mesh.onBeforeRender(gl, scene, camera);
  full += n; drawn += mesh.count;
  let j = 0;
  for (let k = 0; k < n; k++) {
    transform.fromArray(matrix.array, k * 16);
    if (j < mesh.count && transform.equals(current.fromArray(mesh.instanceMatrix.array, j * 16))) {
      assert.deepEqual(color.array.subarray(k * 3, k * 3 + 3), mesh.instanceColor.array.subarray(j * 3, j * 3 + 3));
      j++;
    } else assert.ok(!frustum.intersectsBox(box.copy(mesh.geometry.boundingBox).applyMatrix4(transform)));
  }
  assert.equal(j, mesh.count);
  mesh.onAfterRender();
  const other = camera.clone().translateX(5);
  other.updateMatrixWorld();
  mesh.onBeforeRender(gl, scene, other);
  assert.equal(mesh.instanceMatrix, matrix);
  assert.equal(mesh.count, n);
  mesh.onAfterRender();
}
assert.ok(drawn > 0 && drawn < full);
layer.dispose();
assert.equal(scene.onBeforeRender, before);
globalThis.__game = game;
console.log('Pyongyang blocks', drawn, 'of', full, 'over 24 views');
