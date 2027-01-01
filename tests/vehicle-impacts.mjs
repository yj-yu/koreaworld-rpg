import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { setFleetSpecs } from '../src/fleet/specs.js';
import { createImpacts } from '../public/traffic-ext/impacts.js';
import makeDamage from '../public/app-ext/fleet-damage.js';

const specs = setFleetSpecs(JSON.parse(fs.readFileSync('public/data/world-static.json')).fleetSpecs);
function fixture(id = 'sedan_c', speed = 20, ram = false) {
  const car = { id, speed, yaw: Math.PI, pos: new THREE.Vector3(), hp: 100 };
  const cars = [], reports = [];
  const damage = makeDamage({ THREE, lifeText: key => key }).createCarDamage({
    scene: new THREE.Scene(), st: { car, mode: 'drive' },
  });
  car.onHit = damage.hit;
  function add(model, x, z, yaw = 0, speed = 0) {
    const spec = specs[model], motion = new Float64Array(14);
    motion[1] = speed;
    motion.set([x, 0, z, Math.sin(yaw), Math.cos(yaw), yaw], 4);
    const ag = { model, active: true, motion, order: cars.length, len: spec.length, wid: spec.width };
    cars.push(ag);
    return ag;
  }
  const physics = createImpacts({
    specs, ramming: () => ram,
    nearby(x, z, r, visit) { for (const ref of cars) visit({ kind: 0, ref }); },
    place() {}, blocked: () => false, surface: () => 0,
    lanePose: ag => ({ x: 0, z: ag.motion[6], tx: 0, tz: 1, yaw: 0, pitch: 0 }),
    report: ag => reports.push(ag),
  });
  return { car, add, physics, damage, reports };
}

for (const hz of [20, 30, 60, 120]) {
  const { car, add, physics, reports } = fixture();
  const target = add('sedan_c', 0, 4.70);
  physics.update(car, 1 / hz);
  assert.ok(Math.abs(car.speed - 6.3) < 1e-8);
  assert.ok(Math.abs(car.speed + target.skid.vz - 20) < 1e-8);
  assert.equal(car.hp, target.condition);
  assert.ok(car.hp < 100);
  const hp = car.hp;
  physics.update(car, 1 / hz);
  assert.equal(car.hp, hp);
  assert.equal(reports.length, 1);
  assert.ok(target.skid.height > 0);
  for (let i = 0; i < hz * 6; i++) physics.update(null, 1 / hz);
  assert.ok(target.motion[6] > 10);
  assert.equal(target.motion[5], 0);
  assert.equal(target.skid, null);
}

{
  const { car, add, physics } = fixture('shuttle');
  const target = add('sedan_c', 0, 7.3);
  physics.update(car, 1 / 60);
  assert.ok(target.skid.vz > 20 && car.speed > 16);
  assert.ok(car.hp > target.condition);
}
{
  const { car, add, physics, damage } = fixture('sedan_c', 35);
  const bus = add('shuttle', 0, 7.3, Math.PI, 9);
  physics.update(car, 1 / 60);
  assert.ok(car.speed < 0 && bus.condition > car.hp);
  damage.update(.016);
  assert.equal(car.wrecked, true, 'a single lethal crash triggers the existing explosion');
}
{
  const { car, add, physics, reports } = fixture('sedan_c', 0);
  const incoming = add('police_ev', -3.16, 1, Math.PI / 2, 20);
  incoming.police = true;
  physics.update(car, 1 / 60);
  assert.ok(car.kickX > 0 && Math.abs(car.spin) > .1, 'offset side hit moves and turns the player');
  assert.ok(incoming.skid.vx < 20);
  assert.ok(car.vy > 0 && car.vy <= 5);
  assert.equal(reports.length, 0, 'being rammed while stopped is not a police offense');
}
{
  function chase(ram, roadblock) {
    const { car, add, physics, reports } = fixture('sedan_c', 12, ram);
    const patrol = add('police_ev', 0, 4.5, Math.PI, roadblock ? 0 : 18);
    Object.assign(patrol, { police: true, pursuit: true, rb: roadblock });
    physics.update(car, 1 / 60);
    assert.equal(reports.length, roadblock ? 1 : 0, 'only hitting the roadblock counts against the driver');
    return car;
  }
  const hit = chase(false, false), ram = chase(true, false);
  assert.ok(hit.hp < 100 && hit.hp === ram.hp, 'one collision impulse even during a police ram');
  assert.ok(Math.abs(ram.speed - hit.speed * .6) < 1e-6, 'high wanted level enables braking on contact');
  chase(true, true);
}
{
  const { car, add, physics, reports } = fixture();
  const bridge = add('sedan_c', 0, 4.5);
  bridge.motion[5] = 5;
  add('sedan_c', 0, -4.65);
  add('sedan_c', 1.84, 0, 0, 20);
  physics.update(car, .05);
  assert.equal(car.hp, 100, 'separated decks, departing and parallel contacts cause no damage');
  assert.equal(reports.length, 0);
}
{
  const { car, add, physics } = fixture('scooter_125', 60);
  const bike = add('scooter_125', 0, -1.4, Math.PI / 2);
  physics.update(car, .05);
  assert.ok(bike.skid?.vz > 0, 'fast contact across a narrow vehicle');
}
{
  const { car, add, physics } = fixture();
  const first = add('sedan_c', 0, 4.7), next = add('sedan_c', 0, 10);
  next.parked = true;
  physics.update(car, .02);
  for (let i = 0; i < 250; i++) physics.update(null, .02);
  assert.ok(next.motion[6] > 12 && next.condition < 100, 'secondary impact moves a parked vehicle');
  assert.equal(next.skid, null);
  physics.forget(first);
  assert.equal(first.condition, 100, 'recycled instance starts undamaged');
}
console.log('[PASS] vehicle mass, recoil, spin, landing, damage, chain collisions and recovery');
