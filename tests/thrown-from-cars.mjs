// 세게 박거나 터진 차에서는 안에 있던 사람들이 튕겨 나와 구급차가 올 때까지 누워 있고, 빈 차는 다시 달리지 않는다.
// People thrown out of cars by a hard crash or an explosion (traffic-ext/road-effects.js through impacts.js).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { setFleetSpecs } from '../src/fleet/specs.js';
import { createImpacts } from '../public/traffic-ext/impacts.js';
import { wear } from '../public/traffic-ext/vehicle-wear.js';
import { seats, THROWN } from '../public/traffic-ext/road-effects.js';
import { casualties as CA } from '../public/life/casualties.js';

const specs = setFleetSpecs(JSON.parse(fs.readFileSync('public/data/world-static.json')).fleetSpecs), DT = 1 / 60;
function world(wall = Infinity) {
  const cars = [], loaded = [], scene = new THREE.Scene();
  const load = (n, id, uniform) => { loaded.push({ n, id, uniform }); n.d = { step() {}, dispose() { n.gone = true; }, acts: { start: name => ({ g: { name } }) } }; };
  const I = createImpacts({ specs, ramming: () => false, nearby: (x, z, r, visit) => { for (const ref of cars) visit({ kind: 0, ref }); }, place() {}, blocked: (x, z) => z > wall, surface: () => 0,
    lanePose: ag => ({ x: 0, z: ag.motion[6], tx: 0, tz: 1, yaw: 0, pitch: 0 }), report() {}, street: { THREE, scene, load, poleMesh: new THREE.Group(), lampMesh: new THREE.Group(), signMesh: new THREE.Group(), extraSigns: [] } });
  const add = (z, more = {}) => { const s = specs.sedan_c, motion = new Float64Array(14); motion.set([0, 0, z, 0, 1, 0], 4); const ag = { model: 'sedan_c', kind: 'sedan', active: true, spawnN: 1, slot: 3, order: cars.length, len: s.length, wid: s.width, motion, ...more }; cars.push(ag); return ag; };
  const run = (s, car = null) => { for (let t = 0; t < s; t += DT) { I.update(car, DT); wear().tick(DT); CA.step(DT); car = null; } };
  return { I, add, run, loaded, scene, end() { I.dispose(); for (const c of cars) wear().drop(c); assert.equal(CA.list.length, 0); assert.ok(loaded.every(l => l.n.closed), 'every body is handed back'); } };
}
const me = speed => ({ id: 'sedan_c', speed, yaw: Math.PI, pos: new THREE.Vector3(), hp: 100, onHit() {} });

{ // the seats: always a driver, on the left, others as often as the glass shows them
  let all = 0; for (let i = 0; i < 2000; i++) { const s = seats({ slot: i, spawnN: 1, len: 4.8, wid: 1.85 }); assert.ok(s[0][1] > 0 && s.length <= 4); all += s.length; }
  assert.ok(Math.abs(all / 2000 - 1.7) < .1, 'people per car: ' + all / 2000); assert.equal(seats({ slot: 1, isBus: true, len: 11, wid: 2.5 }).length, 4);
}
{ // a light crash leaves everybody in the car
  const w = world(), ag = w.add(4.7); w.run(DT, me(14)); assert.ok(!ag.flung && ag.condition < 100); w.run(2); assert.equal(w.loaded.length, 0); w.end();
}
{ // a hard one: they fly out beside the car, lie there, and nobody drives the car on
  const w = world(), ag = w.add(4.7), who = seats(ag).length; w.run(DT, me(22)); assert.ok(ag.flung && ag.vacant); w.run(.1); assert.equal(CA.list.length, who); assert.equal(CA.list[0].who, 'driver');
  w.run(6); const m = ag.motion;
  for (const e of CA.list) { const x = Math.abs(e.x - m[4]), z = Math.abs(e.z - m[6]); assert.ok(x > ag.wid / 2 || z > ag.len / 2, 'not under the car'); assert.ok(Math.hypot(e.x, e.z - 4.7) < 15 && e.y === 0); }
  const z = m[6]; w.run(60); assert.equal(m[6], z); assert.equal(CA.list.length, who); assert.ok(!ag.respawn);
  for (const e of [...CA.list]) { CA.claim(e.id, 'a'); CA.finish(e.id, 'a', { away: true }); } w.run(40); assert.ok(ag.respawn, 'then it is cleared away');
  ag.spawnN++; ag.respawn = 0; w.run(.1); assert.ok(!ag.flung && !ag.vacant); w.end();
}
{ // into a wall
  const w = world(20), ag = w.add(4.7); ag.motion[1] = 0; ag.skid = null; w.run(DT, me(34)); w.run(3); assert.ok(ag.flung && CA.list.length); assert.ok(CA.list.every(e => e.z <= 20.01), 'nobody goes through it'); w.end();
}
{ // an explosion, with a driver who had got out before: only the others
  const w = world(), ag = w.add(4.7, { slot: 0 }); while (seats(ag).length < 3) ag.slot++;
  ag.vacant = 'accident'; ag.condition = 16; w.run(DT, me(6)); assert.ok(ag.condition < 15 && !ag.flung); assert.equal(w.loaded.length, seats(ag).length - 1, 'dressed while it burns'); assert.ok(w.loaded.every(l => !l.n.o.visible));
  w.run(5); assert.equal(ag.condition, 0); assert.equal(CA.list.length, seats(ag).length - 1); assert.equal(ag.vacant, 'accident'); w.end();
}
{ // the driver ran from the burning car after their body was made ready: never the same person twice
  const w = world(), ag = w.add(4.7, { slot: 0 }); while (seats(ag).length < 2) ag.slot++;
  ag.condition = 16; w.run(DT, me(6)); w.run(1); globalThis.__koopAfterCrash = { cases: new Map([[ag, { b: { o: { visible: true } } }]]), hit() {} };
  w.run(5); assert.equal(CA.list.length, seats(ag).length - 1); assert.ok(w.loaded[0].n.closed); delete globalThis.__koopAfterCrash; w.end();
}
{ // parked cars and officers on foot
  const w = world(), a = w.add(4.7, { parked: true }), b = w.add(400, { ofc: [], police: true }); w.run(DT, me(30)); w.run(1); assert.ok(a.condition < 100 && !a.flung); assert.equal(w.loaded.length, 0);
  b.motion[6] = 4.7; a.motion[6] = 900; w.run(DT, me(30)); w.run(1); assert.ok(b.condition < 100 && !b.flung); w.end();
}
assert.ok(THROWN > 6);
console.log('thrown from cars ok');
