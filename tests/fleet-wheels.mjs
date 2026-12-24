// Drive every shipped ground model using the real pack and fleet update, without WebGL.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
const dir = new URL(process.argv.includes('--dist') ? '../dist/' : '../public/', import.meta.url);
const read = p => fs.readFileSync(new URL(p, dir));
globalThis.fetch = async url => new Response(read(url.replace('fleet-core', 'fleet-pack')));
globalThis.document = {
  baseURI: dir.href,
  getElementById: () => null,
  createElement: () => ({ getContext: () => new Proxy({ getTransform: () => ({e: 0}) }, { get: (o, k) => o[k] || (() => {}) }) })
};
const { createFleetManager, setFleetSpecs, loadFleetPack } = await import('../src/fleet/index.js');
setFleetSpecs(JSON.parse(read('data/world-static.json')).fleetSpecs);
const pack = await loadFleetPack('models/fleet-pack.fmb');
const car = { pos: new T.Vector3(), yaw: 0 };
let blocked = false;
const fleet = createFleetManager({ scene: new T.Scene(), st: { mode: 'drive', pos: new T.Vector3(), car },
  coll: { push: pos => { if (blocked) pos.z = 0; } }, heightAt: () => 0, clampWorld: () => {} });
const step = (...keys) => fleet.update(1 / 30, new Set(keys), new T.Vector3());
// Cars from scripts/lib/fleet-bake/cars.js place all four wheels last in the body buffer, starting at the first axle marker.
const wheelIndices = (geometry, contact) => {
  const p = geometry.attributes.position, a = geometry.index.array, near = [0, 0, 0, 0];
  let first = p.count;
  for (let i = p.count - 4; i >= 0; i--) if (Math.abs(p.getY(i) - contact.r) < .001 && p.getY(i) === p.getY(i + 3) &&
    Math.abs(p.getZ(i) - (p.getZ(i + 3) - .04 * contact.r)) < .0015 && Math.abs(p.getX(i) - p.getX(i + 3)) > .05) first = i;
  for (let i = 0; i < a.length; i += 3) if (a[i] >= first || a[i + 1] >= first || a[i + 2] >= first) near[(p.getX(a[i]) > 0) + 2 * (p.getZ(a[i]) > (contact.front + contact.rear) / 2)] += 3;
  assert.ok(near.every(n => n === near[0]), 'four equal wheels ' + near);
  return near[0];
};
const solidWheels = { shuttle: [5664, 2622], truck_1t: [5250, 2532], firetruck: [8034, 2622], swat: [5436, 2718] };
// 2026-12-19 실제 타이어 규격으로 맞춤(scripts/lib/fleet-bake/models.js REAL 표, 셔틀은 275/70R22.5)
const radii = { sedan_c: .318, sedan_l: .358, police_ev: .371, roadster: .355, shuttle: .478, scooter_125: .252,
  sedan_mid: .334, suv_c: .369, suv_mid: .369, kcar_box: .277, truck_1t: .325, suv_ev: .365,
  pickup_ev: .45, cab_2s: .34, roadster_open: .348, ambulance: .325, firetruck: .52, swat: .50 };
const body = root => root.getObjectByName('body').geometry;
assert.deepEqual(Object.keys(pack.models).sort(), Object.keys(radii).sort());
for (const [id, r] of Object.entries(radii)) {
  car.pos.set(0, 0, 0);
  car.yaw = 0;
  fleet.selectVehicle(id, true);
  const original = fleet.model(id), base = body(original), g = body(fleet.root);
  const {front, rear} = original.userData.wheelContact;
  assert.notEqual(g, base, id);
  assert.equal(g.groups.length, base.groups.length);
  const p = base.attributes.position, q = g.attributes.position;
  let ref = p;
  const changed = i => Math.hypot(q.getX(i) - ref.getX(i), q.getY(i) - ref.getY(i), q.getZ(i) - ref.getZ(i)) > 1e-6;
  const moved = () => {
    const a = g.index.array;
    let n = 0;
    for (let i = 0; i < a.length; i += 3) if (changed(a[i]) || changed(a[i + 1]) || changed(a[i + 2])) n += 3;
    return n;
  };
  const perWheel = id === 'scooter_125' ? 3894 : original.userData.wheelContact.r ? wheelIndices(base, original.userData.wheelContact) : 480;
  assert.equal(moved(), 0, id);
  blocked = true;
  car.speed = 3;
  step();
  assert.equal(moved(), 0, id + ' blocked');
  blocked = false;
  car.speed = 3;
  step();
  assert.equal(moved(), solidWheels[id]?.[0] ?? perWheel * (id === 'scooter_125' ? 2 : 4), id + ' rolling');
  const angle = -car.pos.z / r;
  assert.ok(angle > 0);
  for (let i = 0; i < p.count; i++) if (changed(i)) {
    const z = p.getZ(i), y = p.getY(i);
    const n = base.attributes.normal;
    assert.ok(Math.abs(g.attributes.normal.getY(i) - n.getY(i) * Math.cos(angle) + n.getZ(i) * Math.sin(angle)) < .0001, id + ' normal');
    const axles = id === 'firetruck' ? [front, rear, -1.24] : [front, rear];
    assert.equal(q.getX(i), p.getX(i));
    assert.ok(axles.some(a => Math.abs(q.getY(i) - (r + (y - r) * Math.cos(angle) - (z - a) * Math.sin(angle))) < .004), id + ' rotation ' + i);
  }
  car.speed = -3;
  step();
  // 되돌아오면 거의 제자리(구름 저항과 스프링 때문에 몇 mm 남는다)
  let left = 0; for (let i = 0; i < p.count; i++) left = Math.max(left, Math.hypot(q.getX(i) - p.getX(i), q.getY(i) - p.getY(i), q.getZ(i) - p.getZ(i)));
  assert.ok(left < (id === 'scooter_125' ? .08 : .02), id + ' reverse ' + left); // 스쿠터는 발로 밀어 뒤로 간다(1.4 m/s까지)
  car.speed = 0;
  for (let i = 0; i < 400; i++) step();
  ref = q.clone();
  step('KeyA');
  assert.ok(car.steer > 0);
  assert.equal(moved(), solidWheels[id]?.[1] ?? perWheel * (id === 'scooter_125' ? 1 : 2), id + ' steering');
  for (let i = 0; i < p.count; i++) if (changed(i)) {
    const dz = p.getZ(i) - front;
    assert.ok(Math.abs(dz) <= r + .001);
    if (Math.abs(dz) > .8 * r) assert.ok((q.getX(i) - ref.getX(i)) * dz > 0, id + ' left turn');
  }
  let disposed = false;
  g.addEventListener('dispose', () => { disposed = true; });
  fleet.selectVehicle(id, true);
  assert.ok(disposed);
  assert.ok(body(fleet.root).attributes.position.array.every((v, i) => v === p.array[i]));
}
fleet.selectVehicle('sedan_c', true);
for (const shift of ['ShiftLeft', 'ShiftRight']) {
  Object.assign(car, { speed: 10, nitro: 1, fuel: 10 });
  step(shift);
  assert.ok(car.boosting && car.speed > 10 && car.nitro < 1);
  const { speed, nitro } = car;
  step();
  assert.ok(!car.boosting && car.speed < speed && car.nitro > nitro);
  for (const key of ['KeyS', 'Space']) {
    car.speed = 10;
    step(shift, key);
    assert.ok(!car.boosting && car.speed < 10);
  }
  for (const initial of [-5, 0]) {
    car.speed = initial;
    step(shift);
    assert.ok(!car.boosting && car.speed <= 0);
  }
  car.speed = 0;
  step('KeyW', shift);
  assert.ok(car.boosting && car.speed > 0);
}
car.raceMode = true;
step('ShiftLeft');
assert.ok(!car.boosting);
step('KeyW', 'KeyN');
assert.ok(car.boosting);
car.raceMode = false;
car.fuel = 0;
step('ShiftLeft');
assert.ok(!car.boosting);
fleet.dispose();
// Measure tread clearance from the actual transformed triangles on the terrain,
// a raised street and a bridge, then test that both turns lean inward.
for (const elevation of [0,.15,4]) for (const grade of [0,.08]) {
  const surfaceAt = (x,z) => elevation + x*grade;
  const bike = {pos:new T.Vector3(),yaw:0}, v = new T.Vector3();
  const f = createFleetManager({scene:new T.Scene(), st:{mode:'drive',pos:new T.Vector3(),car:bike},
    coll:{push:()=>null}, heightAt:x=>x*grade, surfaceAt, clampWorld:()=>{}});
  f.selectVehicle('scooter_125',true);
  bike.yaw = Math.PI/2;
  const mesh = f.root.getObjectByName('body'), p = mesh.geometry.attributes.position;
  assert.ok(mesh.geometry.index.count <= 12000*3);
  assert.ok(mesh.geometry.attributes.aCoat.array.includes(1), 'painted body');
  const drive = (speed, keys) => { bike.speed=speed; f.update(1/30,keys,v); };
  const straight=new Set();
  for (let frame=0; frame<60; frame++) {
    drive(5,straight);
    if (frame<15) continue;
    mesh.updateWorldMatrix(true,false);
    const gap=[Infinity,Infinity];
    for (let j=0; j<p.count; j++) if (p.getY(j)<.03) {
      const axle=+(p.getZ(j)>0);
      v.fromBufferAttribute(p,j).applyMatrix4(mesh.matrixWorld);
      gap[axle]=Math.min(gap[axle],v.y-surfaceAt(v.x,v.z));
    }
    for (const dy of gap) assert.ok(dy>=-.001 && dy<.012, 'tread contact: '+dy);
  }
  if (!grade && !elevation) for (const speed of [12,-6]) for (const side of ['KeyA','KeyD']) {
    const turn=new Set([side]);
    bike.steer=0; // the wheel was held at full lock while standing
    for(let i=0;i<45;i++) drive(speed,turn);
    const right=new T.Vector3(Math.cos(bike.yaw),0,-Math.sin(bike.yaw));
    const roll=new T.Vector3(0,1,0).applyQuaternion(f.root.quaternion).dot(right);
    const last=v.clone();
    drive(speed,turn);
    const lateral=v.clone().sub(last).dot(right);
    assert.ok(Math.abs(roll)>.05 && roll*lateral>0,side+' lean into curve at '+speed);
    for(let i=0;i<30;i++) drive(0,turn);
    assert.ok(Math.abs(bike.roll)<.001, 'upright at rest');
  }
  f.dispose();
}
console.log('Fleet wheels OK', Object.keys(radii).length);
