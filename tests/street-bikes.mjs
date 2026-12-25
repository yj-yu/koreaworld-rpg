// Motorbikes on the pavement (carjack/street-bikes.js): offered like a parked car, gone for good once taken, not while they lie on their side.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from '../src/three-ns.js';
import { createStreetBikes, lightBox } from '../public/carjack/street-bikes.js';
import { bikeKey, parkingPose, takenBikes } from '../public/props/parked-scooter.js';
import { keyOf } from '../public/interact/knock.js';

const scene = new THREE.Scene(), im = {}, spec = { kind: 'moto', length: 1.95, width: .74 };
const layer = (name, list) => {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), 8); m.name = name; m.count = list.length;
  list.forEach(([x, z, yaw, roll = 0], i) => { m.setMatrixAt(i, new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, yaw, roll, 'YXZ')).setPosition(x, 0, z)); m.setColorAt(i, new THREE.Color(.36, .03, .02 + i / 10)); });
  scene.add(m); return m;
};
const kerb = layer('street-clutter-motorbikes', [[0, 0, 0], [20, 0, Math.PI / 2], [40, 0, 0, 1.5]]), shop = layer('shop-fronts-3', [[0, 60, 0]]), rider = layer('npc-parked-scooter', [[0, 90, 0]]);
const fallen = { part: 5, i: 1, v: 7, key: keyOf(5, 18.5, 0), x: 20, z: 0, S: null }, moved = new Map([[fallen.key, fallen]]);
const clutter = scene.userData.clutter = { version: 7, moved, mesh: p => p === 5 ? kerb : null }; fallen.S = clutter;
const game = { scene, fleet: { specs: { scooter_125: spec } }, traffic: { agents: [{ kind: 'delivery', model: 'scooter_125', im }] }, knock: { all: [fallen] } };
const bikes = createStreetBikes({ THREE, game: () => game }), at = (x, z, r = 3.4) => bikes.near({ x, y: 0, z }, r);

const a = at(1.4, 0);
assert.ok(a && Math.abs(a.d - (1.4 - .37)) < 1e-6, 'measured to its side, not to its middle');
assert.equal(a.bike.im, im); assert.equal(a.bike.motion[9], 0); assert.ok(Math.abs(a.bike.paint.r - .36) < 1e-6, 'keeps its paint');
assert.equal(at(1.4, 0).bike, a.bike, 'the same bike is the same object');
assert.equal(at(1.4, 0, .5), null, 'something else is nearer');
assert.equal(at(5, 0), null); assert.equal(at(40.5, 0), null, 'one that lies on its side is not offered');
assert.equal(bikes.near({ x: 1.4, y: 5, z: 0 }, 3.4), null, 'another floor');

assert.ok(a.bike.take()); assert.equal(at(1.4, 0), null, 'its place is empty'); assert.ok(takenBikes(scene).has(bikeKey(0, 0)));
// pushed by a car before: the layout knows it by the place where it was put down
assert.ok(at(20, 1).bike.take()); assert.ok(takenBikes(scene).has(keyOf(5, 18.5, 0))); assert.equal(moved.size, 0); assert.equal(fallen.v, -1, 'nothing left to bump into');
for (const [z, mesh] of [[60, shop], [90, rider]]) { const b = at(1, z).bike; assert.equal(b.mesh, mesh); assert.ok(b.take()); assert.equal(at(1, z), null); }
game.traffic.agents.length = 0; layer('shop-fronts-3', []); kerb.setMatrixAt(0, new THREE.Matrix4());
assert.equal(at(1, 0), null, 'nothing to dress it in: no offer');

// everybody who puts motorbikes out leaves the place empty
for (const f of ['props-ext/street-clutter.js', 'props/shop-fronts.js', 'npc/npc-places.js']) assert.match(fs.readFileSync('public/' + f, 'utf8'), /takenBikes\((o\.)?scene\)\.has\(bikeKey\(/, f);
assert.ok(parkingPose(THREE, [0, 0, 0, 4], 0).elements[5] > .8, 'the bike of a delivery rider stands upright');

// the box keeps its light grey whatever the traffic would paint it
const lin = n => (n / 255) ** 2.2, geo = new THREE.BufferGeometry(), low = i => Math.round(geo.attributes.color.getZ(i) ** (1 / 2.2) * 255) & 7;
geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array([.7, .72, lin(217), .9, .9, lin(240), .1, .1, lin(83)]), 3));
lightBox(geo); assert.deepEqual([low(0), low(1), low(2)], [2, 0, 3], 'only the box changes');
console.log('[PASS] street bikes: offered beside, taken once, place left empty in three layers, box colour');
