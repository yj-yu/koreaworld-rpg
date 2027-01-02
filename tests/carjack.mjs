// 번들 밖 carjack 모듈 계약: 사양에 크기가 빠진 차, 교통 차, 길거리 물체와 부딪혀도 플레이어 위치가 유한해야 한다(NaN이면 화면이 검게 됨).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from '../src/three-ns.js';
import { Raycaster } from 'three';

const listeners = {};
const el = () => ({ style: {}, classList: { contains: () => false }, append() {}, appendChild() {}, blur() {}, set textContent(v) {}, get textContent() { return ''; } });
globalThis.document = { createElement: el, body: el(), activeElement: null, baseURI: 'http://x/', head: el() };
globalThis.addEventListener = (k, f) => { (listeners[k] ||= []).push(f); };
globalThis.localStorage = { getItem: () => null, setItem() {} };
globalThis.fetch = () => Promise.reject(new Error('offline'));
const scene = new THREE.Scene();
const agent = { active: true, edge: {}, model: 'avante', len: 4.7, wid: 1.85, isBus: false, motion: new Float64Array(14) };
agent.motion.set([0, 0, 0, 0, 3, 0, 0, 1, 0, Math.PI / 2], 0);
const pole = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1, 0.1, 9).translate(0, 4.5, 0), new THREE.MeshBasicMaterial(), 1);
pole.name = 'streetlights'; pole.setMatrixAt(0, new THREE.Matrix4().makeTranslation(-2, 0, 0)); scene.add(pole);
// 로딩 전 대체 객체처럼 currentSpec에 길이,폭이 없다
const fleet = { currentSpec: { kind: 'car' }, currentId: 'avante', specs: {}, root: new THREE.Group() };
globalThis.window = { __game: { traffic: { agents: [agent] }, fleet, scene, manifest: { origin: { lat: 37.5, lon: 127, kx: 88000, kz: 111000 } } } };
const st = { mode: 'walk', pos: new THREE.Vector3(0.5, 0, 0), vy: 0, yaw: 0, onGround: true, camYaw: 0, camPitch: 0.3, car: { pos: new THREE.Vector3(0.3, 0, 0.2), yaw: 0, speed: 0 } };
const person = new THREE.Group();
const src = fs.readFileSync('public/carjack/carjack.js', 'utf8');
assert.ok(!/^import (?!.* from '\.(?:\.\/npc\/speech-bubble|\/[\w-]+)\.js';)/m.test(src), 'carjack.js must not import bundled modules'); // files beside it and the speech bubble (outside the bundle too) are fine
const { createCarjack } = await import('../public/carjack/carjack.js');
const camera = new THREE.PerspectiveCamera(65, 16 / 9, .3, 24000);
// 운전석 계기판의 캔버스. 쓴 글자만 적어 둔다
const written = [], pen = new Proxy({ fillText: t => written.push(t) }, { get: (o, k) => o[k] || (() => {}), set: () => true });
document.createElement = tag => tag === 'canvas' ? { ...el(), getContext: () => pen } : el();
const cj = createCarjack({ THREE, st, keys: new Set(), camera, velVec: new THREE.Vector3(), toast() {}, getPerson: () => person, setMode: m => { st.mode = m; }, surfaceAt: () => 0, coll: { push: () => null } });
for (let i = 0; i < 120; i++) { cj.update(1 / 60); st.pos.x += 0.05; st.onWalk(person, true); }
assert.ok([st.pos.x, st.pos.y, st.pos.z, st.car.pos.x, st.car.pos.z].every(Number.isFinite), 'player/car position must stay finite');
// 정면으로 걸어 들어가도 교통 차 안으로 들어가지 않는다 (차 폭 절반 + 반지름)
st.pos.set(3, 0, -3);
for (let i = 0; i < 60; i++) { st.pos.z += 0.1; st.onWalk(person, true); }
assert.ok(Math.abs(st.pos.z) >= 0.92 + 0.35 || Math.abs(st.pos.x - 3) >= 2.3, `walked into a car: ${st.pos.toArray()}`);
// NaN이 들어와도 마지막 정상 위치로 되돌린다
st.pos.x = NaN; st.onWalk(person, false);
assert.ok(Number.isFinite(st.pos.x), 'NaN guard must restore position');
assert.ok(cj.obstacles.length >= 1, 'streetlight obstacle indexed');
// A new group of instanced props arrives after the first scan. Only shape-based classifications need vertex data.
{
  const fixtures = new THREE.Group(), observed = [];
  const add = (parentName, name, size, tag, shape, lambert = false) => {
    const group = new THREE.Group(); group.name = parentName; fixtures.add(group);
    const g = new THREE.BoxGeometry(...size);
    const obj = new THREE.InstancedMesh(g, lambert ? new THREE.MeshLambertMaterial() : new THREE.MeshBasicMaterial(), 1);
    obj.name = name;
    if (!shape) g.computeBoundingBox = () => assert.fail('unnecessary vertex read for ' + name);
    obj.setMatrixAt(0, new THREE.Matrix4().makeTranslation(35, 0, 35));
    group.add(obj); observed.push([obj, tag]);
  };
  add('chunk-streamer', '', [.3, 1, .3], 3, true);
  const trunk = observed.at(-1)[0], shared = trunk.geometry;
  shared.computeBoundingBox();
  shared.computeBoundingBox = () => assert.fail('static bounds read back a shared trunk');
  const clone = trunk.clone(); trunk.parent.add(clone); observed.push([clone, 3]);
  add('chunk-streamer', 'wall', [.3, 1, .3], 0, false);
  add('seoul-metro-network', 'entry', [4, 3, 6], 4, true);
  add('seoul-metro-network', 'wayfinding', [.4, 9, .4], 5, true);
  add('', '', [.4, 17, .4], 1, true, true);
  const pole = observed.at(-1)[0].geometry;
  pole.computeBoundingBox();
  pole.boundingBox.max.y = 0;
  pole.attributes.position.needsUpdate = true; // a changed shape must refresh its old box
  add('', '', [.4, 17, .4], 0, false);
  add('', 'bus-stops', [4, 4, 2], 2, false);
  add('', 'traffic-light-poles', [.4, 9, .4], 1, false);
  scene.add(fixtures); st.pos.set(16, 0, 5); cj.update(.5);
  for (const [o, tag] of observed) assert.equal(o.userData.cjK, tag, o.parent.name + '/' + o.name);
  scene.remove(fixtures);
}
// 주차된 차는 행인이 돌아가는 물체다 (거리 사실감 19차): 차 몸 안으로 걸어 들어가지 않고, 플레이어 밀어내기(pushProps 기본)는 그대로다
{
  const m = new Float64Array(14); m[4] = 20; m[6] = 20; m[7] = 0; m[8] = 1; m[9] = 0;
  window.__game.traffic.parked = [{ parked: true, motion: m, len: 4.7, wid: 1.85 }];
  st.pos.set(18, 0, 14); cj.update(0.5);
  const pk = cj.obstacles.filter(o => o.pk);
  assert.equal(pk.length, 1, 'parked car indexed as a walker obstacle');
  const inside = a => Math.abs(a.x - 20) < 0.85 && Math.abs(a.z - 20) < 2.25;
  for (const x0 of [19.6, 20, 20.5]) {
    const a = { x: x0, y: 0, z: 15 }; let worst = false;
    for (let i = 0; i < 400; i++) { a.z += 1.3 / 30; cj.avoid(a, 1 / 30); worst ||= inside(a); }
    assert.ok(!worst, `walker from x ${x0} walked through the parked car`);
    assert.ok(a.z > 22.4, `walker from x ${x0} got past the parked car (z ${a.z.toFixed(1)})`);
  }
  const p = { x: 20.6, z: 20 };
  assert.equal(cj.pushProps(p, 0.36, 0), null, 'player push ignores parked car capsules');
  assert.ok(cj.pushProps(p, 0.3, 0, 1), 'walker push includes parked car capsules');
}
console.log(`[PASS] carjack: finite positions with spec-less car, car blocks walking, NaN guard, ${cj.obstacles.length} prop obstacles`);


// Load actual seat coordinates. Each change of exterior also simulates the
// asynchronous replacement of a placeholder during first-person driving.
const pack = fs.readFileSync('public/models/fleet-pack.fmb');
const models = JSON.parse(pack.toString('utf8', 8, 8 + pack.readUInt32LE(4))).models;
const { fleetSpecs } = JSON.parse(fs.readFileSync('public/data/world-static.json'));
const dt = 1 / 60, v = new THREE.Vector3(), root = fleet.root;
st.mode = 'drive'; st.camYaw = 1.8; st.camPitch = 1.1;
root.position.set(123, 12, 345);
const step = () => { cj.update(dt); root.updateMatrixWorld(true); camera.updateMatrixWorld(true); };
const localDirection = () => camera.getWorldDirection(v).applyQuaternion(root.quaternion.clone().invert());
const { CABINS } = await import('../public/carjack/driver-cabins.js'); // 실내는 처음 차를 몰 때 받는다
step(); await new Promise(r => setTimeout(r, 20));
cj.setFp(true); step();
assert.ok(camera.position.toArray().every(Number.isFinite), 'no spec or model yet');
{ // seen from outside while the car's model is still on its way: its stand-in has no seat table
  cj.setFp(false); await import('../public/carjack/occupants.js'); await new Promise(r => setTimeout(r, 20));
  const box = new THREE.Group(); box.name = 'player-car-model'; box.userData.ph = 'truck_1t'; root.add(box);
  const body = new THREE.Group(); body.userData.sits = true; person.add(body);
  fleet.currentSpec = { kind: 'car', length: 5.1, width: 1.74, height: 2 }; fleet.currentId = 'truck_1t'; camera.position.copy(st.car.pos);
  assert.doesNotThrow(step); root.remove(box); person.remove(body); fleet.currentSpec = { kind: 'car' }; fleet.currentId = 'avante'; cj.setFp(true); step(); }
let old = null, count = 0; const looks = new Set();
for (const [id, , length, width, height, , , kind] of fleetSpecs) {
  if (kind !== 'car' && kind !== 'bus') continue;
  const model = new THREE.Group();
  model.userData = models[id].u;
  if (old) root.remove(old);
  root.add(model);
  fleet.currentSpec = { kind, length, width, height }; fleet.currentId = id;
  st.car.yaw += .8;
  root.rotation.set(.13, st.car.yaw, -.05, 'YXZ');
  step();
  if (old) assert.ok(old.visible, 'released the previous exterior');
  old = model;
  const cabin = root.getObjectByName('driver-cabin');
  assert.ok(cabin.visible && !model.visible);
  assert.equal(root.children.filter(c => c.name === 'driver-cabin').length, 1);
  const seat = model.userData.seats[0], eye = root.worldToLocal(camera.position.clone());
  assert.ok(eye.x < 0 && Math.abs(eye.x + Math.abs(seat[0])) < 1e-6 && eye.z + seat[2] >= 0 && eye.z + seat[2] < .2, id + ' eyes just behind the hips');
  assert.ok(CABINS[id], id + ' has its own cabin');
  const dash = cabin.getObjectByName('dashboard').geometry.attributes, tris = cabin.userData.triangles;
  assert.ok(tris > 1500 && tris < 8000 && cabin.children.length <= 4, id + ' cabin cost ' + tris);
  assert.ok(dash.position.array.every(Number.isFinite)); looks.add([...dash.color.array.slice(0, 3), dash.position.count].join());
  assert.ok(eye.y > seat[1] && eye.y < height);
  assert.ok(localDirection().z < -.995, 'looks down the road on a sloping turn');
  const ray = new Raycaster();
  for (const x of [-.28, 0, .28]) {
    ray.setFromCamera({ x, y: 0 }, camera);
    { const q = ray.intersectObject(cabin, true)[0]; assert.ok(!q, id + ' clear view ' + x + q?.object.name + JSON.stringify(q?.point && cabin.worldToLocal(q.point))); }
  }
  const panel = cabin.getObjectByName('instrument-panel');
  // 중앙점만 검사하면 림이 숫자 상단이나 기어 표시를 가려도 통과한다.
  const { width: w, height: h } = panel.geometry.parameters;
  for (const steer of [0, -.5, .5, 1]) {
    st.car.steer = steer; step();
    for (const u of [.1, .3, .5, .7, .9]) for (const t of [.12, .25, .5, .75, .88]) {
      const ndc = panel.localToWorld(v.set((u - .5) * w, (.5 - t) * h, 0)).project(camera);
      const label = [id, steer, u, t].join('/');
      assert.ok(Math.abs(ndc.x) < 1 && Math.abs(ndc.y) < 1, label + ' in view');
      ray.setFromCamera(ndc, camera);
      assert.equal(ray.intersectObject(cabin, true)[0]?.object.name, panel.name, label + ' readable panel');
    }
  }
  st.car.steer = 0;
  count++;
}
assert.equal(looks.size, count, 'no two vehicles share a cabin');
st.lastMouse = performance.now(); st.camYaw += .6; step();
assert.ok(localDirection().x < -.5, 'manual shoulder check');
st.lastMouse = -2000;
for (let i = 0; i < 80; i++) { st.car.yaw += .015; root.rotation.y = st.car.yaw; step(); }
assert.ok(Math.abs(localDirection().x) < .005, 'returns to road as vehicle turns');
fleet.currentSpec = { kind: 'moto' }; step();
assert.ok(old.visible && !root.getObjectByName('driver-cabin').visible);
fleet.currentSpec = { kind: 'car' }; step();
{ // 계기판: 속도가 바뀌면 숫자를 다시 그리고, 그 그림을 화면의 텍스처로 다시 올린다. 같은 속도에서는 올리지 않는다
  const map = root.getObjectByName('instrument-panel').material.map, seen = [];
  for (const kmh of [12, 12, 50, -8, 0]) { st.car.speed = kmh / 3.6; written.length = 0; const v0 = map.version; step(); seen.push([written[0], map.version - v0]); }
  assert.deepEqual(seen, [[12, 1], [undefined, 0], [50, 1], [8, 1], [0, 1]], 'the panel follows the speed of the car');
}
cj.setFp(false);
assert.ok(old.visible && !root.getObjectByName('driver-cabin').visible);
// 항공기는 날개폭이 아니라 모형 안의 왼쪽 조종석에서 기체와 함께 기운다
{
  const { PILOT } = await import('../public/app-ext/fleet-aircraft.js');
  root.remove(old);
  for (const [id, , length, width, height, , , kind] of fleetSpecs.filter(r => r[0] === 'plane_4s' || r[0] === 'heli')) {
    const craft = new THREE.Group(), pilot = PILOT[{ plane_4s: 'plane' }[id] || id]; let inside = false;
    craft.userData = { fleetId: id, pilot, inside: on => { inside = on; } }; root.add(craft);
    fleet.currentSpec = { kind, length, width, height }; fleet.currentId = id;
    camera.near = .3; root.rotation.set(.2, st.car.yaw, -.4, 'YXZ'); cj.setFp(true); step();
    const eye = root.worldToLocal(camera.position.clone());
    assert.ok(inside && craft.visible && eye.distanceTo(new THREE.Vector3(-pilot[0], pilot[1], -pilot[2])) < 1e-6, id + ' pilot seat');
    assert.ok(localDirection().z < -.995 && camera.near === pilot[3], id + ' looks ahead with the airframe');
    cj.setFp(false); assert.ok(!inside, id + ' exterior restored');
    cj.setFp(true); step(); st.mode = 'walk'; step(); assert.ok(!inside, id + ' stepped out'); st.mode = 'drive';
    cj.setFp(false);
    // C 는 차와 같이 시점을 바꾼다(하강은 Shift)
    fleet.isAircraft = true; for (const v of [true, false]) { for (const f of listeners.keydown) f({ code: 'KeyC', preventDefault() {} }); assert.equal(cj.fp, v, id + ' C switches the view'); }
    fleet.isAircraft = false; root.remove(craft);
  }
  camera.near = .3; root.add(old); fleet.currentSpec = { kind: 'car' };
}
cj.setFp(true); step(); st.mode = 'walk'; step();
assert.ok(old.visible && !root.getObjectByName('driver-cabin').visible);
console.log('[PASS] driver view, steering and view transitions for', count, 'road vehicles');

// A single citizen double should last through the seat, fall, recovery and chase.
// Shared meshes can still be in use by the player and must never be traversed for disposal.
cj.setFp(false);
{ // zooming in to the end is first person, one notch back leaves it; in flight V does the same
  const mode = st.mode; st.mode = 'walk'; st.camDist = 7; let n = 0; while (!cj.fp && n++ < 40) if (!cj.zoom(.9)) st.camDist *= .9;
  assert.ok(cj.fp && n > 5 && n < 25, 'notches ' + n); assert.ok(cj.zoom(.9) && cj.fp, 'further in stays inside');
  assert.ok(cj.zoom(1.12)); assert.ok(!cj.fp && st.camDist > 2.5 && st.camDist < 3.2, 'back at the nearest place'); assert.equal(cj.zoom(1.12), false, 'further out is the ordinary zoom');
  cj.setFp(true, true); assert.ok(cj.zoom(1.5) && cj.fp, 'a view lent by a game stays'); cj.setFp(false);
  st.mode = 'fly'; cj.setFp(true); assert.ok(cj.fp); cj.setFp(false); st.mode = mode;
}
globalThis.dispatchEvent = () => {};
const game = window.__game, pending = [], clips = [], blows = [];
let released = 0;
game.avatar = { makeDouble: profile => new Promise(resolve => {
  const obj = new THREE.Group();
  const head = new THREE.Group(); head.name = 'Head'; head.position.y = 1.5; obj.add(head);
  const shared = new THREE.BoxGeometry();
  shared.addEventListener('dispose', () => assert.fail('disposed a shared avatar buffer'));
  obj.add(new THREE.Mesh(shared, new THREE.MeshBasicMaterial()));
  let act = null;
  pending.push({ profile, obj, ready: () => resolve({ obj, acts: { start: (name, o) => { if (name === 'knock' || name === 'punch') return blows.push(name); return act = { g: { name }, ...o }; } }, step(dt, speed, key, pose) {
    clips.push({ speed, key, ...pose, sits: act?.g.name === 'car_seat' && !act.ending ? act.arg.k : 0, lies: act?.g.name === 'knocked_down' && !act.ending ? act.arg.k : 0 });
  }, dispose() { released++; } }) });
}) };
fleet.selectVehicle = id => { fleet.currentId = id; };
const driver = () => scene.getObjectByName('carjack-driver');
const advance = count => { for (let i = 0; i < count; i++) cj.update(.05); };
const start = async () => {
  st.mode = 'walk'; st.seat = null; st.pos.set(3, 0, -1.55); st.car.pos.set(60, 0, 60);
  agent.active = true; agent.police = true; agent.respawn = 0;
  assert.ok(cj.f());
  await new Promise(r => setImmediate(r));
  assert.ok(pending.length);
  return pending.shift();
};
await Promise.all([import('../public/avatar/look.js'), import('../public/npc/citizen-double.js')]);
// 두 팔에 짐을 들고 있으면 F로 옆 차에 타지 않는다
st.mode = 'walk'; st.seat = null; st.pos.set(3, 0, -1.55); agent.active = true; agent.police = true; agent.respawn = 0;
game.loose = { load: {} }; advance(4);
assert.ok(cj.f() && !cj.nearCar && !pending.length && st.mode === 'walk' && !st.seat, 'full arms open no car door');
game.loose = null; game.interact = { current: { kind: 'meet' } }; advance(4);
assert.equal(cj.nearCar, null, 'the person met on the street comes before the car');
// F must perform the activity actually shown on the phone/HUD rather
// than taking a car parked alongside its start or a follow-up waypoint.
st.activityTrip = { id: 'icefish' };
game.interact.current = { kind: 'visit' };
advance(4);
assert.ok(cj.nearCar, 'a pending trip alone does not hide the car');
st.activityTrip.preparing = () => true;
assert.ok(!cj.nearCar, 'arriving before the first prompt must not open a car door');
st.activityTrip.preparing = () => false;
assert.ok(cj.nearCar, 'stepping away returns control to the street');
game.interact.current.activity = true;
assert.ok(!cj.nearCar, 'the selected activity wins even between car scans');
game.interact.open = true;
assert.ok(cj.nearCar, 'the city panel is no longer offering the action');
game.interact.open = false;
advance(4);
assert.ok(!cj.nearCar && !cj.busy && !pending.length);
game.interact = null; st.activityTrip = null; advance(4);
assert.ok(cj.nearCar, 'the car is offered again');
const late = await start();
advance(5);
assert.ok(driver());
st.mode = 'fly'; advance(1);
late.ready(); await Promise.resolve(); await Promise.resolve();
assert.ok(!driver() && !late.obj.parent && released === 1, 'interrupted entry leaked a model');
const active = await start();
active.ready(); await Promise.resolve(); await Promise.resolve();
assert.equal(active.profile.colors.top, '#283e60');
assert.ok(active.profile.head && active.profile.face);
advance(5);
assert.equal(driver().children[0], active.obj);
assert.ok(clips.some(p => p.sits === 1));
for (let i = 0; i < 31; i++) {
  advance(1);
  if (driver().rotation.x < -1) {
    const head = active.obj.getObjectByName('Head').getWorldPosition(v);
    assert.ok(Math.abs(head.z - st.car.pos.z) > agent.wid / 2, 'fallen head inside vehicle');
    assert.ok(head.y >= 0);
  }
}
assert.ok(clips.some(p => p.sits > 0 && p.sits < 1));
advance(72);
assert.equal(st.mode, 'drive');
assert.ok(blows.length > 1 && blows.every(b => b === 'knock'), 'stops at the window and knocks on it');
assert.ok(clips.some(p => p.lies === 1) && !clips.at(-1).lies, 'falls with the whole body and gets up again');
st.car.pos.x += 14;
advance(15);
assert.ok(clips.some(p => p.speed > 2.6 && p.sits === 0), 'runs after a moving car');
assert.equal(driver().children[0], active.obj);
advance(360);
assert.ok(!driver() && released === 2, 'driver released exactly once');
console.log('[PASS] shared driver rig, cancellation, fall, pursuit and release');

// The settlement belongs to one completed incident, not to a HUD frame.
// Use a separate wallet and instance so the driving fixture cannot award cash.
{
  const { wanted } = await import('../src/traffic/street-life.js');
  const payments = [], messages = [];
  window.__game = { scene: new THREE.Scene(), fleet, manifest: game.manifest,
    traffic: { agents: [], wanted }, quests: { addWon(n) { payments.push(n); return true; } } };
  try {
    const transitions = [];
    const isolated = { ...st, mode: 'walk', pos: new THREE.Vector3(), car: { ...st.car, speed: 0 } };
    const client = createCarjack({ THREE, st: isolated, keys: new Set(), camera, velVec: new THREE.Vector3(),
      setMode: mode => { transitions.push(mode); isolated.mode = mode; },
      toast: msg => messages.push(msg), getPerson: () => person, surfaceAt: () => 0, coll: { push: () => null } });
    const render = () => client.update(dt);
    const expire = () => {
      for (let i = 0; wanted.level && i < 10; i++) wanted.tick(60, false);
      assert.equal(wanted.level, 0);
    };
    for (const reason of ['체포되었습니다', undefined]) {
      wanted.add(1); render();
      wanted.clear(reason); render(); render();
      assert.deepEqual(payments, [], 'arrest or citizen reset must not pay an escape bonus');
      assert.equal(client.stats.escapes || 0, 0);
      assert.deepEqual(messages, [], 'unexpected success message');
    }

    // The officer shares the citizen rig and is disposed on interruption.
    window.__game.avatar = game.avatar;
    const unit = { active: true, slot: 2, motion: [0, 0, 0, 0, -6, 0, -2, 1, 0] };
    const officer = () => window.__game.scene.getObjectByName('patrol-officer');
    const releaseBefore = released;
    for (const cancel of [true, false]) {
      wanted.add(1);
      wanted.tick(dt, true, unit); render();
      await new Promise(r => setImmediate(r));
      const load = pending.shift();
      assert.equal(load.profile.colors.top, '#283e60');
      if (cancel) { wanted.clear(); render(); }
      load.ready();
      await new Promise(r => setImmediate(r));
      render();
      if (!cancel) {
        assert.ok(officer()?.children.includes(load.obj));
        const x = officer().position.x;
        for (let j = 0; j < 8; j++) render();
        assert.ok(officer().position.x > x);
        wanted.clear(); render();
      }
      assert.ok(!officer());
    }
    assert.equal(released, releaseBefore + 2);

    // Run a real settlement through the driving client. The UI must release
    // control after the transition, with no second settlement or bonus.
    const incident = {};
    isolated.mode = 'drive';
    wanted.add(1);
    let settled = 0, held = false;
    for (let i = 0; i < 360; i++) {
      if (wanted.tick(dt, true, incident)) settled++;
      held ||= wanted.held;
      render();
    }
    assert.equal(settled, 1);
    assert.ok(held && !wanted.held);
    assert.deepEqual(transitions, ['walk']);
    assert.equal(isolated.seat, null);
    assert.ok(!client.busy);
    assert.deepEqual(payments, []);
    assert.equal(client.stats.escapes || 0, 0);

    // A wallet switch may also interrupt an unclaimed settlement.
    wanted.add(1); expire(); wanted.clear(); render();
    assert.deepEqual(payments, [], 'an unclaimed reward belongs to the original wallet');

    // A reset and a new incident can both happen between two UI updates.
    wanted.add(4); render(); wanted.clear();
    wanted.add(1); render(); expire(); render(); render();
    assert.deepEqual(payments, [8000], 'a previous maximum must not transfer to a new wallet');

    // UI polling may skip all intermediate levels. Only the simulation
    // knows the peak and whether it ended normally.
    wanted.add(2); wanted.add(1); expire(); render(); render();
    assert.deepEqual(payments, [8000, 24000]);
    assert.equal(client.stats.escapes, 2);
    assert.equal(messages.length, 2);
    assert.ok(!wanted.takeEscape(), 'the next consumer must not receive the same reward');

    // An arrest costs the level's fine (traffic-meta wanted.fine, as much as the wallet holds) and tows the car being driven.
    const lib = globalThis.__koopLib;
    globalThis.__koopLib = { ...lib, lifeText: (k, o) => [k, ...Object.values(o || {})].join(' ') };
    window.__game.quests = { won: 50000, stats() { return { won: this.won }; }, addWon(n) { this.won += n; payments.push(n); return true; } };
    window.__game.traffic.wantedSpec = { fine: [0, 30000, 100000, 300000, 700000, 1500000], tow: 40000 };
    payments.length = 0; messages.length = 0;
    let order;
    window.__game.traffic.dispatch = { impound(car, taken) { assert.equal(car, isolated.car); assert.ok(!order); order = taken; return true; } };
    isolated.mode = 'drive'; const y0 = isolated.car.pos.y;
    wanted.add(3);
    for (let i = 0; i < 360; i++) { wanted.tick(dt, true, incident); render(); }
    assert.deepEqual(payments, [-50000], 'fine capped by the wallet, nothing left for the tow');
    assert.ok(messages.includes('bustedShort 300,000 50,000'), messages.join('|'));
    assert.equal(isolated.car.pos.y, y0, 'awaits a tow truck on the road');
    assert.equal(typeof order, 'function'); order();
    assert.deepEqual(payments, [-50000], 'the tow cannot overdraft the wallet');
    isolated.car.pos.y = y0; globalThis.__koopLib = lib;
  } finally {
    window.__game = game;
  }
  console.log('[PASS] incident settlement, reset isolation and single-use rewards');
}
