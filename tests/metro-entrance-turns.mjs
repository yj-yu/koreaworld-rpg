// The small views into far subway entrances (public/metro/metro-hall.js createOpening): while the camera hardly moves one of the three
// is drawn a frame. A view must be drawn at once when the camera turns, moves on, or shows another entrance, and its picture must lie on
// the mouth exactly as the camera that drew it saw it.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createOpening } from '../public/metro/metro-hall.js';
import { stationPath } from '../public/metro/metro-path.js';

const world = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 2, .1, 500);
let drawn = 0, target = null;
const renderer = { getRenderTarget: () => target, setRenderTarget: t => { target = t; }, render: () => { drawn++; } };
const o = createOpening(THREE, () => new THREE.BufferGeometry(), world, renderer, camera, stationPath(), null, null);
const exits = [-6, 0, 6].map(x => ({ x, y: 0, z: -20, yaw: 0, scale: 1 }));
camera.position.set(0, 1.7, 0); camera.lookAt(0, 0, -20);
const frame = (list = exits) => { drawn = 0; o.hide(); for (const e of list) o.render(e, null, null, true); return drawn; };
const shown = () => world.children.filter(c => c.visible).length;

for (let i = 0; i < 4; i++) frame(); // one new view is made a frame
for (let i = 0; i < 9; i++) { assert.equal(frame(), 1, 'one view a frame while standing'); assert.equal(shown(), 3, 'all three stay in the picture'); }
let sum = 0;
for (let i = 0; i < 30; i++) { camera.position.z -= .025; sum += frame(); }
assert.ok(sum <= 33, `walking draws about one a frame: ${sum} in 30`);
camera.rotateY(.05); assert.equal(frame(), 3, 'a turn draws all');
camera.position.x += .8; assert.equal(frame(), 3, 'a jump draws all');
frame(); frame();
drawn = 0; assert.ok(frame([{ ...exits[0], x: -9 }, exits[1], exits[2]]) >= 1);
const fresh = frame([{ ...exits[0], x: -12 }]); assert.equal(fresh, 1, 'another entrance is drawn at once');

// A new picture shows a rectangle of the screen: its place is the place on screen, stretched the same way for every point of the mouth.
frame(); camera.rotateY(-.05); assert.equal(frame(), 3);
const w = world.children.filter(c => c.visible)[1], m = w.material.uniforms.crop.value, pts = [[-1, -2], [1, -2], [-1, 2], [1, 2], [0, 0]];
const inPicture = pts.map(([x, y]) => { const p = new THREE.Vector4(x, y, 0, 1).applyMatrix4(m); return [p.x / p.w, p.y / p.w]; });
const onScreen = pts.map(([x, y]) => new THREE.Vector3(x, y, 0).applyMatrix4(w.matrixWorld).project(camera));
for (const [k, c] of [[0, 'x'], [1, 'y']]) {
  const s = (inPicture[3][k] - inPicture[0][k]) / (onScreen[3][c] - onScreen[0][c]), t = inPicture[0][k] - s * onScreen[0][c];
  pts.forEach((_, i) => assert.ok(Math.abs(s * onScreen[i][c] + t - inPicture[i][k]) < 1e-6, 'the picture lies where the camera saw the mouth'));
}
// A kept picture keeps its place on the ground.
let kept = 0;
for (let i = 0; i < 6; i++) { const old = m.clone(); camera.position.x += .004; frame(); if (old.equals(m)) kept++; }
assert.equal(kept, 4, 'drawn anew every third frame');
o.dispose();

// A picture drawn on WebGPU starts with its top row. The same view must read it from the other end, or the stairs hang from the ceiling.
{
  const crops = [false, true].map(isWebGPURenderer => {
    const world = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 2, .1, 500);
    camera.position.set(0, 1.7, 0); camera.lookAt(0, 0, -20);
    if (isWebGPURenderer) { camera.coordinateSystem = THREE.WebGPUCoordinateSystem; camera.updateProjectionMatrix(); }
    let eye = null;
    const renderer = { isWebGPURenderer, getRenderTarget: () => null, setRenderTarget() {}, render: (_, view) => { eye = view; } };
    const o = createOpening(THREE, () => new THREE.BufferGeometry(), world, renderer, camera, stationPath(), null, null);
    o.hide(); o.render(exits[1], null, null, true);
    assert.equal(eye.coordinateSystem, camera.coordinateSystem, 'the renderer keeps the cropped view');
    const w = world.children.find(c => c.visible), at = new THREE.Vector4(.3, 1.2, 0, 1).applyMatrix4(w.material.uniforms.crop.value);
    o.dispose(); return [at.x / at.w, at.y / at.w];
  });
  assert.ok(Math.abs(crops[0][1]) > .1);
  assert.ok(Math.abs(crops[0][0] - crops[1][0]) < 1e-6 && Math.abs(crops[0][1] + crops[1][1]) < 1e-6, `upside down on one renderer: ${crops}`);
}
console.log('[PASS] entrance views take turns', { walking: sum, kept });
