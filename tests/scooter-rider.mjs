// The rider of a scooter: the player's body in the order of stepWorld (carjack/carjack.js fitRider), and a friend with somebody behind (online/crew.js).
import * as THREE from 'three';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createCarjack } from '../public/carjack/carjack.js';
import { createCrew } from '../public/online/crew.js';
import { personDouble } from './helpers/person-double.mjs';

const element = () => ({ style: {}, classList: { toggle() {}, contains() { return false; } },
  append() {}, querySelector: element, remove() {}, appendChild() {}, addEventListener() {} });
globalThis.document = { getElementById: element, body: element(), head: element(), createElement: element, baseURI: 'http://x/' };
const read = p => fs.readFileSync('public/' + p);
globalThis.fetch = async p => new Response(read(p));
const car = { pos: new THREE.Vector3(2341, 28, -1081), yaw: 1.2, speed: 0 };
const st = { mode: 'drive', pos: car.pos.clone(), car, onGround: true, yaw: 0, camPitch: .3, camYaw: 0, vy: 0 };
const root = new THREE.Group(), p = new THREE.Group(), velVec = new THREE.Vector3();
const fleet = { currentSpec: { kind: 'moto' }, currentId: 'scooter_125', specs: {}, root };
globalThis.addEventListener = () => {};
globalThis.window = { __game: { fleet, scene: new THREE.Scene() } };
const cj = createCarjack({ THREE, st, keys: new Set(), camera: new THREE.PerspectiveCamera(),
  velVec, toast() {}, getPerson: () => p, surfaceAt: () => 0, coll: { push: () => null } });
root.position.copy(car.pos);
const bike = new THREE.Group();
bike.rotation.y = Math.PI;
root.add(bike);
let body = null;
const wear = (profile, scale) => { body?.dispose(); body = personDouble(profile, { scale }); body.obj.name = 'seoul-quaternius-avatar'; Object.assign(body.obj.userData, { sits: true, settle() {} }); p.add(body.obj); };
const frame = () => { body.step(1 / 60, 0); cj.update(1 / 60); p.updateMatrixWorld(true); };
const joint = name => bike.worldToLocal(p.getObjectByName(name).getWorldPosition(new THREE.Vector3()));
const v = new THREE.Vector3();
let worst = 0;
for (const [sex, scale] of [['m', 1], ['m', 1.06], ['f', .95], ['f', 1.04]]) {
  wear({ body: sex }, scale);
  for (let i = 0; i < 90; i++) {
    root.rotation.set(.1, car.yaw, Math.sin(i / 12) * .43, 'YXZ');
    frame();
    for (const side of ['L', 'R']) {
      const s = side === 'L' ? 1 : -1;
      const knee = joint('LowerLeg' + side), hip = joint('UpperLeg' + side);
      assert.ok(s * knee.x > .13 && knee.z > .16, 'knees stay on their own side of the fairing ' + knee.toArray());
      assert.ok(Math.abs(hip.z + .12) < .01 && Math.abs(hip.y - .86) < .025, 'hips over saddle ' + hip.toArray());
      const foot = joint('Foot' + side);
      assert.ok(Math.abs(foot.x - s * .19) < .02 && Math.abs(foot.y - .393) < .02 && foot.z > .015 && foot.z < .15, 'ankle on footboard ' + foot.toArray());
      const grip = joint('Middle2' + side).distanceTo(v.set(s * .275, 1.066, .38)); worst = Math.max(worst, grip); assert.ok(grip < .012, 'knuckles over grip ' + grip);
    }
  }
}
cj.setFp(true); frame(); assert.ok(!p.visible);
cj.setFp(false); frame(); assert.ok(p.visible && joint('LowerLegR').x < -.16);
st.mode = 'walk'; velVec.setScalar(0);
for (let i = 0; i < 45; i++) frame();
assert.ok(p.worldToLocal(p.getObjectByName('FootL').getWorldPosition(v)).y < .12, 'returns to standing');

// a friend rides, another sits behind: both bodies are posed once and stay so, and get their own clip back afterwards
{
  const peers = new Map(), scene = new THREE.Scene(), cam = new THREE.Vector3(0, 2, 5), specs = { scooter_125: { kind: 'moto' } }; globalThis.__game = { cj, fleet: { specs } };
  const peer = (id, mode, x) => { const root = new THREE.Group(), av = personDouble({ body: id === 'a' ? 'm' : 'f' }); root.position.x = x; scene.add(root); root.add(av.obj); av.obj.visible = false; const e = { id, mode, has: true, x, y: 0, z: 0, root, av }; peers.set(id, e); return e; };
  const a = peer('a', 'd', 0), b = peer('b', 'p', .4), model = new THREE.Group(); model.userData.fleetId = 'scooter_125'; model.rotation.y = Math.PI; a.car = new THREE.Group(); a.car.add(model); a.root.add(a.car);
  const crew = createCrew({ THREE, st: { mode: 'walk' }, peers, myId: () => 'me', riding: () => null });
  for (let i = 0; i < 100 && crew.seated.length < 2; i++) { crew.step(.016, cam); await new Promise(r => setTimeout(r, 5)); }
  assert.deepEqual(crew.seated.sort(), ['a', 'b']); assert.ok(a.av.obj.visible && b.av.obj.visible); scene.updateMatrixWorld(true);
  const on = (e, n) => model.worldToLocal(e.av.obj.getObjectByName(n).getWorldPosition(new THREE.Vector3())), steps = a.av.steps;
  for (const [side, s] of [['L', 1], ['R', -1]]) { assert.ok(on(a, 'Middle2' + side).distanceTo(v.set(s * .275, 1.066, .38)) < .012, 'the friend holds the grips'); assert.ok(on(b, 'UpperLeg' + side).z < on(a, 'UpperLeg' + side).z - .4, 'one behind the other'); }
  crew.step(.016, cam); assert.equal(a.av.steps, steps, 'no clip moves a rider'); b.mode = 'w'; crew.step(.016, cam); assert.deepEqual(crew.seated, ['a']);
  peers.clear(); crew.step(.016); assert.equal(crew.seated.length, 0);
}
console.log(`[PASS] scooter riders: feet, knees and hands (within ${(worst * 1000).toFixed(0)} mm) through bodies, turns and dismount, a friend and a passenger`);
