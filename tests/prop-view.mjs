// Props outside the view are left out of the picture and of nothing else: meshes split in three (app-ext/prop-levels.js), things on
// the far side of a building (userData.onWall), props and far cars behind the skyline of the houses (src/horizon.js), and the runs of landmark parts in the sun's map (app-ext/lm-shadow.js).
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { attachLevels } from '../public/app-ext/prop-levels.js';
import { createHorizon } from '../src/horizon.js';
import { createCarDraw } from '../public/app-ext/car-draw.js';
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
  // Consume only the ranges a renderer would see. Occasionally skip a
  // draw so a later swap must preserve the pending upload as well.
  const sent = new Map();
  let draws = 0, partial = 0;
  const read = (cam, during) => {
    draws++;
    const ids = [];
    for (const m of scene.children) if (/-(std|far)$/.test(m.name) && m.count) {
      const all = m.count;
      if (draws % 3) for (const a of [m.instanceMatrix, m.instanceColor]) {
        if (!sent.has(a)) sent.set(a, new Float32Array(a.array.length).fill(NaN));
        const data = sent.get(a), end = all * a.itemSize;
        assert.ok(a.updateRanges.length <= 1);
        for (const r of a.updateRanges) {
          assert.ok(r.count > 0 && r.start + r.count <= end);
          if (r.count < end) partial++;
          data.set(a.array.subarray(r.start, r.start + r.count), r.start);
        }
        assert.deepEqual(data.subarray(0, end), a.array.subarray(0, end), 'all live rows, including shadows');
        a.clearUpdateRanges();
      }
      m.onBeforeRender(gl, scene, cam);
      for (let i = 0; i < m.count; i++) { const id = Math.round(m.instanceColor.array[i * 3] * 256); ids.push(id); m.getMatrixAt(i, m4); mesh.getMatrixAt(id, pv); assert.deepEqual(m4.elements, pv.elements, 'place and colour belong together'); const w = { morphTargetInfluences: [0] }; m.getMorphAt(i, w); assert.ok(Math.abs(w.morphTargetInfluences[0] - id / 256) < 1e-6, 'and the morph'); }
      m.onAfterRender(); assert.equal(m.count, all, 'the table is whole again after the picture');
    }
    assert.equal(new Set(ids).size, ids.length, 'once each'); return new Set(ids);
  };
  let least = N;
  const check = what => { const has = read(camera); view(camera); for (let i = 0; i < N; i++) { mesh.getMatrixAt(i, m4); sphere.copy(mesh.geometry.boundingSphere).applyMatrix4(m4); if (!has.has(i)) assert.ok(!frustum.intersectsSphere(sphere), `${what}: ${i} is missing`); } least = Math.min(least, has.size); };
  for (let i = 0; i < 180; i++) { camera.rotation.set(range(-.3, .3), i * .035, 0); frame(camera); check('turn'); }
  for (let i = 0; i < 60; i++) { camera.rotation.set(range(-1, 1), range(0, 6.283), 0); camera.position.set(range(-20, 20), 2, range(-20, 20)); frame(camera); check('jump'); }
  assert.ok(partial > 0, 'a turn can upload just the swapped rows');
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
// A neighbourhood of flat houses with things on the roofs, on the walls and on the ground. What the player's camera leaves out must have
// a house before every corner of it, and shadows, other cameras and pictures without a skyline keep it.
{
  const houses = [], rect = (x0, z0, x1, z1, top) => ({ pts: [x0, z0, x1, z0, x1, z1, x0, z1], x0, z0, x1, z1, top, ridge: undefined });
  for (let a = -6; a <= 6; a++) for (let b = -6; b <= 6; b++) if (a && b) houses.push(rect(a * 16 - 6, b * 16 - 6, a * 16 + 6, b * 16 + 5, range(6, 16)));
  const horizon = createHorizon(() => [houses], () => 0), N = 600, mesh = new THREE.InstancedMesh(box(.8), new THREE.MeshBasicMaterial(), N); mesh.name = 'roof'; scene.add(mesh);
  for (let i = 0; i < N; i++) {
    const h = houses[i >> 2 & 127], roof = i % 4 < 3, s = roof ? [range(.5, 3), range(.4, 3), range(.5, 3)] : [.6, .8, .6];
    mesh.setMatrixAt(i, m4.makeRotationY(range(0, 6)).scale(v.set(...s)).setPosition(roof ? range(h.x0 + 1.6, h.x1 - 1.6) : h.x1 + .6, roof ? h.top + s[1] * .4 : .4, range(h.z0 + 1.6, h.z1 - 1.6)));
  }
  const levels = attachLevels({ THREE, scene, mesh, far: box(.8) }); await wait(20);
  const page = levels.page.mesh, eye = { ...gl, occluded: horizon.hides }, ray = new THREE.Ray(), hit = new THREE.Vector3(), solid = houses.map(h => new THREE.Box3(new THREE.Vector3(h.x0, -1, h.z0), new THREE.Vector3(h.x1, h.top, h.z1)));
  const look = (x, y, z, yaw) => { camera.position.set(x, y, z); camera.rotation.set(0, yaw, 0); camera.updateMatrixWorld(); for (let i = 0; i < 12; i++) horizon.update(camera); };
  const ids = (r, cam = camera) => { page.onBeforeRender(r, scene, cam); return new Set(page._indirectTexture.image.data.slice(0, page._multiDrawCount)); };
  camera.userData.main = true;
  let all = 0, left = 0;
  const check = what => {
    const whole = ids(gl), some = ids(eye); all += whole.size; left += some.size;
    for (const i of whole) if (!some.has(i)) for (let c = 0; c < 8; c++) {
      mesh.getMatrixAt(i, m4); v.set(c & 1 ? .4 : -.4, c & 2 ? .4 : -.4, c & 4 ? .4 : -.4).applyMatrix4(m4);
      ray.origin.copy(camera.position); ray.direction.copy(v).sub(camera.position); const d = ray.direction.length(); ray.direction.normalize();
      assert.ok(solid.some(h => ray.intersectBox(h, hit) && hit.distanceTo(ray.origin) < d), `${what}: ${i} is left out though it shows`);
    }
    return [whole, some];
  };
  for (let t = 0; t < 30; t++) { const x = range(-3, 3), z = range(-80, 80), yaw = range(0, 6.283); look(x, 1.7, z, yaw); for (let i = 0; i < 12; i++) check('standing'); for (let i = 1; i < 12; i++) { look(x, 1.7 + i * .02, z + i * .4, yaw); check('walking'); } }
  assert.ok(left < all * .4, `little is left out on the street: ${left} of ${all}`);
  for (let t = 0; t < 40; t++) { look(range(-60, 60), range(14, 60), range(-60, 60), range(0, 6.283)); check('from above'); }
  look(0, 1.7, 40, 0); for (let i = 0; i < 9; i++) check('settle');
  const [whole, some] = check('street'); assert.ok(some.size < whole.size);
  // one that is lifted over the roofs shows within the next pictures, and so does everything when the houses go
  const gone = [...whole].find(i => !some.has(i)); mesh.getMatrixAt(gone, m4); const was = m4.clone(); m4.elements[13] = 90; mesh.setMatrixAt(gone, m4); mesh.instanceMatrix.needsUpdate = true;
  camera.rotation.x = .9; camera.lookAt(m4.elements[12], 90, m4.elements[14]); camera.updateMatrixWorld(); assert.ok(ids(eye).has(gone), 'moved into sight'); mesh.setMatrixAt(gone, was); mesh.instanceMatrix.needsUpdate = true; look(0, 1.7, 40, 0);
  for (let i = 0; i < 9; i++) ids(eye);
  const other = new THREE.PerspectiveCamera(65, 16 / 9, .3, 4000); other.position.copy(camera.position); other.updateMatrixWorld(); assert.deepEqual(ids(eye, other), whole, 'a reflection sees all');
  const light = new THREE.OrthographicCamera(-120, 120, 120, -120, 1, 400); light.position.set(0, 200, 0); light.lookAt(0, 0, 0); light.updateMatrixWorld(); page.onBeforeShadow(eye, page, camera, light); assert.ok(page._multiDrawCount > whole.size && page._multiDrawCount > N * .9, 'the shadow keeps what the picture leaves out');
  globalThis.__koopViewCull.skyline = false; assert.deepEqual(ids(eye), whole); globalThis.__koopViewCull.skyline = true;
  page.position.y = 1; page.updateMatrixWorld(); page.position.y = 0; const lifted = ids(eye); page.updateMatrixWorld(); assert.ok(lifted.size > some.size, 'a page that is not at the origin is not judged');
  const full = [...houses]; houses.length = 0; horizon.enabled = false; look(0, 1.7, 40, 0); assert.ok(ids(eye).size >= some.size); for (let i = 0; i < 9; i++) ids(eye); assert.deepEqual(ids(eye), whole, 'no houses, nothing hidden'); houses.push(...full); horizon.enabled = true;
  levels.dispose(); scene.remove(mesh);

  // Far cars keep their place in the list. Those behind a house or out of the picture have nothing to draw.
  const root = new THREE.Group(), frames = [], raf = globalThis.requestAnimationFrame; root.name = 'seoul-ai-traffic'; scene.add(root); globalThis.requestAnimationFrame = f => frames.push(f);
  for (const kind of ['a', 'b']) {
    const g = new THREE.BoxGeometry(1.8, 1.5, 4.4).translate(0, .75, 0), n = g.attributes.position.count; g.deleteAttribute('uv'); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aSig', new THREE.InstancedBufferAttribute(new Float32Array(40), 1));
    const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial(), 40); m.name = `traffic-${kind}-far`; root.add(m);
    for (let i = 0; i < 40; i++) m.setMatrixAt(i, m4.makeRotationY(range(0, 6)).setPosition((i % 5 - 2) * 32 + (i % 5 === 2 ? 0 : 8), 0, range(-90, 90)));
  }
  const r = { ...eye, properties: { get: () => ({ currentProgram: { program: {}, isReady: () => true } }) }, compile() {}, domElement: {}, getContext: () => ({ getProgramParameter: () => true, isContextLost: () => false }) };
  scene.updateMatrixWorld(true); const cars = createCarDraw({ THREE, scene, renderer: r }); cars.tick(); for (let i = 0; i < 50 && frames.length; i++) frames.shift()(); globalThis.requestAnimationFrame = raf;
  const m = cars.page.mesh; let shown = 0, total = 0;
  for (let t = 0; t < 60; t++) {
    look(range(-2, 2), 1.7, range(-60, 60), range(0, 6.283)); m.onBeforeRender(r, scene, camera); assert.equal(m._multiDrawCount, 80); view(camera);
    for (let i = 0; i < 80; i++) {
      total++; if (m._multiDrawCounts[i]) { shown++; assert.equal(m._multiDrawCounts[i], 36); continue; }
      cars.page.meshes[Math.floor(i / 40)].getMatrixAt(i % 40, m4);
      for (let c = 0; c < 8; c++) { v.set(c & 1 ? .9 : -.9, c & 2 ? 1.5 : 0, c & 4 ? 2.2 : -2.2).applyMatrix4(m4); if (!frustum.containsPoint(v)) continue; ray.origin.copy(camera.position); ray.direction.copy(v).sub(camera.position); const d = ray.direction.length(); ray.direction.normalize(); assert.ok(solid.some(h => ray.intersectBox(h, hit) && hit.distanceTo(ray.origin) < d), 'a car that shows is left out'); }
    }
  }
  assert.ok(shown < total * .3, `cars drawn: ${shown} of ${total}`);
  globalThis.__koopViewCull.more = false; m.onBeforeRender(r, scene, camera); assert.ok(m._multiDrawCounts.slice(0, 80).every(c => c === 36), 'switched off: all'); globalThis.__koopViewCull.more = true;
  cars.dispose(); scene.remove(root); camera.userData.main = false;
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
console.log('[PASS] props in view: split meshes, far sides of houses, things and cars behind the houses, landmark shadows');
