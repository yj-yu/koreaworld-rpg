// 세워 둔 차(traffic.parked) 훔치기: 운전자 없이 문을 따고 타며, 탈 때 traffic.takeParked로 자리를 비운다.
// 사양 없는 차종과 스스로 움직이는 주차장 차(im 없음)는 고르지 않는다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from '../src/three-ns.js';

const el = () => ({ style: {}, classList: { contains: () => false }, append() {}, appendChild() {}, blur() {}, textContent: '' });
globalThis.document = { createElement: el, body: el(), activeElement: null, baseURI: 'http://x/', head: el() };
globalThis.addEventListener = () => {};
globalThis.dispatchEvent = () => true;
globalThis.CustomEvent ??= class { constructor(t, o) { this.type = t; this.detail = o?.detail; } };
globalThis.localStorage = { getItem: () => null, setItem() {} };
globalThis.fetch = () => Promise.reject(new Error('offline'));

const scene = new THREE.Scene();
const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1.8, 1.4, 4.5), new THREE.MeshBasicMaterial(), 12);
im.name = 'traffic-sedan'; im.pk0 = 9; im.sigA = new Float32Array(12).fill(24 + 16 / 2048);
for (let i = 0; i < 12; i++) im.setColorAt(i, new THREE.Color(0x335577));
const motion = (x, z, yaw) => { const m = new Float64Array(14); m[4] = x; m[6] = z; m[7] = Math.sin(yaw); m[8] = Math.cos(yaw); m[9] = yaw; return m; };
const PKE = { L: 1 };
const im2 = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), 12); im2.pk0 = 9;
const crane = { im: im2, i: 10, motion: motion(-3, 0, 0), len: 9.8, wid: 2.5, edge: PKE, model: 'traffic-crane' };
const actor = { motion: motion(-12, 8, 0), len: 4.7, wid: 1.85, edge: PKE, model: 'traffic-sedan' }; // rest area actor: no im
const car = { im, i: 11, motion: motion(3, 0, Math.PI / 2), len: 4.7, wid: 1.85, edge: PKE, model: 'traffic-sedan' };
const parked = [crane, actor, car];
// running traffic of the same kinds (the parked slots share their instanced mesh): the fleet model comes from them
const agents = [{ im, model: 'sedan_c', kind: 'sedan', isBus: false }, { im: im2, model: 'no_such_spec', kind: 'crane', isBus: false }];
const traffic = { agents, parked };
const fleet = { currentSpec: { kind: 'car', length: 4.6, width: 1.85, height: 1.5 }, currentId: 'avante', root: new THREE.Group(),
  specs: { sedan_c: { kind: 'car', length: 4.7, width: 1.85, height: 1.45 } } };
fleet.selectVehicle = id => { fleet.currentId = id; fleet.currentSpec = { ...fleet.specs[id] }; };
fleet.root.add(Object.assign(new THREE.Group(), { name: 'player-car-model' }));
scene.add(fleet.root);
globalThis.window = { __game: { traffic, fleet, scene, manifest: { origin: { lat: 37.5, lon: 127, kx: 88000, kz: 111000 } } } };

const src = fs.readFileSync('public/carjack/carjack.js', 'utf8');
assert.ok(!/^import (?!.* from '\.(?:\.\/npc\/speech-bubble|\/[\w-]+)\.js';)/m.test(src), 'carjack.js must not import bundled modules'); // files beside it and the speech bubble (outside the bundle too) are fine
const { createCarjack } = await import('../public/carjack/carjack.js');
const toasts = [];
const st = { mode: 'walk', pos: new THREE.Vector3(3, 0, -1.9), vy: 0, yaw: 0, onGround: true, camYaw: 0, camPitch: 0.3, car: { pos: new THREE.Vector3(80, 0, 80), yaw: 0, speed: 0 } };
const person = new THREE.Group();
const cj = createCarjack({ THREE, st, keys: new Set(), camera: new THREE.PerspectiveCamera(), velVec: new THREE.Vector3(), toast: t => toasts.push(t),
  getPerson: () => person, setMode: m => { st.mode = m; }, surfaceAt: () => 0, coll: { push: () => null } });

// 크레인(사양 없음) 옆이나 주차장 차 옆에서는 고르지 않는다
st.pos.set(-3, 0, -6.2); assert.ok(cj.nearest() === null, 'crane without a fleet spec must not be offered');
st.pos.set(-12, 0, 11.6); assert.ok(cj.nearest() === null, 'a lot actor (no instance slot) must not be offered');
// 세워 둔 승용차 옆
st.pos.set(3, 0, -1.9);
car.bayKey = '12,0';
car.skid = {};
assert.equal(cj.nearest(), null, 'cannot take a sliding car');
car.skid = null;
car.condition = 0;
assert.equal(cj.nearest(), null, 'cannot take a wreck');
car.condition = 65;
car.motion[4] += 1; // Displaced from the original parking bay by an impact.
const ag = cj.nearest();
assert.ok(ag?.parked === car, 'parked sedan offered');
assert.ok(cj.f(), 'F starts the theft');
assert.equal(st.mode, 'walk');
let tick = 0;
while (st.mode === 'walk' && tick++ < 400) cj.update(1 / 20);
assert.equal(st.mode, 'drive', 'player ends up driving the parked car');
assert.ok(!parked.includes(car) && parked.length === 2, 'the stolen car leaves the parked list');
assert.deepEqual([...parked.gone], ['12,0'], 'its spot is kept empty for the session (traffic refreshParked skips parked.gone)');
const mm = new THREE.Matrix4(); im.getMatrixAt(11, mm);
assert.ok(mm.elements[0] ** 2 + mm.elements[2] ** 2 < 1e-6 && mm.elements[13] < -9000, 'the parked instance is hidden');
im.getMatrixAt(10, mm); assert.equal(mm.elements[0], 1, 'other slots untouched');
assert.equal(fleet.currentId, 'sedan_c', 'drives the same model');
assert.ok(Math.abs(st.car.pos.x - 4) < 1e-9 && Math.abs(st.car.pos.z) < 1e-9, 'car stays at its displaced position');
assert.ok(!scene.getObjectByName('carjack-driver'), 'no driver pulled out of a parked car');
assert.ok(fleet.root.children.some(o => o.name === 'carjack-traffic-sedan'), 'keeps the parked car exterior');
assert.ok(tick * 0.05 > 1.6, 'breaking in takes longer than pulling a driver out');
assert.ok([st.pos.x, st.pos.z, st.car.pos.x, st.car.pos.z].every(Number.isFinite));
console.log(`[PASS] carjack-parked: no-spec and lot actors skipped, parked sedan stolen in ${(tick * 0.05).toFixed(2)} s, spot left empty, exterior kept`);
