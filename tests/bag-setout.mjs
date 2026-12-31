// Delivery and handoff to both overnight renderers, independently of traffic.
import assert from 'node:assert/strict';
import { giveUp } from '../public/people/switch.js';
import * as T from 'three';
import { createSetout, tripFrom } from '../public/props-ext/bag-setout.js';
import { bagGeometry } from '../public/props-ext/night-trash.js';

const scene = new T.Scene(), pos = { x: 4, z: 4 };
const g = globalThis.__game = { st: { pos }, streamer: { collider: { sidewalkAt: () => .1 } } };
const doors = scene.userData.shopLandings = [{ x: 0, z: 0, y: .1, nx: 0, nz: 1 }];
const b = { id: 'test', x: 1, y: .09, z: 5, s: .9, sy: 1, rgb: [.8, .8, .7], yaw: 2 };
assert.ok(tripFrom(g, b, doors));
assert.equal(tripFrom(g, b, []), undefined);
assert.equal(tripFrom(g, { ...b, z: -4 }, doors), undefined);
g.streamer.collider.hits = p => p.z > 2 && p.z < 3;
assert.equal(tripFrom(g, b, doors), undefined);
delete g.streamer.collider.hits;
const source = new T.InstancedMesh(bagGeometry(T), new T.MeshStandardMaterial(), 1);
let changes = 0, disposed = 0, spawn;
const actor = () => {
  const obj = new T.Group();
  return { obj, acts: { start() {}, end() {} }, step() {}, dispose() { obj.removeFromParent(); disposed++; } };
};
const trips = createSetout(T, scene, source, () => changes++, async () => actor());
const tick = () => trips.update(.05, pos);
trips.reset(99);
assert.ok(trips.shop(b));
tick(); await Promise.resolve();
const sack = scene.getObjectByName('Carried rubbish');
assert.ok(sack.visible);
const matrix = new T.Matrix4();
sack.getMatrixAt(0, matrix);
assert.ok(matrix.elements[13] > .3 && matrix.elements[14] < 2);
for (let i = 0; i < 150 && changes === 1; i++) {
  assert.ok(trips.shop(b), 'no duplicate curb bag while the resident holds it');
  tick();
}
assert.equal(changes, 2);
sack.getMatrixAt(0, matrix);
assert.ok(new T.Vector3().setFromMatrixPosition(matrix).distanceTo(b) < .001);
assert.equal(trips.shop(b), false);
assert.equal(sack.visible, false);
for (let i = 0; i < 130; i++) tick();
assert.equal(disposed, 1);
assert.equal(trips.shop(b), false, 'no second trip when the pavement is rebuilt');
const row = [9, 1, 1, .1, 4, 0, 1];
assert.ok(trips.home(row, [[0, 0, 1]]));
tick(); await Promise.resolve();
pos.x = 160; tick();
assert.equal(disposed, 2);
assert.equal(trips.home(row, [[0, 0, 1]]), false);
pos.x = 4;
trips.reset(100);
assert.ok(trips.shop(b), 'eligible again the following night');
trips.dispose();
assert.equal(scene.children.length, 0);
const late = createSetout(T, scene, source, () => {}, () => new Promise(resolve => { spawn = resolve; }));
late.shop(b); late.update(.05, pos); late.dispose();
spawn(actor()); await Promise.resolve();
assert.equal(disposed, 3);
assert.equal(scene.children.length, 0);
// If bodies go away between the layout and the first step, return the bag
// to the curb renderer instead of waiting for a resident who cannot appear.
const retry = createSetout(T, scene, source, () => {}, async () => actor());
assert.ok(retry.shop(b));
giveUp('no people', null, true);
retry.update(.05, pos);
assert.equal(retry.shop(b), false);
assert.equal(retry.shop({ ...b, id: 'next' }), false);
retry.dispose();
console.log('[PASS] evening walk, lowering, handoff, return, rerender, interruption and late avatar');
