// A driven car against a utility pole and a bus shelter (public/traffic-ext/road-impacts.js).
// Both stopped whoever walked and nothing on wheels: a scooter crossed the axis of a pole within 4 cm in eight directions out of
// eight, and went through the back wall of a shelter, with no speed lost and no damage. Now they are fixed supports like lamp
// posts and trees, but ones that never fall. Same harness as tests/street-impacts.mjs. Run: node tests/car-meets-poles.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { createRoadImpacts, resistance, SHELTER, GAP } from '../public/traffic-ext/road-impacts.js';
import { drivingBody } from '../public/traffic-ext/street-contact.js';

const sedan = { mass: 1.31, length: 4.7, width: 1.85 }, scooter = { mass: .134, length: 1.935, width: .74 }, bus = { mass: 11.2, length: 11, width: 2.5 };
function setup() {
  const scene = new THREE.Scene(), layer = (name, m, n = 1) => { const im = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), n + 1); im.name = name; im.count = n; im.setMatrixAt(0, m); scene.add(im); return im; };
  const far = new THREE.Matrix4().setPosition(500, 0, 500);
  const poleMesh = layer('traffic-light-poles', far), lampMesh = layer('lenses', far), signMesh = layer('signs', far);
  // a utility pole 30 m ahead (north, -z), and a bus shelter to the east that faces west (its back wall is its +v side)
  const poles = layer('', new THREE.Matrix4().setPosition(0, 0, -30));
  const shelters = layer('bus-stops', new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(40, 0, 0));
  globalThis.__game = { streetPoles: { mesh: poles } };
  const road = createRoadImpacts({ THREE, scene, coll: {}, st: {}, poleMesh, lampMesh, signMesh, extraSigns: [-1], onCyclist() {} }, () => 0, () => false);
  return { road, poles, shelters };
}
assert.equal(resistance('pole'), Infinity); assert.equal(resistance('shelter'), Infinity);
assert.ok(resistance('lamp') < 100 && resistance('tree', 8) < 200, 'lamp posts and trees still break');
// the walls are the ones a walker meets
const walker = fs.readFileSync(new URL('../public/carjack/carjack.js', import.meta.url), 'utf8').match(/const SHELTER = (\[\[.*?\]\]);/);
assert.ok(walker, 'carjack.js keeps its shelter walls'); assert.deepEqual(SHELTER, JSON.parse(walker[1]), 'a car meets the walls a walker meets');
assert.ok(GAP < scooter.width - .2, 'no gap in a wall lets the narrowest vehicle through');

{ // straight at the pole
  const { road, poles } = setup(), before = new THREE.Matrix4(); poles.getMatrixAt(0, before);
  const where = drivingBody({ pos: new THREE.Vector3(), yaw: 0, speed: 1 }, sedan);
  assert.ok(Math.abs(where.vz + 1) < 1e-9 && Math.abs(where.vx) < 1e-9, 'yaw 0 drives north in this harness');
  for (const [spec, v] of [[sedan, 15], [sedan, 40], [scooter, 7], [bus, 12]]) {
    const car = { pos: new THREE.Vector3(0, 0, -10), yaw: 0, speed: v, hp: 100, hits: 0, onHit(dv, nx, nz, pct) { this.hp -= pct || 0; this.hits++; } };
    let nose = 99;
    for (let i = 0; i < 180; i++) { const b = drivingBody(car, spec); car.pos.x += b.vx / 60; car.pos.z += b.vz / 60; road.update(car, spec, 1 / 60); nose = Math.min(nose, car.pos.z - spec.length / 2 + 30); }
    assert.ok(car.hits >= 1 && car.hp < 100, `${spec.length} m vehicle at ${v} m/s is hit and hurt: hp ${car.hp}`);
    assert.ok(nose > .18 - .05, `its nose never goes past the pole: ${nose.toFixed(2)} m short`);
    assert.ok(car.speed <= .5, `and it does not drive on: ${car.speed.toFixed(1)} m/s`);
  }
  const after = new THREE.Matrix4(); poles.getMatrixAt(0, after);
  assert.ok(after.equals(before) && !road.fallen.size, 'the pole stands as it stood, at 144 km/h too');
  // beside it nothing happens
  const car = { pos: new THREE.Vector3(1.3, 0, -10), yaw: 0, speed: 15, hp: 100, onHit() { this.hp = 0; } };
  for (let i = 0; i < 180; i++) { const b = drivingBody(car, sedan); car.pos.x += b.vx / 60; car.pos.z += b.vz / 60; road.update(car, sedan, 1 / 60); }
  assert.ok(car.hp === 100 && car.pos.z < -40, 'a car that passes 20 cm beside the pole drives on');
}
{ // the bus shelter: rotated a quarter turn, so its back wall runs north to south at x = 40.68 and its open side looks west
  const { road } = setup();
  const run = (spec, x, z, yaw, v, secs = 3) => { const car = { pos: new THREE.Vector3(x, 0, z), yaw, speed: v, hp: 100, hits: 0, onHit(dv, nx, nz, pct) { this.hp -= pct || 0; this.hits++; } }; for (let i = 0; i < secs * 60; i++) { const b = drivingBody(car, spec); car.pos.x += b.vx / 60; car.pos.z += b.vz / 60; road.update(car, spec, 1 / 60); } return car; };
  const east = -Math.PI / 2, west = Math.PI / 2, north = 0;
  for (const yaw of [east, west]) { const b = drivingBody({ pos: new THREE.Vector3(), yaw, speed: 1 }, sedan); assert.ok(Math.abs(b.vx - (yaw === east ? 1 : -1)) < 1e-9, 'east and west in this harness'); }
  // from behind (driving west into the back wall) and from the front (driving east into the open side and on to the back wall)
  const behind = run(sedan, 55, .4, west, 12), front = run(scooter, 30, .4, east, 7);
  assert.ok(behind.hits && behind.hp < 100 && behind.pos.x - sedan.length / 2 > 40.68 - .2, `from behind the car stops at the back wall: ${behind.pos.x.toFixed(2)}`);
  assert.ok(front.hits && front.hp < 100 && front.pos.x + scooter.length / 2 < 40.68 + .2, `a scooter that rides in at the front stops inside: ${front.pos.x.toFixed(2)}`);
  // across the middle of the back wall, where no single post stands: no gap
  for (const z of [-3.3, -1.9, -.7, .9, 2.1, 3.2]) { const c = run(scooter, 50, z, west, 9); assert.ok(c.hits && c.pos.x - scooter.length / 2 > 40.68 - .2, `no way through the back wall at z ${z}: ${c.pos.x.toFixed(2)}`); }
  // a bus at the kerb in front of it (2.4 m off the walls) and a car past its ends drive on
  const kerb = run(bus, 37.6, 30, north, 8, 6), past = run(sedan, 40, 12, west, 12);
  assert.ok(kerb.hp === 100 && kerb.pos.z < -15, 'a bus drives along the open side untouched');
  assert.ok(past.hp === 100 && past.pos.x < 20, 'and a car drives past the end of the shelter');
  assert.ok(!road.fallen.size, 'no shelter falls');
}
console.log(`car-meets-poles: OK (utility pole and bus shelter stop a scooter, a car and a bus; ${SHELTER.length} walls, a point every ${GAP} m)`);
process.exit(0);
