import assert from 'node:assert/strict';
import * as THREE from 'three';
import { cabinOf } from '../public/carjack/occupants.js';
import { cabinDesign } from '../public/carjack/driver-cabins.js';
import { createDuty } from '../public/jobs/duty.js';
import { createNightServices } from '../public/traffic-ext/night-services.js';
import { createCrew } from '../src/snow-crew.js';
import { sweptAt } from '../src/road-snow.js';
import { swept } from '../public/winter/field.js';
import { SEC, worth } from '../public/jobs/pay.js';

const car = { pos: new THREE.Vector3(), speed: 0, yaw: Math.PI };
const st = { car, pos: new THREE.Vector3(), mode: 'walk', onGround: true, yaw: 0 };
const scene = new THREE.Scene(), snowPaths = new Float32Array(48), paths = new Float32Array(128);
const weather = { lying: 1, mode: 'snow', winter: { at: (x,y,z) => ({ snow: 1, clean: swept(snowPaths,x,y,z) }) } };
const coll = {
  roadAt: x => x < 2 ? 0 : -Infinity,
  kindAt: x => x < 2 ? 1 : 2,
  sidewalkAt: x => x >= 2 ? 0 : -Infinity,
  clearedAt: p => p.x < -3 || sweptAt(p, paths)
};
const crew = createCrew(scene, { collider: coll, snowPaths, roadSegsAround: () => [], entrancesNear: () => [] });
const nightServices = createNightServices({ THREE, scene, paths });
const paid = [], quests = {
  duty(m) { this.dutyNow = m; },
  finishJob(id, o) { assert.equal(id, 'snow'); paid.push(o.base); return { won: o.base }; }
};
const fleet = {
  currentId: 'sedan_c',
  preparePlough(size, make) { this.make = make; },
  selectVehicle(id) {
    this.currentId = id;
    this.plough?.dispose();
    this.model = id === 'snowplow' ? this.make(THREE) : null;
    this.plough = this.model?.plough;
  }
};
globalThis.__game = { scene, st, fleet, quests, weather, streamer: {collider: coll}, traffic: {nightServices},
  ensureQuests: () => quests, toggleCar() { st.mode = st.mode === 'drive' ? 'walk' : 'drive'; } };
const duty = createDuty({ THREE, scene, st, coll, dispatch: { add() {} } });
let clock = 0;
function travel(n, step = 0, dt = .05) {
  for (let i = 0; i < n; i++) {
    const p = duty.D.me();
    p.z += step;
    clock += dt;
    nightServices.update(dt, clock, p.x, p.z, 12, {agents: []});
    duty.step(dt);
    crew.update(dt, p, weather);
  }
}
const press = id => assert.ok(quests.dutyNow.on(id), id);
await duty.start('snow');
assert.equal(fleet.currentId, 'snowplow');
const spec = { kind: 'bus', height: 3.24 };
const cabin = cabinOf(fleet.model.userData.fleetId, fleet.model, spec);
const view = cabinDesign('snowplow', spec, cabin.seats[0]);
assert.ok(view.eye > view.glass[3] && view.eye < view.glass[1]);
assert.ok(cabin.wheel[1] > cabin.seats[0][2]);
travel(10);
press('blade');
car.speed = 5;
travel(260, .25);
assert.ok(!paths.some(Boolean), 'raised blade leaves snow untouched');
press('blade');
car.pos.x = -5;
travel(260, .25);
assert.equal(paid.length, 0, 'an arterial is already clear');
car.pos.x = 0;
travel(250, .25);
assert.equal(paid.length, 1, 'one stretch by truck');
assert.ok(sweptAt({x:0, y:0, z:car.pos.z}, paths));
const mesh = fleet.model.getObjectByName('snow-truck-detail');
assert.equal(mesh.count, 1);
assert.ok(mesh.geometry.attributes.bladeLoad.getX(0) > 0);
assert.notEqual(mesh.geometry.attributes.plowState.getY(0), 0);
car.speed = -5;
travel(250, -.25);
car.speed = 5;
travel(250, .25);
assert.equal(paid.length, 1, 'reverse and a second pass never pay twice');
car.speed = 0;
travel(4);
press('walk');
st.pos.x = 3;
travel(2);
press('shovel');
travel(130, .1);
assert.equal(st.doing, null);
press('shovel');
travel(1);
travel(125, .1);
assert.equal(st.doing.do, 'push_snow');
assert.equal(scene.getObjectByName('Snow crew').count, 4);
assert.ok(scene.getObjectByName('Shovelled snow').count > 0);
assert.ok(swept(snowPaths, 3, 0, st.pos.z));
assert.equal(paid.length, 2, 'one stretch on foot');
st.pos.z += 500;
travel(1);
weather.lying = 0;
travel(180, .1);
assert.equal(st.doing, null);
assert.deepEqual(paid, Array(2).fill(worth('snow', SEC.snow())));
weather.lying = 1;
travel(2);
press('truck');
travel(1);
assert.equal(st.mode, 'drive');
assert.equal(st.doing, null);
// Thin lying snow after the fall has ended pays the truck like the shovel,
// and the cleared strip stays. A bare road pays nothing.
Object.assign(weather, { mode: 'clear', lying: .25 });
travel(1);
assert.ok(!nightServices.plowing, 'the city trucks have gone home');
car.pos.set(0, 0, car.pos.z + 500);
car.speed = 5;
travel(260, .25);
assert.equal(paid.length, 3, 'lying snow the job accepts pays the truck');
assert.ok(sweptAt({x:0, y:0, z:car.pos.z}, paths));
weather.lying = .2;
car.pos.z += 500;
travel(260, .25);
assert.equal(paid.length, 3, 'bare road');
assert.ok(!paths.some(Boolean));
car.speed = 0;
weather.lying = 1;
travel(2);
press('off');
assert.equal(scene.userData.snowShovel, undefined);
assert.equal(fleet.currentId, 'sedan_c');
assert.equal(st.costume, null);
crew.dispose();
assert.equal(scene.children.length, 0);
console.log('snow job OK');
