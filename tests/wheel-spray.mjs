// Wheel spray on a wet road: none when dry or slow, more with speed, behind the rear wheels of the nearest moving cars.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { wheelSpray, sprayK, trail, SPEED, LIFE, BIG, CARS, PUFFS } from '../public/traffic-ext/wheel-spray.js';

assert.equal(sprayK(0, 20), 0); assert.equal(sprayK(1, 0), 0); assert.equal(sprayK(1, SPEED[0]), 0); assert.equal(sprayK(NaN, 20), 0);
assert.equal(sprayK(1, SPEED[1]), 1); assert.equal(sprayK(1, 40), 1); assert.equal(sprayK(1, -SPEED[1]), 1, 'reversing counts by speed');
assert.ok(sprayK(1, 8) > 0 && sprayK(1, 8) < sprayK(1, 12) && sprayK(1, 12) < sprayK(1, 15));
assert.ok(Math.abs(sprayK(.4, 12) - .4 * sprayK(1, 12)) < 1e-9, 'a drying road gives less'); assert.equal(sprayK(3, 20), 1);
assert.equal(trail(1), 1.5); assert.equal(trail(10), 10 * LIFE); assert.equal(trail(40), 9);

const root = new THREE.Group(), uNight = { value: 0 };
const car = (slot, x, v, o = {}) => { const m = new Float32Array(14); m[1] = v; m[4] = x; m[6] = 0; return { slot, kind: 'sedan', active: true, wid: 1.8, len: 4.5, motion: m, ...o }; };
const agents = [car(1, 5, 12), car(2, 10, 14), car(3, 15, 2), car(4, 200, 14), car(5, 8, 12, { active: false })];
const S = wheelSpray(THREE, root, false, uNight), mesh = root.getObjectByName('traffic-spray');
assert.ok(mesh && !mesh.visible && mesh.material.transparent && !mesh.material.depthWrite);
S.update(.1, agents, 0, 0, 0);
assert.ok(!mesh.visible && S.stats.cars === 0, 'a dry road');
S.update(.1, agents, 0, 0, 1);
assert.equal(S.stats.cars, 2, 'the two near cars that are moving, not the crawling, the far or the parked one');
assert.ok(mesh.visible); assert.equal(mesh.count, 2 * 2 * PUFFS);
// every puff is behind the rear axle (forward is +Z), low, one line per rear wheel, carrying its age and the strength
const mat = new THREE.Matrix4(), p = new THREE.Vector3(), sides = new Set();
for (let i = 0; i < mesh.count; i++) {
  mesh.getMatrixAt(i, mat); p.setFromMatrixPosition(mat);
  const a = agents[i < 2 * PUFFS ? 0 : 1], x = p.x - a.motion[4];
  assert.ok(p.z < -4.5 * .3 && p.z > -4.5 * .3 - .26 - trail(a.motion[1]), `behind the wheel ${p.z}`);
  assert.ok(p.y > .1 && p.y < 1.2, `low ${p.y}`); assert.ok(Math.abs(x) >= 1.8 * .42 - 1e-6 && Math.abs(x) < 1.8 * .42 + .31);
  sides.add(Math.sign(x) + (i < 2 * PUFFS ? 0 : 4));
  const age = mesh.instanceColor.getX(i), k = mesh.instanceColor.getY(i);
  assert.ok(age >= 0 && age < 1); assert.ok(Math.abs(k - sprayK(1, a.motion[1])) < 1e-6);
}
assert.equal(sides.size, 4, 'both rear wheels of both cars');
// the faster car throws more, a half-dry road half as much
assert.ok(mesh.instanceColor.getY(2 * PUFFS) > mesh.instanceColor.getY(0));
S.update(.1, agents, 0, 0, .5); assert.ok(Math.abs(mesh.instanceColor.getY(0) - .5 * sprayK(1, 12)) < 1e-6);
// a two-wheeler has one track, a bus throws a larger cloud
{
  const r = new THREE.Group(), X = wheelSpray(THREE, r, false, uNight), m = r.getObjectByName('traffic-spray'), s = new THREE.Vector3(), q = new THREE.Quaternion();
  X.update(.1, [car(9, 4, 12, { wid: .74, len: 1.9, kind: 'meal' })], 0, 0, 1); assert.equal(m.count, PUFFS);
  for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, mat); p.setFromMatrixPosition(mat); assert.ok(Math.abs(p.x - 4) < 1e-6); }
  const size = big => { X.update(0, [car(7, 4, 12, big ? { isBus: true, len: 11, wid: 2.5 } : {})], 0, 0, 1); let w = 0; for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, mat); mat.decompose(p, q, s); w = Math.max(w, s.x); } return w; };
  assert.ok(Math.abs(size(true) / size(false) - BIG) < 1e-6);
  X.update(.1, Array.from({ length: 40 }, (_, i) => car(20 + i, 1 + i, 12)), 0, 0, 1); assert.equal(X.stats.cars, CARS); assert.equal(m.count, CARS * 2 * PUFFS);
  X.dispose(); assert.equal(r.children.length, 0);
}
assert.equal(wheelSpray(THREE, new THREE.Group(), true, uNight).update(.1, agents, 0, 0, 1), undefined, 'none on a low-spec device');
S.dispose(); assert.equal(root.children.length, 0);
// traffic reads the road wetness (rain, then the drying road), not snow, and fetches the module only once it is wet
const src = readFileSync(new URL('../src/traffic/index.js', import.meta.url), 'utf8');
assert.match(src, /sK = sW && sW\.mode !== 'snow' \? Mmax\(sW\.wet \|\| 0, sW\.wetCover \|\| 0\) : 0/);
assert.match(src, /sK > \.05 && !lowSpec && !spP/); assert.match(src, /sp\?\.update\(dt, agents, px, pz, sK\)/); assert.match(src, /sp\?\.dispose\(\)/);
console.log('wheel-spray ok');
