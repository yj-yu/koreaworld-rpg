// Han River pieces hidden from far street views (public/hanriver/han-far.js).
import assert from 'node:assert/strict';
import { waterDistance, decide, createHanFar, HIDE, SHOW } from '../public/hanriver/han-far.js';

// A straight river along x at z = 0, 10 km long, 200 m wide, with bends kilometres apart like the real centre line.
const spine = [[0, 0, 200], [4000, 0, 200], [10000, 0, 200]];
assert.equal(waterDistance(spine, 7000, 3100), 3000);
assert.equal(waterDistance(spine, 7000, 20), 0, 'on the water');
assert.equal(waterDistance(spine, 13000, 0), 2900, 'past the end');

// Hysteresis on distance and height: no flicker at the edges.
assert.equal(decide(false, HIDE - 1, 2), false);
assert.equal(decide(false, HIDE + 1, 2), true);
assert.equal(decide(true, SHOW + 1, 2), true, 'stays hidden between the two distances');
assert.equal(decide(true, SHOW - 1, 2), false);
assert.equal(decide(false, 9000, 40), false, 'not hidden from a raised eye');
assert.equal(decide(true, 9000, 40), true);
assert.equal(decide(true, 9000, 50), false, 'back as soon as the eye rises above roofs');

// Runtime: hides the named pieces only, restores exactly what it hid.
const obj = (name, children = []) => { const o = { name, visible: true, children }; return o; };
const water = Object.assign(obj('han-water'), { geometry: { attributes: { position: { array: new Float32Array(0) } } }, updateWorldMatrix() {}, matrixWorld: { elements: [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1] } });
const sys = obj('han-river-system', [water]), boats = obj('hangang-boats'), names = obj('han-bridge-names'), other = obj('streetlights'), pre = obj('hangang-piers');
pre.visible = false;
const signs = obj('sign-extras', [names]);
const scene = { children: [sys, boats, signs, other, pre], getObjectByName: n => n === 'han-water' ? water : null };
const cam = { position: { x: 5000, y: 31.7, z: 3000 } };
globalThis.__game = { camera: cam, heightAt: () => 30 };
const far = createHanFar({ scene });
const run = n => { for (let i = 0; i < n; i++) far.update(); };
run(15);
assert.equal(sys.visible, true, 'an unknown river is not a far one');
globalThis.__game.hanRiver = { spine }; run(15);
assert.deepEqual([sys, boats, names, other, pre].map(o => o.visible), [false, false, false, true, false]);
// The water mesh has freed its vertices by now. Standing on the bank must still show it.
cam.position.z = 120; run(15);
assert.equal(sys.visible, true, 'the river is gone from its own bank');
cam.position.z = 3000; run(15);
assert.equal(sys.visible, false);
cam.position.z = 2250; run(15);
assert.equal(sys.visible, false);
cam.position.z = 1500; run(15);
assert.deepEqual([sys, boats, names, other, pre].map(o => o.visible), [true, true, true, true, false], 'an object hidden by its owner stays hidden');
cam.position.z = 3000; run(15);
globalThis.__koopHanFar = 0; run(15);
assert.equal(sys.visible, true, 'switch restores');
console.log('han-far ok');
