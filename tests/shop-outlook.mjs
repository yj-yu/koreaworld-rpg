// The live street behind shop windows: seen from the right place, nothing nearer than the front, only where the glass is,
// and the game's camera and picture as before afterwards.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { carry, cover, createStreetLive, narrow, nearOn, SILL, TALL } from '../public/interact/street-live.js';
const near = (a, b, e, say) => assert.ok(Math.abs(a - b) < e, `${say}: ${a} is not ${b}`);
const heading = 2.1, front = { x: 100, y: 7, z: 45.06 }, out = { x: 300, y: 4, z: -80 }, room = { W: 9, D: 10 };
const n = new THREE.Vector3(Math.sin(heading), 0, Math.cos(heading)), at = carry(front, out, heading);

// ---- the room stands behind the wall, its front along it, its right hand still on the right
let p = at(100, 7, 45.06); assert.deepEqual(p, [300, 4, -80]);
p = at(100, 8.6, 40.06); near((p[0] - 300) * n.x + (p[2] + 80) * n.z, -5, 1e-9, 'five metres inside'); near(p[1], 5.6, 1e-9, 'eye height');
p = at(103, 7, 45.06); near((p[0] - 300) * n.z - (p[2] + 80) * n.x, 3, 1e-9, 'along the front');

// ---- which part of the picture the windows cover
const cam = new THREE.PerspectiveCamera(70, 16 / 9, .1, 24e3), look = (x, y, z, tx, ty, tz) => { cam.position.set(x, y, z); cam.lookAt(tx, ty, tz); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); };
const vp = () => new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).elements, wall = [[-4.5, 0, 0], [4.5, 0, 0], [4.5, TALL, 0], [-4.5, TALL, 0]];
look(0, 1.6, -4, 0, 1.6, 0); let part = cover(vp(), wall, 1600, 900);
assert.ok(part[0] >= 0 && part[0] + part[2] <= 1600 && part[3] < 900 && part[2] > 1200, 'a wide band');
look(0, 1.6, -4, 0, 1.6, -9); assert.equal(cover(vp(), wall, 1600, 900), null, 'nothing with the back to it');
look(0, 1.6, -.3, 4, 1.6, -.2); assert.ok(cover(vp(), wall, 1600, 900), 'close to the glass, looking along it');
look(0, 1.6, -4, -4, 1.6, -1); part = cover(vp(), wall, 1600, 900); assert.ok(part && part[2] < 1600, 'a slice of it');

// ---- the narrowed picture shows the same pixels, and starts at the front
look(1, 1.6, -3, .2, 1.4, 0); const full = vp(), v = new THREE.Vector4(), to = (m, q) => v.set(...q, 1).applyMatrix4(new THREE.Matrix4().fromArray(m)).clone();
part = cover(full, wall, 1600, 900); const proj = cam.projectionMatrix.clone(); narrow(proj.elements, part, 1600, 900);
const m = new THREE.Vector3(0, 0, 1).transformDirection(cam.matrixWorldInverse); nearOn(proj.elements, [m.x, m.y, m.z, cam.position.z]);
const cut = new THREE.Matrix4().multiplyMatrices(proj, cam.matrixWorldInverse).elements;
for (const q of [[0, 1, .01], [.3, 1.2, 2], [-3, .5, 9], [2, 4, 60], [-900, 300, 9e3]]) {
  const a = to(full, q), b = to(cut, q); near((a.x / a.w + 1) * 800, part[0] + (b.x / b.w + 1) / 2 * part[2], .01, 'x'); near((a.y / a.w + 1) * 450, part[1] + (b.y / b.w + 1) / 2 * part[3], .01, 'y');
  assert.ok(b.z / b.w > -1 && b.z / b.w <= 1, 'drawn'); const s = to(cut, [1, 1.6, -3].map((e, i) => e + (q[i] - e) * 1.05)); assert.ok(s.z / s.w > b.z / b.w, 'farther is deeper');
}
for (const q of [[0, 1, -.01], [.8, 1.5, -1.5], [-3, 2, -.2]]) { const b = to(cut, q); assert.ok(b.z < -b.w, 'the building itself is left out'); }

// ---- one frame of the game: street first in its own part, then the room over it; all as before afterwards
for (const target of [null, { viewport: new THREE.Vector4(0, 0, 1600, 900) }]) {
  const ports = [], calls = [], view = new THREE.Vector4(0, 0, 800, 450);
  const renderer = { autoClear: true, toneMappingExposure: 1, getRenderTarget: () => target, setRenderTarget: t => ports.push(t.viewport.toArray()), getPixelRatio: () => 2, getViewport: b => b.copy(view), setViewport: (...a) => { view.set(...a); ports.push(a); }, clearDepth: () => calls.push('depth') };
  const body = { visible: true }, cam2 = new THREE.PerspectiveCamera(70, 16 / 9, .1, 24e3); cam2.layers.set(9);
  const live = createStreetLive({ THREE, renderer, camera: cam2, person: () => body, room, front, out, heading, layer: 9, mask: 1, bright: () => 1.3 });
  const place = (x, z, tz) => { cam2.position.set(x, 8.6, z); cam2.lookAt(x, 8.5, tz); cam2.updateMatrixWorld(); };
  const state = () => [...cam2.position.toArray(), ...cam2.quaternion.toArray(), cam2.layers.mask, ...cam2.projectionMatrix.elements, renderer.autoClear, renderer.toneMappingExposure, body.visible];
  place(101, 41, 46); const was = state();
  live.seen(1); assert.equal(cam2.layers.mask, 1); near(cam2.position.y, 5.6, 1e-9, 'the game sees the street between the pictures'); live.toRoom();
  place(101, 41, 46); live.seen(1); live.seen(); live.toStreet(); near(cam2.position.y, 5.6, 1e-9, 'never twice');
  live.render(() => { calls.push('street'); assert.ok(live.drawing && !body.visible && cam2.layers.mask === 1 && renderer.toneMappingExposure === 1.3); }, () => { calls.push('room'); assert.ok(!renderer.autoClear && body.visible && cam2.layers.mask === 1 << 9); });
  assert.deepEqual(calls, ['street', 'depth', 'room']); assert.deepEqual(state(), was, 'camera and picture as before');
  assert.deepEqual(ports.at(-1), target ? [0, 0, 1600, 900] : [0, 0, 800, 450]); assert.ok(ports[0][3] < ports.at(-1)[3], 'a part of the picture');
  // The back to the windows: the city is not drawn at all
  calls.length = 0; place(101, 41, 30); live.seen(1); live.render(() => calls.push('street'), () => { calls.push('room'); assert.ok(renderer.autoClear); }); assert.deepEqual(calls, ['room']);
  // A picture that fails leaves nothing behind
  place(101, 41, 46); const ok = state(); live.seen(1); assert.throws(() => live.render(() => { throw Error('lost'); }, () => {})); assert.deepEqual(state(), ok);
}
assert.ok(SILL > .1 && SILL < .6);
// The game asks after both places where its camera is set
assert.equal(fs.readFileSync('src/main.js', 'utf8').match(/st\.window\?\.\(1?\)/g).length, 2);
// Passers-by stand kilometres from the group's origin meanwhile. Weights that miss one by a 255th would tear them apart.
assert.match(fs.readFileSync('public/people/batch.js', 'utf8'), /const SKINNED = .*skinned\.xyz \/ skinned\.w/);
console.log('shop outlook ok');
