// Parts of the shared meshes outside the view are left out of the picture, and nothing else: no part that shows may be missing, the
// order stays, and shadows, other cameras and WebGPU get the whole mesh.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { CELL, COARSE, cullToView, inView, pick, sidePlanes, texel, thinShadow, toCells } from '../public/props-ext/view-cull.js';

// The largest single cell and the last cell index must both fit.
for (const n of [65535, 65536]) {
  const one = toCells(n, () => {});
  assert.equal(one.of.BYTES_PER_ELEMENT, n < 65536 ? 2 : 4);
  assert.equal(one.size[0], n);
}
assert.equal(toCells(65537, (i, b) => { b[0] = b[3] = i * CELL; }).of[65536], 65536);

let seed = 7;
const R = () => (seed = (seed * 48271) % 2147483647) / 2147483647, range = (a, b) => a + (b - a) * R();

// Cells: by the middle of a part, as large as the parts in them.
{
  const B = [[0, 0, 0, 1, 1, 1], [CELL + 1, 0, 0, CELL + 2, 3, 1], [2, 5, 2, 3, 6, 3], [-60, 0, 4, 62, 1, 5], [-3, 0, -3, -1, 1, -1]];
  const c = toCells(B.length, (i, b) => B[i].forEach((v, q) => { b[q] = v; }));
  assert.deepEqual([...c.of], [0, 1, 0, 0, 2]); assert.deepEqual([...c.size], [3, 1, 1]);
  assert.deepEqual([...c.mid.subarray(0, 6)], [1, 3, 2.5, 61, 3, 2.5], 'a long part makes its cell long');
  const out = new Float32Array(10);
  assert.equal(pick(Float32Array.of(0, 1, 10, 11, 20, 21, 30, 31, 40, 41), out, 2, c.of, [1, 0, 1]), 4);
  assert.deepEqual([...out.subarray(0, 8)], [0, 1, 20, 21, 30, 31, 40, 41], 'in the old order');
  const long = new Float32Array(200 * 16).map((_, i) => i), to = new Float32Array(long.length);
  assert.equal(pick(long, to, 16, new Uint32Array(200), [1]), 200); assert.deepEqual(to, long);
}

// A street of turned and sloping boxes round a point far from the origin.
const N = 3000, scene = new THREE.Scene(), at = new THREE.Vector3(-6589, 16, 1165);
const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), 4000), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
const size = i => i % 5 ? new THREE.Vector3(range(.02, 2), range(.02, 3), range(.02, 1)) : new THREE.Vector3(.03, .03, range(1, 60));
for (let i = 0; i < N; i++) { const a = range(0, 6.283), r = 160 * Math.sqrt(R()); mesh.setMatrixAt(i, m4.compose(new THREE.Vector3(at.x + Math.cos(a) * r, range(0, 40), at.z + Math.sin(a) * r), q.setFromEuler(e.set(range(-.5, .5), range(0, 6.283), 0)), size(i))); mesh.setColorAt(i, new THREE.Color(i / 4096, 0, 0)); }
mesh.count = N; mesh.frustumCulled = false; scene.add(mesh);
const A = mesh.instanceMatrix.array, boxOf = (i, b) => { for (let k = 0; k < 3; k++) { const h = (Math.abs(A[i * 16 + k]) + Math.abs(A[i * 16 + 4 + k]) + Math.abs(A[i * 16 + 8 + k])) / 2; b[k] = A[i * 16 + 12 + k] - h; b[k + 3] = A[i * 16 + 12 + k] + h; } };
const camera = new THREE.PerspectiveCamera(65, 16 / 9, .3, 24000); camera.rotation.order = 'YXZ'; scene.add(camera);

// What three does for one picture, as far as the copy sees it: hook, upload, shadow, draw.
let frame = 0;
const sentAt = new WeakMap(), upload = a => { if (sentAt.get(a) === a.version) return; sentAt.set(a, a.version); a.onUploadCallback(); a.clearUpdateRanges(); };
const gl = { isWebGLRenderer: true, getRenderTarget: () => ({ width: 2048 }) };
const sun = new THREE.OrthographicCamera(-140, 140, 140, -140, 10, 900);
function picture(cam, renderer = gl, between) {
  scene.updateMatrixWorld(); cam.updateMatrixWorld(); frame++;
  scene.onBeforeRender(renderer, scene, cam, null);
  between?.();
  for (const a of [...Object.values(mesh.geometry.attributes), mesh.instanceMatrix, mesh.instanceColor]) if (a.version || !sentAt.has(a)) upload(a);
  mesh.onBeforeShadow(renderer, mesh, cam, sun); const shadow = [mesh.count, mesh.instanceMatrix]; mesh.onAfterShadow(renderer, mesh, cam, sun);
  mesh.onBeforeRender(renderer, scene, cam, mesh.geometry, mesh.material, null);
  const n = mesh.count, M = mesh.instanceMatrix, C = mesh.instanceColor, ids = Array.from({ length: n }, (_, i) => Math.round(C.array[i * 3] * 4096));
  if (M !== base) for (let i = 0; i < n; i += 7) assert.deepEqual(M.array.subarray(i * 16, i * 16 + 16), A.subarray(ids[i] * 16, ids[i] * 16 + 16), 'place and colour belong together');
  mesh.onAfterRender(renderer, scene, cam, mesh.geometry, mesh.material, null);
  assert.ok(mesh.count === held && mesh.instanceMatrix === base && mesh.instanceColor === tint, 'the mesh is itself again after the draw');
  return { n, ids, shadow, copy: M !== base };
}
const base = mesh.instanceMatrix, tint = mesh.instanceColor; let held = N;
const old = globalThis.__game; globalThis.__game = { camera };
const live = globalThis.__koopViewCull, cull = cullToView(scene, mesh, { count: () => mesh.count, boxOf });
const v = new THREE.Vector3(), clip = new THREE.Vector4(), pv = new THREE.Matrix4();
// a point of the box inside the picture: corners, and points along its longest edges
const shows = i => {
  m4.fromArray(A, i * 16);
  for (let c = 0; c < 8; c++) for (let t = 0; t <= 1; t += .125) { v.set(c & 1 ? .5 : -.5, c & 2 ? .5 : -.5, t - .5).applyMatrix4(m4); clip.set(v.x, v.y, v.z, 1).applyMatrix4(pv); if (clip.w > 0 && Math.abs(clip.x) <= clip.w && Math.abs(clip.y) <= clip.w) return true; }
  return false;
};
let least = N, most = 0;
const check = (r, what) => {
  pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  const has = new Set(r.ids);
  for (let i = 0; i < N; i++) if (!has.has(i) && shows(i)) assert.fail(`${what}: box ${i} is missing`);
  assert.ok(r.ids.every((k, i) => !i || k > r.ids[i - 1]), 'in the old order');
  least = Math.min(least, r.n); most = Math.max(most, r.n);
};
camera.position.copy(at);
for (let i = 0; i < 60; i++) { camera.rotation.set(range(-1.4, 1.2), range(0, 6.283), 0); camera.position.set(at.x + range(-60, 60), range(1, 50), at.z + range(-60, 60)); check(picture(camera), 'jump'); }
assert.ok(least < N * .3, `little is left out: ${least}`);
// A fast turn: whole at every step, and the copy is made anew in some steps only.
camera.position.copy(at); picture(camera);
const packs = live.packs;
for (let i = 0; i < 180; i++) { camera.rotation.set(0, i * Math.PI / 90, 0); check(picture(camera), 'turn'); }
assert.ok(live.packs - packs > 5 && live.packs - packs < 45, `${live.packs - packs} copies in a turn`);
// Zoomed in and out, and seen from far off
for (const f of [12, 100, 65]) { camera.fov = f; camera.updateProjectionMatrix(); check(picture(camera), 'zoom'); }
camera.position.x += 900; camera.rotation.set(0, -Math.PI / 2, 0);
for (let i = 0; i < 40; i++) picture(camera); // a copy that is too large is made anew after half a second
assert.equal(picture(camera).n, 0, 'nothing in sight'); assert.equal(picture(camera).n, 0);
camera.position.copy(at); camera.rotation.set(0, 0, 0);

// Reuse only an identical static frustum. A rebuild can change every
// box even when the camera and the instance count have not moved.
{
  cull.changed();
  const first = picture(camera), cells = cull.cells, mid = cells.mid;
  let reads = 0;
  Object.defineProperty(cells, 'mid', { get() { reads++; return mid; } });
  assert.deepEqual(picture(camera).ids, first.ids);
  assert.equal(reads, 0, 'no cell scan for the same view');
  camera.position.x += .001;
  check(picture(camera), 'small camera move');
  assert.ok(reads > 0);
  const saved = mid.slice();
  cull.changed();
  check(picture(camera), 'new placement at the same eye');
  assert.notEqual(cull.cells, cells);
  assert.deepEqual(mid, saved, 'a borrowed cell table stays readable');
  camera.position.copy(at);
}

// The private table from this picture can be returned without detaching
// either the original instance matrices or the copy used by the GPU.
if (ArrayBuffer.prototype.transfer) {
  cull.changed();
  const first = picture(camera);
  let bytes = 0;
  const transfer = ArrayBuffer.prototype.transfer;
  try {
    ArrayBuffer.prototype.transfer = function (n) {
      if (n === 0) bytes += this.byteLength;
      return transfer.call(this, n);
    };
    cull.changed();
  } finally { ArrayBuffer.prototype.transfer = transfer; }
  assert.ok(bytes > N * 2, 'the old index and bounds were returned');
  assert.deepEqual(picture(camera).ids, first.ids);
}

// Shadows from boxes outside the view stay.
let r = picture(camera);
assert.ok(r.copy); assert.deepEqual(r.shadow, [N, base]);
assert.ok(texel(gl, sun) >= COARSE); sun.right = 60; assert.ok(texel(gl, sun) < COARSE, 'a finer map keeps the shadows of window bars'); sun.right = 140;
assert.ok(!texel({ ...gl, isWebGLRenderer: false }, sun) && !texel(gl, camera));
// Everything else gets the whole mesh.
const other = new THREE.PerspectiveCamera(90, 1, 1, 100); r = picture(other); assert.ok(!r.copy && r.n === N, 'another camera');
r = picture(camera, { isWebGLRenderer: false, drawsLists: true }); picture(camera);
assert.ok(!r.copy && r.shadow[0] === N, 'WebGPU');
r = picture(camera, gl, () => { camera.rotation.y = 2; camera.updateMatrixWorld(); }); assert.ok(!r.copy, 'the camera moved after the test');
r = picture(camera, gl, () => cull.changed()); assert.ok(!r.copy, 'the parts changed after the test');
assert.ok(picture(camera).copy);
live.enabled = false; assert.ok(!picture(camera).copy); live.enabled = true;
held = mesh.count = 2000; cull.changed(); r = picture(camera); assert.ok(r.copy && r.ids.every(i => i < 2000), 'fewer boxes');
held = mesh.count = 100; cull.changed(); assert.ok(!picture(camera).copy, 'a handful is drawn as it is');

// Triangles of a plain mesh: the index is swapped.
{
  const g = new THREE.BufferGeometry(), pos = [], idx = [];
  for (let i = 0; i < 400; i++) { const x = at.x + range(-150, 150), z = at.z + range(-150, 150); pos.push(x, 1, z, x + 1, 1, z, x, 2, z); idx.push(i * 3, i * 3 + 1, i * 3 + 2); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  for (const indexed of [true, false]) {
    if (!indexed) g.setIndex(null);
    const plain = new THREE.Mesh(g, mesh.material), whole = g.index; scene.add(plain);
    const makeIndex = indexed ? undefined : n => new THREE.BufferAttribute(new Uint16Array(n), 1);
    const c = cullToView(scene, plain, { plain: true, makeIndex, count: () => 400, boxOf(i, b) { for (let k = 0; k < 3; k++) { const p = [0, 1, 2].map(n => pos[idx[i * 3 + n] * 3 + k]); b[k] = Math.min(...p); b[k + 3] = Math.max(...p); } } });
    picture(camera);
    plain.onBeforeRender(gl, scene, camera); const n = g.drawRange.count / 3, ids = Array.from({ length: n }, (_, i) => g.index.array[i * 3] / 3); assert.ok(g.index !== whole && n > 20 && n < 300);
    assert.deepEqual([...g.index.array.subarray(0, n * 3)], ids.flatMap(i => [i*3, i*3+1, i*3+2]));
    assert.deepEqual(ids, [...new Set(ids)].sort((x,y) => x-y));
    plain.onAfterRender(gl, scene, camera); assert.ok(g.index === whole && g.drawRange.count === Infinity);
    const P = sidePlanes(camera.projectionMatrix.elements, camera.matrixWorldInverse.elements, plain.matrixWorld.elements, new Float64Array(16)), on = new Uint8Array(c.cells.size.length), seen = inView(c.cells, P, on);
    assert.ok(seen <= n && c.cells.of.every((k, i) => !on[k] || ids.includes(i)));
    c.dispose(); scene.remove(plain);
  }
}

// The sun's shadow of the boxes: every box over the map that is not tiny, in the first frame after a small move of the map too.
{
  held = mesh.count = N; cull.changed();
  const shade = thinShadow(scene, mesh), point = 280 / 2048, inv = new THREE.Vector3(), dirs = new THREE.Vector3(.5, .6, .4).normalize();
  const move = (x, z) => { sun.position.set(at.x + x, 20, at.z + z).addScaledVector(dirs, 740); sun.up.set(0, 1, 0); sun.lookAt(at.x + x, 20, at.z + z); sun.updateMatrixWorld(true); };
  for (let i = 0; i < 300; i++) { const o = i * 16 + 3 * 16 * 500; for (let k = 0; k < 11; k++) if (k % 4 !== 3) A[o + k] *= .02; } // tiny ones
  base.needsUpdate = true;
  const casts = () => { mesh.onBeforeShadow(gl, mesh, camera, sun); const M = mesh.instanceMatrix, n = mesh.count; mesh.onAfterShadow(gl, mesh, camera, sun); assert.ok(mesh.count === N && mesh.instanceMatrix === base); return { n, M }; };
  const next = () => { scene.onBeforeRender(gl, scene, camera, null); const a = mesh.geometry.attributes._sun; if (a) upload(a); return casts(); };
  const whole = ({ n, M }, what) => { // what the map shows is there
    const has = new Set(); for (let i = 0; i < n; i++) has.add(M.array.slice(i * 16, i * 16 + 16).join());
    let left = 0;
    for (let i = 0; i < N; i++) {
      const o = i * 16, edge = Math.max(...[0, 4, 8].map(k => Math.hypot(A[o + k], A[o + k + 1], A[o + k + 2])));
      if (has.has(A.slice(o, o + 16).join())) continue;
      left++;
      if (edge < point / 2) continue;
      m4.fromArray(A, o);
      for (let c = 0; c < 8; c++) { inv.set(c & 1 ? .5 : -.5, c & 2 ? .5 : -.5, c & 4 ? .5 : -.5).applyMatrix4(m4).applyMatrix4(sun.matrixWorldInverse); assert.ok(Math.abs(inv.x) > 140 || Math.abs(inv.y) > 140, `${what}: box ${i} casts nothing`); }
    }
    return left;
  };
  move(60, 0); assert.equal(casts().M, base, 'the first map gets the whole mesh');
  let c = next(); assert.ok(c.M !== base); assert.ok(whole(c, 'at rest') >= 240, 'tiny boxes and those far from the map are left out');
  move(70, 8); c = casts(); assert.ok(c.M !== base); whole(c, 'a small move');
  move(-60, 20); assert.equal(casts().M, base, 'a large move gets the whole mesh once'); c = next(); assert.ok(c.M !== base); whole(c, 'then a new copy');
  shade.changed(); assert.equal(casts().M, base, 'changed boxes'); assert.ok(next().M !== base);
  live.more = false; assert.equal(next().M, base); live.more = true; shade.changed(); assert.ok(next().M !== base);
  scene.onBeforeRender({ isWebGLRenderer: false }, scene, camera, null); mesh.onBeforeShadow({ isWebGLRenderer: false }, mesh, camera, sun); assert.equal(mesh.instanceMatrix, base, 'WebGPU'); mesh.onAfterShadow();
  const t0 = performance.now(); for (let i = 0; i < 200; i++) { shade.changed(); scene.onBeforeRender(gl, scene, camera, null); }
  console.log(`a new shadow copy of ${N} boxes takes ${((performance.now() - t0) / 200).toFixed(3)} ms, with the test of the view`);
  shade.dispose();
}
cull.dispose(); assert.equal(scene.onBeforeRender, THREE.Object3D.prototype.onBeforeRender);
if (old) globalThis.__game = old; else delete globalThis.__game;
console.log(`[PASS] view cull: ${least} to ${most} of ${N} boxes drawn, none missing, shadows and other cameras whole`);
