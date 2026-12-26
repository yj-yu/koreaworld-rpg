// Props outside the view are left out of the picture and of nothing else: meshes split in three (app-ext/prop-levels.js), things on
// the far side of a building (userData.onWall), and the runs of landmark parts in the sun's map (app-ext/lm-shadow.js).
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { attachLevels } from '../public/app-ext/prop-levels.js';
import { createLmShadow } from '../public/app-ext/lm-shadow.js';

let seed = 11;
const R = () => (seed = (seed * 48271) % 2147483647) / 2147483647, range = (a, b) => a + (b - a) * R(), wait = ms => new Promise(r => setTimeout(r, ms));
const gl = { isWebGLRenderer: true, extensions: { has: () => true } };
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(65, 16 / 9, .3, 4000); camera.rotation.order = 'YXZ'; scene.add(camera);
const old = globalThis.__game; globalThis.__game = { camera };
const box = s => { const g = new THREE.BoxGeometry(s, s, s); g.computeBoundingSphere(); return g; };
const frame = cam => { scene.updateMatrixWorld(); cam.updateMatrixWorld(); scene.onBeforeRender(gl, scene, cam, null); };
const frustum = new THREE.Frustum(), pv = new THREE.Matrix4(), sphere = new THREE.Sphere(), m4 = new THREE.Matrix4(), v = new THREE.Vector3();
const view = cam => frustum.setFromProjectionMatrix(pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));

// A split mesh. The colour of an instance is its number, its morph weight the same: both have to move with it.
{
  const N = 240, g = box(1); g.morphAttributes.position = [g.attributes.position.clone()];
  const mesh = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial(), N); scene.add(mesh);
  for (let i = 0; i < N; i++) { const a = range(0, 6.283), r = range(2, 55); mesh.setMatrixAt(i, m4.makeTranslation(Math.cos(a) * r, range(0, 6), Math.sin(a) * r)); mesh.setColorAt(i, new THREE.Color(i / 256, 0, 0)); mesh.setMorphAt(i, { morphTargetInfluences: [i / 256] }); }
  const levels = attachLevels({ THREE, scene, mesh, far: () => { const f = box(1); f.morphAttributes.position = [f.attributes.position.clone()]; return f; } });
  await wait(20);
  const read = (cam, during) => {
    const ids = [];
    for (const m of scene.children) if (/-(std|far)$/.test(m.name) && m.count) {
      const all = m.count; m.onBeforeRender(gl, scene, cam);
      for (let i = 0; i < m.count; i++) { const id = Math.round(m.instanceColor.array[i * 3] * 256); ids.push(id); m.getMatrixAt(i, m4); mesh.getMatrixAt(id, pv); assert.deepEqual(m4.elements, pv.elements, 'place and colour belong together'); const w = { morphTargetInfluences: [0] }; m.getMorphAt(i, w); assert.ok(Math.abs(w.morphTargetInfluences[0] - id / 256) < 1e-6, 'and the morph'); }
      m.onAfterRender(); assert.equal(m.count, all, 'the table is whole again after the picture');
    }
    assert.equal(new Set(ids).size, ids.length, 'once each'); return new Set(ids);
  };
  let least = N;
  const check = what => { const has = read(camera); view(camera); for (let i = 0; i < N; i++) { mesh.getMatrixAt(i, m4); sphere.copy(mesh.geometry.boundingSphere).applyMatrix4(m4); if (!has.has(i)) assert.ok(!frustum.intersectsSphere(sphere), `${what}: ${i} is missing`); } least = Math.min(least, has.size); };
  for (let i = 0; i < 180; i++) { camera.rotation.set(range(-.3, .3), i * .035, 0); frame(camera); check('turn'); }
  for (let i = 0; i < 60; i++) { camera.rotation.set(range(-1, 1), range(0, 6.283), 0); camera.position.set(range(-20, 20), 2, range(-20, 20)); frame(camera); check('jump'); }
  assert.ok(least < N * .45, `little is left out: ${least}`);
  camera.rotation.y += 1; camera.updateMatrixWorld(); assert.equal(read(camera).size, N, 'turned after the test: all');
  frame(camera); const other = new THREE.PerspectiveCamera(90, 1, .1, 100); other.updateMatrixWorld(); assert.equal(read(other).size, N, 'a reflection sees all');
  globalThis.__koopViewCull.more = false; frame(camera); assert.equal(read(camera).size, N); globalThis.__koopViewCull.more = true;
  levels.dispose(); scene.remove(mesh);
}
// Units on the walls of a house 20 m wide and 12 m high: hidden from far behind the house, there from everywhere else.
{
  const mesh = new THREE.InstancedMesh(box(.6), new THREE.MeshBasicMaterial(), 3); mesh.userData.onWall = true; mesh.name = 'unit'; scene.add(mesh);
  mesh.setMatrixAt(0, m4.makeTranslation(0, 5, 10.2)); // looks to +z
  mesh.setMatrixAt(1, m4.makeRotationY(Math.PI).setPosition(0, 5, -10.2));
  mesh.setMatrixAt(2, m4.makeScale(-1, 1, 1).setPosition(2, 5, -10.2)); // mirrored: its front is -z
  const levels = attachLevels({ THREE, scene, mesh, far: box(.6) }); await wait(20);
  const page = levels.page.mesh, seen = (x, y, z, eye = camera) => { camera.position.set(x, y, z); camera.lookAt(0, 5, 0); camera.updateMatrixWorld(); page.onBeforeRender(gl, scene, eye); return [...page._indirectTexture.image.data.slice(0, page._multiDrawCount)]; };
  assert.deepEqual(seen(0, 2, -45), [1, 2]); assert.deepEqual(seen(0, 2, 45), [0]);
  assert.deepEqual(seen(60, 2, -20), [0, 1, 2], 'from the side both may show'); assert.deepEqual(seen(0, 130, -42), [0, 1, 2], 'over the roof too'); assert.deepEqual(seen(0, 5, -8), [0], 'inside the house nothing is judged');
  // and by lines of sight: whatever is left out has the house before every corner of it
  const house = new THREE.Box3(new THREE.Vector3(-10, 0, -9.9), new THREE.Vector3(10, 12, 9.9)), ray = new THREE.Ray();
  let gone = 0;
  for (let i = 0; i < 2000; i++) {
    const has = seen(range(-90, 90), range(1, 40), range(-90, 90));
    for (let k = 0; k < 3; k++) { mesh.getMatrixAt(k, m4); v.setFromMatrixPosition(m4); if (has.includes(k)) continue; view(camera); if (!frustum.containsPoint(v)) continue; gone++;
      for (let c = 0; c < 8; c++) { const p = v.clone().add(new THREE.Vector3(c & 1 ? .3 : -.3, c & 2 ? .3 : -.3, c & 4 ? .3 : -.3)); ray.origin.copy(camera.position); ray.direction.copy(p).sub(camera.position).normalize(); const hit = ray.intersectBox(house, new THREE.Vector3()); assert.ok(hit && hit.distanceTo(ray.origin) < p.distanceTo(ray.origin), 'left out though it shows'); } }
  }
  assert.ok(gone > 100); levels.dispose(); scene.remove(mesh);
}
// Landmark parts: the runs hold every part in the map's box, and no part outside it.
{
  const root = new THREE.Group(); root.name = 'seoul-hero-landmarks'; root.position.set(4, 0, 7); const near = new THREE.Group(); near.name = 'lm-near-x'; root.add(near); scene.add(root);
  const sun = new THREE.DirectionalLight(); sun.castShadow = true; scene.add(sun);
  const parts = Array.from({ length: 40 }, () => { const m = new THREE.Mesh(new THREE.BoxGeometry(20, range(10, 90), 14, 8, 8, 8), new THREE.MeshBasicMaterial()); m.castShadow = true; m.position.set(range(-400, 400), 20, range(-400, 400)); m.rotation.y = range(0, 3); near.add(m); return m; });
  scene.updateMatrixWorld(true);
  const ctx = { isContextLost: () => false }, lms = createLmShadow({ THREE, scene, renderer: { ...gl, shadowMap: { enabled: true }, getContext: () => ctx } });
  for (let i = 0; i < 600; i++) lms.update();
  const b = root.children.find(o => o.name === 'lm-shadow-batch'), light = new THREE.OrthographicCamera(-140, 140, 140, -140, 10, 1200), P = b.geometry.attributes.position, I = b.geometry.index.array;
  assert.ok(b.isBatchedMesh); let some = 0;
  for (let t = 0; t < 40; t++) {
    const x = range(-300, 300), z = range(-300, 300); light.position.set(x + 400, 420, z + 300); light.lookAt(x, 0, z); light.updateMatrixWorld(true); b.onBeforeShadow(gl, b, camera, light);
    const drawn = new Uint8Array(I.length); for (let i = 0; i < b._multiDrawCount; i++) drawn.fill(1, b._multiDrawStarts[i] / 4, b._multiDrawStarts[i] / 4 + b._multiDrawCounts[i]);
    let from = 0;
    for (const { end } of b.userData.spans) { let hit = false; for (let i = from; i < end; i++) { v.fromBufferAttribute(P, I[i]).applyMatrix4(b.matrixWorld).applyMatrix4(light.matrixWorldInverse); if (Math.abs(v.x) <= 140 && Math.abs(v.y) <= 140) hit = true; } if (hit) assert.ok(drawn[from], 'a part in the map is missing'); from = end; }
    some += drawn.reduce((a, c) => a + c, 0) / I.length / 40;
  }
  assert.ok(some > .02 && some < .6, 'share drawn ' + some); lms.dispose();
}
if (old) globalThis.__game = old; else delete globalThis.__game;
console.log('[PASS] props in view: split meshes, far sides of houses, landmark shadows');
