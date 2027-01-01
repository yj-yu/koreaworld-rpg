// Landmark shadow batch (public/app-ext/lm-shadow.js): the batch holds the same
// triangles in the same places as the parts it replaces, only the sun's
// cameras see it, and parts it cannot copy keep casting by themselves.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { threeLeanPlugin } from '../scripts/vite-three-lean.mjs';
import { createLmShadow } from '../public/app-ext/lm-shadow.js';

const scene = new THREE.Scene(), root = new THREE.Group();
root.name = 'seoul-hero-landmarks'; root.position.set(5, 0, -3);
scene.add(root);
const sun = new THREE.DirectionalLight(); sun.castShadow = true; scene.add(sun);
const renderer = { shadowMap: { enabled: true } };

const near = new THREE.Group(); near.name = 'lm-near-test'; near.position.set(100, 2, 50); near.rotation.y = .7;
root.add(near);
const part = (geo, mat, cast = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; near.add(m); return m; };
const wall = part(new THREE.BoxGeometry(10, 30, 8, 8, 8, 8), new THREE.MeshStandardMaterial());
wall.position.set(3, 15, 0);
const fins = part(new THREE.CylinderGeometry(1, 1, 20, 32, 8), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide }));
fins.position.set(-6, 10, 2);
const glow = part(new THREE.BoxGeometry(2, 2, 2, 8, 8, 8), new THREE.MeshStandardMaterial(), false);
const leaves = part(new THREE.BoxGeometry(4, 4, 4, 8, 8, 8), new THREE.MeshStandardMaterial({ alphaTest: .5 }));
const small = part(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial());
scene.updateMatrixWorld(true);

const lms = createLmShadow({ THREE, scene, renderer });
for (let i = 0; i < 400; i++) lms.update();
assert.equal(lms.draws, 2, 'one batch per side');
assert.equal(lms.parts, 2);
assert.equal(wall.castShadow, false); assert.equal(fins.castShadow, false);
assert.equal(glow.castShadow, false, 'non casting parts stay out');
assert.equal(leaves.castShadow, true, 'alpha tested parts keep their own draw');
assert.equal(small.castShadow, true, 'tiny parts keep their own draw');
assert.equal(sun.shadow.camera.layers.isEnabled(29), true, 'the sun sees the batch');

const batches = root.children.filter(o => o.name === 'lm-shadow-batch');
assert.equal(batches.length, 2);
const cam = new THREE.Camera();
for (const b of batches) {
  assert.equal(b.layers.test(cam.layers), false, 'no colour camera draws it');
  assert.equal(b.layers.isEnabled(28), true, 'the far shadow map draws it');
}
// World positions of every batch triangle corner match the parts'.
const corners = new Set(), key = v => v.toArray().map(x => Math.round(x * 100) + 0).join();
for (const m of [wall, fins]) {
  const p = m.geometry.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) corners.add(key(v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld)));
}
let n = 0;
scene.updateMatrixWorld(true);
for (const b of batches) {
  const p = b.geometry.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++, n++) assert.ok(corners.has(key(v.fromBufferAttribute(p, i).applyMatrix4(b.matrixWorld))));
  assert.equal(b.material.side, b.material.shadowSide);
  for (let i = 0, S = b.geometry.boundingSphere; i < p.count; i++) assert.ok(v.fromBufferAttribute(p, i).distanceTo(S.center) <= S.radius + 1e-3, 'the sphere holds every point');
}
assert.equal(n, wall.geometry.attributes.position.count + fins.geometry.attributes.position.count);

// The sun draws up to the last part in its box: nothing far away, both sides again up close.
{
  const light = new THREE.OrthographicCamera(-20, 20, 20, -20, 1, 200), seen = () => batches.map(b => { b.onBeforeShadow(renderer, b, null, light); return b.geometry.drawRange.count; });
  const at = (x, z) => { light.position.set(x, 100, z); light.lookAt(x, 0, z); light.updateMatrixWorld(true); };
  const all = batches.map(b => b.userData.spans.at(-1).end);
  at(900, 900); assert.deepEqual(seen(), [0, 0], 'parts outside the box still drawn');
  at(105, 47); assert.deepEqual(seen(), all, 'a part in the box was left out');
}

const released = new Set();
// Resting data must not be read during a periodic check. A rebuild waits
// for both arrays and keeps the last complete shadow until then.
{
  await import('../public/lib/geometry-rest.js');

  for (const b of batches) b.material.addEventListener('dispose', () => released.add(b.material));
  const g = wall.geometry, pos = g.attributes.position, ix = g.index;
  const data = new THREE.InterleavedBuffer(pos.array, 3);
  g.setAttribute('position', new THREE.InterleavedBufferAttribute(data, 3, 0));
  const sleep = a => {
    const array = a.array;
    let finish;
    a._a = null;
    a._r = { asleep: true, length: array.length, read: () => new Promise(resolve => { finish = () => resolve(array); }) };
    Object.defineProperty(a, 'array', { configurable: true, get() { assert.ok(a._a, 'synchronous read'); return a._a; } });
    return () => finish();
  };
  const wakePos = sleep(data), wakeIndex = sleep(ix), normal = g.attributes.normal;
  normal._r = { asleep: true, read() { assert.fail('shadow loaded unrelated data'); } };
  const tick = () => { for (let i = 0; i < 100; i++) lms.update(); };
  tick();
  assert.equal(data._r.loading, undefined);
  assert.equal(ix._r.loading, undefined);
  glow.castShadow = true;
  tick();
  assert.equal(lms.parts, 2);
  assert.ok(batches.every(b => b.parent === root));
  wakePos();
  await data._r.loading;
  tick();
  assert.equal(lms.parts, 2);
  wakeIndex();
  await ix._r.loading;
  await Promise.resolve();
  tick();
  assert.equal(lms.parts, 3);
  assert.equal(glow.castShadow, false);
  assert.ok(batches.every(b => b.parent === null));
  assert.equal(released.size, 0);
  for (const b of batches) assert.ok(root.children.some(o => o.material === b.material), 'retained program for same side');
  g.setAttribute('position', pos);
  Object.defineProperty(ix, 'array', { writable: true, value: ix._a });
  for (const a of [data, ix, normal]) { globalThis.__koopRest.queue.delete(a); delete a._r; }
  glow.visible = false;
  tick();
  assert.equal(lms.parts, 2);
  delete globalThis.__koopRest;
}

// A model whose points are rewritten after loading (props set down on the ground) casts from where they are now.
{
  const p = wall.geometry.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) - 3);
  p.needsUpdate = true;
  const low = () => { let y = Infinity; scene.traverse(o => { if (o.name === 'lm-shadow-batch') for (let i = 0, q = o.geometry.attributes.position, v = new THREE.Vector3(); i < q.count; i++) y = Math.min(y, v.fromBufferAttribute(q, i).applyMatrix4(o.matrixWorld).y); }); return y; };
  const was = low();
  for (let i = 0; i < 400; i++) lms.update();
  assert.ok(low() < was - 2, 'the shadow stayed where the points had been');
}

// A model with fine parts behind the standard part (scripts/bukchon) casts with the standard part only.
{
  const fine = part(new THREE.BoxGeometry(6, 6, 6, 8, 8, 8), new THREE.MeshStandardMaterial()), g = fine.geometry, before = lms.parts;
  fine.userData.standardCount = 36; fine.userData.standardVerts = g.attributes.position.count - 81; g.setDrawRange(0, 36);
  const size = () => { let n = 0; scene.traverse(o => { if (o.name === 'lm-shadow-batch') n += o.geometry.index.count; }); return n; }, was = size();
  scene.updateMatrixWorld(true); for (let i = 0; i < 400; i++) lms.update();
  assert.equal(lms.parts, before + 1); assert.equal(size() - was, 36, 'fine parts must not cast');
  near.remove(fine); for (let i = 0; i < 400; i++) lms.update();
}
// A wide part goes in as cells: the sun draws those near its box only, and every triangle once.
{
  const wide = part(new THREE.PlaneGeometry(900, 900, 90, 90).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ side: THREE.BackSide })), all = wide.geometry.index.count;
  scene.updateMatrixWorld(true); for (let i = 0; i < 400; i++) lms.update();
  const b = root.children.find(o => o.name === 'lm-shadow-batch' && o.material.side === THREE.BackSide), light = new THREE.OrthographicCamera(-70, 70, 70, -70, 1, 400);
  assert.equal(b.geometry.index.count, all);
  const tri = a => { const s = new Set(); for (let i = 0; i < a.length; i += 3) s.add([a[i], a[i + 1], a[i + 2]].join()); return s; };
  assert.deepEqual(tri(b.geometry.index.array), tri(wide.geometry.index.array), 'cells must keep every triangle');
  const p = sun.target.position; light.position.set(p.x, 200, p.z); light.lookAt(p.x, 0, p.z); light.updateMatrixWorld(true); b.onBeforeShadow(renderer, b, null, light);
  assert.ok(b.geometry.drawRange.count > 0 && b.geometry.drawRange.count < all / 3, `the sun draws ${b.geometry.drawRange.count} of ${all}`);
  // Far from where the cells were sorted the order is made again.
  sun.target.position.set(p.x + 300, 0, p.z); sun.target.updateMatrixWorld(true); for (let i = 0; i < 2000; i++) lms.update();
  const c = root.children.find(o => o.name === 'lm-shadow-batch' && o.material.side === THREE.BackSide); assert.notEqual(c, b);
  light.position.x += 300; light.updateMatrixWorld(true); c.onBeforeShadow(renderer, c, null, light);
  assert.ok(c.geometry.drawRange.count > 0 && c.geometry.drawRange.count < all / 3);
  // Scratch space is shared with the final sort. A second wide part
  // starts at a nonzero index and must not overwrite the first one.
  const other = part(new THREE.PlaneGeometry(500, 380, 26, 20), wide.material);
  other.position.set(-620, 40, -170);
  scene.updateMatrixWorld(true); for (let i = 0; i < 400; i++) lms.update();
  const both = root.children.find(o => o.name === 'lm-shadow-batch' && o.material.side === THREE.BackSide);
  const base = wide.geometry.attributes.position.count;
  const want = [...wide.geometry.index.array, ...other.geometry.index.array.map(i => i + base)];
  assert.equal(both.geometry.index.count, want.length);
  assert.deepEqual(tri(both.geometry.index.array), tri(want));
  near.remove(other);
  sun.target.position.set(0, 0, 0); sun.target.updateMatrixWorld(true); near.remove(wide); for (let i = 0; i < 400; i++) lms.update();
}
// A part that moves twice goes back to casting by itself.
wall.position.x += 1; scene.updateMatrixWorld(true);
for (let i = 0; i < 400; i++) lms.update();
wall.position.x += 1; scene.updateMatrixWorld(true);
for (let i = 0; i < 400; i++) lms.update();
assert.equal(wall.castShadow, true);
assert.equal(lms.parts, 1);

// Unloading the model empties the batch; the A/B switch restores every part.
globalThis.__koopLmShadow = 0;
lms.update();
assert.equal(fins.castShadow, true);
assert.equal(lms.draws, 0);
assert.equal(released.size, 2, 'materials released when both sides retire');
delete globalThis.__koopLmShadow;
near.removeFromParent();
for (let i = 0; i < 400; i++) lms.update();
assert.equal(lms.draws, 0);
console.log('[PASS] landmark shadow batch');

// The world and the reflection can use the same program. Compare actual
// uniform values, including in-place edits, and keep each location independent.
{
  const url = new URL('../node_modules/three/src/renderers/webgl/WebGLUniforms.js', import.meta.url);
  const { code } = threeLeanPlugin().transform(readFileSync(url, 'utf8'), url.pathname);
  const source = code.replace(/from '([^']+)'/g, (_, path) => "from '" + new URL(path, url).href + "'");
  const { WebGLUniforms } = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
  const calls = [], sun = 'directionalShadowMatrix', spot = 'spotLightMatrix';
  const gl = {
    getProgramParameter: () => 2,
    getActiveUniform: (_, i) => ({ type: 0x8b5c, name: (i ? spot : sun) + '[0]', size: 2 }),
    getUniformLocation: (_, name) => name,
    uniformMatrix4fv: (loc, transpose, data) => calls.push([loc, Float32Array.from(data)]),
  };
  const a = new WebGLUniforms(gl, {}), b = new WebGLUniforms(gl, {});
  const pair = [new THREE.Matrix4(), new THREE.Matrix4()];
  a.setValue(gl, sun, pair);
  a.setValue(gl, sun, pair.map(m => m.clone()));
  assert.equal(calls.length, 1);
  a.setValue(gl, spot, pair);
  b.setValue(gl, sun, pair);
  assert.equal(calls.length, 3);
  pair[1].elements[12] = 12.5;
  a.setValue(gl, sun, pair);
  assert.equal(calls[3][1][28], 12.5);
  a.setValue(gl, spot, pair);
  a.setValue(gl, sun, pair);
  assert.equal(calls.length, 5);
  // A partial raw upload changes the first matrix only. The full array must be sent again.
  a.setValue(gl, sun, new Float32Array(16));
  a.setValue(gl, sun, pair);
  assert.equal(calls.length, 7);
  assert.deepEqual(calls[6][1], calls[3][1]);
  pair[1].elements[12] += 1e-10;
  a.setValue(gl, sun, pair);
  assert.equal(calls.length, 7, 'same Float32 value');
  pair[1].elements[13] = -0;
  a.setValue(gl, sun, pair);
  assert.ok(Object.is(calls[7][1][29], -0));
  pair[1].elements[13] = 0;
  a.setValue(gl, sun, pair);
  assert.ok(Object.is(calls[8][1][29], 0));
}

// Exercise the actual WebGLAttributes transform, including ownership before
// first draw, without allocating a second set of buffers for a shadow pass.
const path = 'node_modules/three/src/renderers/webgl/WebGLAttributes.js';
const { code } = threeLeanPlugin().transform(readFileSync(path, 'utf8'), path);
const { WebGLAttributes } = await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'));
const allocated = new Set(), bindings = [null, {}, {}, {}];
let uploads = 0;
const gl = {
  canvas: new THREE.EventDispatcher(), isContextLost: () => false,
  ARRAY_BUFFER: 1, ELEMENT_ARRAY_BUFFER: 2, COPY_WRITE_BUFFER: 3,
  ARRAY_BUFFER_BINDING: 1, ELEMENT_ARRAY_BUFFER_BINDING: 2, COPY_WRITE_BUFFER_BINDING: 3,
  createBuffer() { const b = {}; allocated.add(b); return b; },
  deleteBuffer(b) { assert.ok(allocated.delete(b)); },
  getParameter: k => bindings[k],
  bindBuffer(k, b) { bindings[k] = b; },
  bufferData(k, size) { assert.equal(typeof size, 'number'); bindings[k].bytes = new Uint8Array(size); },
  bufferSubData(k, off, data, start, count) {
    assert.ok(count * 4 <= 1024 * 1024);
    bindings[k].bytes.set(new Uint8Array(data.buffer, start * 4, count * 4), off);
    uploads++;
  },
};
const gpu = WebGLAttributes(gl), initial = bindings.slice();
const big = new THREE.Mesh(new THREE.PlaneGeometry(50, 50, 340, 340));
big.castShadow = true;
near.clear().add(big);
root.add(near);
renderer.isWebGLRenderer = true;
renderer.getContext = () => gl;
const staged = createLmShadow({ THREE, scene, renderer });
function tick() {
  const prev = uploads;
  staged.update();
  assert.ok(uploads - prev <= 1);
  assert.ok(bindings.every((b, i) => b === initial[i]));
  if (!staged.draws) assert.ok(big.castShadow);
}
for (let i = 0; i < 400 && !uploads; i++) tick();
assert.equal(uploads, 1);
renderer.shadowMap.enabled = false;
tick();
assert.equal(allocated.size, 0, 'cancelling a partial batch frees its buffers');
renderer.shadowMap.enabled = true;
for (let i = 0; i < 400 && !staged.draws; i++) tick();
assert.equal(allocated.size, 2);
const batch = root.getObjectByName('lm-shadow-batch').geometry;
const position = batch.attributes.position;
gpu.update(position, gl.ARRAY_BUFFER, 'position');
assert.deepEqual(gpu.get(position).buffer.bytes, new Uint8Array(position.array.buffer));
assert.equal(position.takeStagedBuffer, undefined);
gl.canvas.dispatchEvent({ type: 'webglcontextlost' });
assert.equal(batch.index.takeStagedBuffer, undefined, 'unclaimed indices must reload after loss');
assert.equal(allocated.size, 1);
staged.dispose();
gpu.remove(position);
assert.equal(allocated.size, 0);
console.log('[PASS] sliced shadow uploads, ownership, cancellation and context loss');
