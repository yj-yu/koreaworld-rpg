// 차에 치이는 사람: 걸어가는 플레이어(교통 차에 치여 날아가 쓰러졌다 일어남, 못 본 운전자는 서지 않음),
// 끌려 나온 운전자(플레이어 차에 치임), 뛰어 쫓는 경찰관(거리 시민과 같은 아바타).
import assert from 'node:assert/strict';
import * as THREE from '../src/three-ns.js';

const el = () => ({ style: { setProperty() {} }, firstChild: {}, lastChild: {}, classList: { contains: () => false, toggle() {} }, append() {}, appendChild() {}, blur() {}, setAttribute() {}, querySelector: () => el(), set textContent(v) {}, get textContent() { return ''; } });
globalThis.document = { createElement: el, body: el(), activeElement: null, baseURI: 'http://x/', head: el() };
globalThis.addEventListener = () => {};
globalThis.dispatchEvent = () => {};
globalThis.localStorage = { getItem: () => null, setItem() {} };
globalThis.fetch = () => Promise.reject(new Error('offline'));
const tick = () => new Promise(r => setImmediate(r));

// 아바타 관리자 흉내: 거리 시민 한 벌(머리 뼈 하나)
const made = [];
const avatar = { makeDouble: async profile => {
  const obj = new THREE.Group(), head = new THREE.Group(); head.name = 'Head'; head.position.y = 1.5; obj.add(head);
  const d = { obj, profile, poses: [], step(dt, speed, key, pose) { d.poses.push({ speed, ...pose }); }, dispose() { d.gone = true; } };
  made.push(d); return d;
} };

const scene = new THREE.Scene();
const agent = { active: true, edge: {}, model: 'avante', len: 4.7, wid: 1.85, isBus: false, slot: 1, motion: new Float64Array(14) };
const bus = { active: true, edge: {}, model: 'bus', len: 11, wid: 2.5, isBus: true, slot: 2, motion: new Float64Array(14) };
bus.motion.set([0, 0, 0, 0, 40, 0, 40, 0, 1, 0], 0);
const added = [];
const wanted = { level: 0, add(n, why) { added.push([n, why]); }, tick() {}, clear() {} };
const fleet = { currentSpec: null, currentId: 'avante', specs: { avante: { mass: 1.3 } }, root: new THREE.Group(), selectVehicle(id) { fleet.currentId = id; } };
globalThis.window = globalThis;
globalThis.__game = { traffic: { agents: [agent, bus], wanted }, fleet, scene, avatar, manifest: { origin: { lat: 37.5, lon: 127, kx: 88000, kz: 111000 } } };
const st = { mode: 'walk', pos: new THREE.Vector3(), vy: 0, yaw: 0, onGround: true, camYaw: 0, camPitch: 0.3, car: { pos: new THREE.Vector3(60, 0, 60), yaw: 0, speed: 0 } };
const person = new THREE.Group();
person.userData = { la: new THREE.Group(), ra: new THREE.Group(), ll: new THREE.Group(), rl: new THREE.Group() };
// 운전자가 서는지는 주사위로 정한다. dice에 값을 두면 그 값이 나온다
let dice = null;
const chance = Math.random;
Math.random = () => dice ?? chance();
const { createCarjack } = await import('../public/carjack/carjack.js');
const camera = new THREE.PerspectiveCamera(65, 16 / 9, .3, 24000);
const velVec = new THREE.Vector3();
const cj = createCarjack({ THREE, st, keys: new Set(), camera, velVec, toast() {}, getPerson: () => person, setMode: m => { st.mode = m; }, surfaceAt: () => 0, coll: { push: () => null } });
await tick(); await tick();
const dt = 1 / 60;
// walking.js updateWalk: 앉은 자리(st.seat)가 있으면 걷기를 건너뛴다
const walk = () => { if (!st.seat?.(dt)) st.onWalk(person, false); };

// 교통처럼 ag.ease(m/s)까지 속도 차의 12배로 줄인다. m[2] 동안은 서 있다
const roll = () => { const m = agent.motion; if (m[2] > 0) { m[2] = Math.max(0, m[2] - dt); return; } if (agent.ease < m[1]) m[1] += (agent.ease - m[1]) * 12 * dt; m[6] += m[1] * dt; };

// 1. 차도에 그냥 서 있으면 열에 하나만 선다(버스도). 60 m 안에 처음 들어올 때 한 번 정하고 멀어지면 잊는다
agent.motion.set([0, 12, 0, 0, 0, 0, -50, 0, 1, 0], 0);
const share = (tries = 2000) => {
  let n = 0;
  for (let i = 0; i < tries; i++) {
    agent.motion[6] = -90; walk();
    assert.ok(!agent.reck, 'forgotten once far away');
    agent.motion[6] = -50; walk(); const r = agent.reck; walk();
    assert.equal(agent.reck, r, 'decided once per approach');
    n += r ? 1 : 0;
  }
  return n / tries;
};
const settle = () => { for (let i = 0; i < 20; i++) walk(); };
{
  const off = share(); console.log(`drive on: ${(off * 100).toFixed(1)} % off a crossing`);
  assert.ok(off > .87 && off < .93, 'nine in ten do not stop');
  let buses = 0;
  for (let i = 0; i < 1000; i++) { bus.motion[4] = 90; walk(); bus.motion[4] = 40; walk(); buses += bus.reck ? 1 : 0; }
  assert.ok(buses > 850 && buses < 950, 'buses follow the same rule');
  for (const k of ['sr', 'pursuit', 'em']) { agent[k] = {}; assert.equal(share(50), 0, `${k} always stops`); agent[k] = null; }

  // 횡단보도: 신호가 없거나 보행 신호가 켜져 있으면 주의를 놓친 운전(약 12 %)만 지나간다
  const T = __game.traffic, bar = { x: 0, z: 0, ux: 1, uz: 0, w: 6, depth: 2 };
  let light = null, green = false;
  __game.npc = { walkNets: [{ bars: [bar] }] }; T.pedLight = () => light; T.pedGo = () => !light || green;
  const lawful = why => { settle(); const s = share(); console.log(`drive on: ${(s * 100).toFixed(1)} % ${why}`); assert.ok(s > .08 && s < .17, why); };
  const jay = why => { settle(); const s = share(500); assert.ok(s > .84 && s < .96, why); };
  lawful('on a crossing without lights');
  light = []; st.pos.set(50, 0, 0); settle(); st.pos.set(0, 0, 0); jay('against the light');
  green = true; lawful('on the walk light');
  green = false; for (let i = 0; i < 60 * 5; i++) walk(); dice = .5; agent.motion[6] = -90; walk(); agent.motion[6] = -50; walk(); assert.equal(agent.reck, false, 'time to finish a crossing begun on green');
  for (let i = 0; i < 60 * 9; i++) walk(); assert.equal(agent.reck, true, 'but not to stay there'); dice = null;
  green = true; st.pos.set(0, 0, 6); jay('beside the crossing');
  st.bike = true; lawful('riding a bicycle on the road'); st.bike = false;
  delete __game.npc; st.pos.set(0, 0, 0); settle();
}
console.log('[PASS] nine drivers in ten do not stop for somebody in the road, unless they cross by the rules');

// 2. 시속 43 km 차에 치인 플레이어: 날아가 구르고 쓰러졌다가 일어난다. 보통 운전자는 치고 나서 브레이크를 밟아 선다
st.pos.set(0, 0, 0);
const CA = globalThis.__koopCasualties;
agent.motion.set([0, 7, 0, 0, 0, 0, -4, 0, 1, 0], 0); // 7 m/s: 다치지만 체력이 남아 스스로 일어난다
dice = .5; agent.motion[6] = -90; walk(); agent.motion[6] = -4; walk(); dice = null;
assert.equal(agent.reck, true, 'does not stop for the player');
let stopZ = 0;
let lying = 0, peak = 0, maxD = 0, upAt = 0;
for (let i = 0; i < 60 * 12; i++) {
  const m = agent.motion; roll();
  cj.update(dt); walk(); if (m[2] > 0) stopZ ||= m[6];
  peak = Math.max(peak, st.pos.y); maxD = Math.max(maxD, st.pos.z);
  if (person.rotation.x < -1.3) lying++;
  if (lying && !st.seat && !upAt) upAt = i * dt;
  assert.ok([st.pos.x, st.pos.y, st.pos.z].every(Number.isFinite));
}
console.log(`player hit at 7 m/s: thrown ${maxD.toFixed(1)} m, up to ${peak.toFixed(2)} m high, lay ${(lying * dt).toFixed(1)} s, up at ${upAt.toFixed(1)} s`);
assert.ok(maxD > 2.5 && peak > 0.4, 'thrown by the bumper');
assert.ok(CA.hp('player') > 20 && CA.hp('player') < 60 && !CA.list.length, 'hurt, but on their feet');
assert.ok(lying * dt > 1.5, 'lies on the ground');
assert.ok(upAt > 0 && Math.abs(person.rotation.x) < 1e-6 && !st.seat, 'gets up and walks again');
console.log(`the driver stops ${(stopZ + 2.35).toFixed(1)} m past the spot`);
assert.ok(stopZ + 2.35 > 2 && stopZ + 2.35 < 8 && agent.ease === 999 && !agent.reck, 'the driver brakes to a stop after the hit, not at once');
// 12 m/s: 체력이 바닥나 쓰러진 채 구급대원을 기다린다. 들것에 실리면 몸이 따라가고, 치료가 끝나면 일어난다
st.pos.set(0, 0, 0); CA.setHp('player', 100);
agent.motion.set([0, 12, 0, 0, 0, 0, -4, 0, 1, 0], 0);
const run = sec => { for (let i = 0; i < 60 * sec; i++) { roll(); cj.update(dt); walk(); } };
run(20);
let me = CA.of('player');
assert.ok(me && me.state === 'down' && st.seat && person.rotation.x < -1.3, 'still down after 20 s');
assert.ok(Math.abs(Math.hypot(me.x - st.pos.x, me.z - st.pos.z) - .9) < 1e-6 && cj.f(), 'the list knows the place, and no car is taken from the ground');
assert.ok(CA.claim(me.id, 'amb') && CA.treat(me.id, 'amb') && CA.place(me.id, 'amb', { x: 3, y: .8, z: 5, yaw: 1 })); run(.2);
assert.ok(Math.hypot(me.x - 3, me.z - 5) < 1e-6 && Math.hypot(st.pos.x - 3 - .9 * Math.sin(1), st.pos.z - 5 - .9 * Math.cos(1)) < 1e-6 && st.pos.y === .8 && Math.abs(person.rotation.x + Math.PI / 2) < 1e-6, 'lies on the stretcher');
CA.place(me.id, 'amb', null); run(.2); assert.ok(Math.abs(st.pos.y) < 1e-6);
CA.finish(me.id, 'amb'); run(1.5);
assert.ok(!st.seat && !cj.down && Math.abs(person.rotation.x) < 1e-6 && CA.hp('player') === 80, 'treated and walking again');
// 구급차가 오지 않아도 혼자 일어나지 않는다. 누워 있는 동안 순간이동하거나 날아오르면 그 자리에서 끝난다
CA.hurt('player', 200); run(1); assert.ok(cj.down); run(60); me = cj.down; assert.ok(me && st.seat && CA.hp('player') === 0, 'never up alone'); CA.claim(me.id, 'amb'); CA.finish(me.id, 'amb'); run(1.5); assert.ok(!cj.down && !st.seat);
CA.hurt('player', 200); run(1); me = cj.down; CA.claim(me.id, 'amb'); st.pos.x += 500; run(.2); assert.ok(!cj.down && me.state === 'gone' && CA.hp('player') === 30);
run(2); CA.hurt('player', 200); run(1); st.mode = 'fly'; run(.2); assert.ok(!cj.down && !CA.list.length && !st.seat); st.mode = 'walk';
CA.setHp('player', 100); run(3); assert.ok(!st.seat);
console.log('[PASS] player collapses, is carried and treated, and never gets stuck');
// 못 본 운전자는 치고 그대로 지나간다
st.pos.set(0, 0, 0);
dice = .05; agent.motion.set([0, 12, 0, 0, 0, 0, -90, 0, 1, 0], 0); walk(); agent.motion[6] = -4; walk(); dice = null;
let hitRun = 0;
for (let i = 0; i < 60 * 8; i++) { agent.motion[6] += 12 * dt; cj.update(dt); walk(); if (st.seat) hitRun = 1; if (i === 200) { assert.ok(cj.down); CA.setHp('player', 100); CA.claim(cj.down.id, 1); CA.finish(CA.list[0].id, 1); } }
assert.ok(hitRun && agent.motion[2] === 0 && !st.seat, 'hit and run, player back on foot');
agent.reck = false;
console.log('[PASS] player knocked down by traffic');

// 2b. 치이는 것은 차가 제 속도로 다가와 부딪힐 때만: 서 있는 차, 슬금슬금 구르는 차, 지나가는 차의 옆면은 뛰어가 부딪혀도 막기만 한다
{
  const g0 = globalThis.__game.traffic.agents, parked = [];
  const kinds = [['car', 'avante', 4.7, 1.85], ['bus', 'bus', 11, 2.5, true], ['truck', 'truck_1t', 16.6, 2.5], ['motorbike', 'scooter_125', 1.935, 0.74]];
  // 차는 원점에서 +z를 보고 v로 달리고, 플레이어는 (px, pz)에서 (ux, uz) m/s로 움직인다
  const meet = ([, model, len, wid, isBus], v, px, pz, ux, uz, { mode = 'agent', wait = 0, bike = false, sec = 1.5 } = {}) => {
    const a = { active: true, edge: {}, model, len, wid, isBus: !!isBus, slot: 5, reck: false, motion: new Float64Array(14) };
    a.motion.set([0, v, wait, 0, 0, 0, 0, 0, 1, 0], 0);
    if (mode === 'skid') { a.skid = { vx: 0, vz: v }; a.motion[1] = 0; a.motion[2] = 2; }
    if (mode === 'parked') parked.push(a); else __game.traffic.agents = [a];
    CA.setHp('player', 100); st.pos.set(px, 0, pz); st.vy = 0; st.onGround = true; st.bike = bike; let hit = false, inside = false, fell = false, dropped = false;
    st.dropBike = () => { fell = dropped = true; st.bike = false; };
    for (let t = 0; t < sec && !hit && !fell; t += dt) {
      if (!wait) a.motion[6] += v * dt;
      velVec.set(ux, 0, uz); st.pos.x += ux * dt; st.pos.z += uz * dt;
      cj.update(dt); walk(); a.reck = false;
      hit = !!st.seat;
      if (!hit && !fell && Math.abs(st.pos.x) < wid / 2 + 0.3 && Math.abs(st.pos.z - a.motion[6]) < len / 2 + 0.3) inside = true;
    }
    parked.length = 0; __game.traffic.agents = []; velVec.set(0, 0, 0); st.bike = false;
    for (let i = 0; i < 60 * 12 && (st.seat || fell); i++) { st.onGround = true; if (cj.down) { CA.claim(cj.down.id, 1); CA.finish(cj.down.id, 1); } cj.update(dt); walk(); fell &&= i < 60; }
    assert.ok(!st.seat);
    if (!hit) assert.ok(!inside, 'the body still blocks');
    return hit || dropped;
  };
  __game.traffic.parked = parked;
  for (const k of kinds) {
    const [name, , L, W] = k, f = L / 2 + 1, s = W / 2 + 1;
    for (const mode of ['agent', 'parked']) for (const run of [1.4, 5]) {
      assert.equal(meet(k, 0, 0, f, 0, -run, { mode }), false, `${run} m/s into the front of a stopped ${name}`);
      assert.equal(meet(k, 0, 0, -f, 0, run, { mode }), false, `${run} m/s into the back of a stopped ${name}`);
      assert.equal(meet(k, 0, s, 0, -run, 0, { mode }), false, `${run} m/s into the side of a stopped ${name}`);
    }
    assert.equal(meet(k, 9, 0, f, 0, -5, { wait: 3 }), false, `waiting ${name} that keeps its old speed value`);
    assert.equal(meet(k, 1.5, 0, f, 0, -5), false, `running into a ${name} rolling at 1.5 m/s`);
    assert.equal(meet(k, 12, 0, f + 6, 0, 0), true, `standing in front of a moving ${name}`);
    assert.equal(meet(k, 12, 0, f + 6, 0, 1.4), true, `walking away in front of a moving ${name}`);
    assert.equal(meet(k, 3, 0, f, 0, 5), false, `outrunning a slow ${name}`);
    assert.equal(meet(k, 8, 0, f + 2, 0, 0, { mode: 'skid' }), true, `standing in the way of a sliding ${name}`);
  }
  const car = kinds[0];
  // 지나가는 차의 옆구리로 뛰어듦: 앞 모서리 바로 뒤(예전에는 앞 범퍼로 잡힘)와 가운데
  for (const z of [2.6, 1.5, 0]) assert.equal(meet(car, 12, 0.925 + 0.36 + 0.02, z, -5, 0, { sec: 0.1 }), false, `running into the side of a passing car at ${z} m`);
  // 차 앞을 가로지르다 앞 범퍼 끝에 받힘
  assert.equal(meet(car, 12, 1.2, 2.35 + 0.36 + 0.1, 0, 0, { sec: 0.1 }), true, 'clipped by the corner of the front bumper');
  // 자전거도 같은 규칙
  assert.equal(meet(car, 0, 0, 4, 0, -6.5, { bike: true }), false, 'riding into a stopped car');
  assert.equal(meet(car, 12, 0, 9, 0, 0, { bike: true }), true, 'cyclist hit by a moving car');
  // 거리 시민과 경찰관(npc.js, police-foot.js): 플레이어 차의 속도만으로 정한다. 2.2 m/s 아래면 쓰러지지 않는다
  const { drivingBody, touch } = await import('../public/traffic-ext/street-contact.js');
  const front = v => touch(drivingBody({ pos: { x: 0, y: 0, z: 0 }, yaw: Math.PI, speed: v }, { length: 4.7, width: 1.85, mass: 1.5 }), { x: 0, y: 0, z: 2.6 }, 0.32, dt)?.speed || 0;
  assert.equal(front(0), 0, 'a stopped player car never hits a citizen');
  assert.ok(front(1.5) < 2.2 && front(12) > 2.2, 'citizens fall only to a car that drives into them');
  __game.traffic.agents = g0; delete __game.traffic.parked; st.dropBike = null;
  console.log('[PASS] only a car moving into the player is a hit; stopped, rolling and passing cars just block');
}

// 3. 끌려 나온 운전자가 플레이어 차에 치인다
agent.motion.set([0, 0, 0, 0, 3, 0, 0, 1, 0, Math.PI / 2], 0); agent.respawn = 0; agent.reck = false;
fleet.currentSpec = { kind: 'car', length: 4.6, width: 1.85, height: 1.45, mass: 1.3 };
st.pos.set(3, 0, -1.55);
// 빼앗기 안내가 뜬 차의 운전자(순찰차면 경찰관)는 미리 받아 두고, 끌어낼 때 그 몸을 쓴다
agent.police = true;
const m0 = made.length;
for (let i = 0; i < 30; i++) cj.update(dt);
await tick(); await tick();
assert.equal(made.length, m0 + 1, 'driver warmed while the prompt shows');
assert.equal(made.at(-1).profile.colors.top, '#283e60', 'patrol car driver is an officer');
assert.ok(cj.f(), 'carjack starts');
await tick(); await tick();
assert.equal(made.length, m0 + 1, 'the warmed officer is the one pulled out');
const warmed = made.at(-1);
for (let i = 0; i < 80 && st.mode !== 'drive'; i++) cj.update(.05);
assert.equal(st.mode, 'drive');
for (let i = 0; i < 40; i++) cj.update(.05); // 일어나서 쫓아온다
const drv = scene.getObjectByName('carjack-driver');
assert.ok(drv?.children.includes(warmed.obj), 'the officer pulled out has the warmed citizen avatar');
const D = drv.position, fx = 1, fz = 0, C = st.car;
C.yaw = Math.atan2(fx, fz) - Math.PI; C.pos.set(D.x - fx * 6, 0, D.z - fz * 6); C.speed = 11; C.kickX = C.kickZ = 0;
const before = added.length; let flew = 0;
for (let i = 0; i < 60 && !flew; i++) {
  C.pos.x += fx * C.speed * dt; C.pos.z += fz * C.speed * dt;
  cj.update(dt);
  if (scene.getObjectByName('carjack-driver')?.rotation.x < -0.6) flew = 1;
}
assert.ok(flew, 'pulled-out driver knocked over by the player car');
assert.ok(added.length > before && added.at(-1)[0] >= 1, 'wanted rises for hitting a person');
// 크게 다친 경찰관: 목록에 오르고, 들것을 따라가고, 치료받으면 일어나 걸어간다
{
  let d = CA.list[0]; assert.ok(d && d.who === 'officer' && d.state === 'down');
  const o = scene.getObjectByName('carjack-driver');
  for (let i = 0; i < 60 * 30; i++) cj.update(dt);
  assert.ok(o.parent && o.rotation.x < -1.3 && CA.list[0] === d, 'waits for the paramedics');
  CA.claim(d.id, 'amb'); CA.treat(d.id, 'amb'); CA.place(d.id, 'amb', { x: d.x, y: 1, z: d.z, yaw: 2 }); cj.update(dt);
  assert.ok(o.position.y === 1 && Math.abs(o.rotation.y - 2) < 1e-9);
  CA.place(d.id, 'amb', null); for (let i = 0; i < 30; i++) cj.update(dt); assert.ok(o.position.y < .2);
  CA.finish(d.id, 'amb'); const x0 = o.position.clone(); for (let i = 0; i < 60 * 4; i++) cj.update(dt);
  assert.ok(Math.abs(o.rotation.x) < 1e-6 && o.position.distanceTo(x0) > 1.5 && !CA.list.length, 'gets up and walks off');
}
console.log('[PASS] pulled-out driver can be run over, lies there, is treated and walks away');

// 4. 뛰어 쫓는 경찰관은 거리 시민 아바타를 입는다
const { createPoliceFoot } = await import('../public/traffic-ext/police-foot.js');
const pscene = new THREE.Scene();
const cop = { fr: 1, active: true, pursuit: 1, slot: 7, wid: 1.9, motion: new Float64Array(14) };
cop.motion.set([0, 0, 0, 0, 10, 0, 0, 0, 1, 0], 0);
globalThis.__game.st = { mode: 'walk' };
const pf = createPoliceFoot({ THREE, scene: pscene, heightAt: () => 0, coll: null, cops: [cop], T: () => 1, lifeText: k => k, onToast() {}, WS: {}, unseen: () => true });
const n0 = made.length;
pf.frame(dt, 34, 0, 0, 1, null);
await tick(); await tick();
for (let i = 0; i < 30; i++) pf.frame(dt, 34, 0, 0, 1, null);
const ofc = pscene.children.filter(o => o.name === 'police-officer');
assert.equal(ofc.length, 2);
const doubles = made.slice(n0);
assert.equal(doubles.length, 2);
for (const d of doubles) {
  assert.equal(d.profile.colors.top, '#283e60', 'same uniform as the patrol officer');
  assert.ok(ofc.some(o => o.children.includes(d.obj)), 'avatar attached');
  assert.ok(d.poses.some(p => p.speed > 1), 'runs with the citizen walk cycle');
}
assert.ok(!ofc.some(o => o.children.some(c => c.isMesh)), 'no primitive body when the avatar loads');
// 쓰러진 플레이어는 붙잡지 않고 두 걸음 떨어져 지킨다
{
  const meDown = CA.collapse({ who: 'player', key: 'player', pos: { x: 30, y: 0, z: 0, yaw: 0 } });
  for (let i = 0; i < 60 * 6; i++) { pf.frame(dt, 30, 0, 0, 5, null); assert.ok(!pf.hold && !pf.stunned); }
  assert.ok(pf.officers.every(o => Math.hypot(o.x - 30, o.z) > 1.2), 'guards at a distance');
  CA.claim(meDown.id, 1); CA.finish(meDown.id, 1); CA.setHp('player', 100);
  let held = 0; for (let i = 0; i < 60 * 8; i++) { pf.frame(dt, 30, 0, 0, 1, null); held ||= !!pf.hold; }
  assert.ok(held, 'warned, stands still for 3 s, caught once treated');
}
// 터진 차 곁의 경찰관은 쓰러지고, 병원으로 실려 가면 사라진다
{
  const [a, b] = pf.officers; CA.blast(a.x, 0, a.z); pf.frame(dt, 14, 0, 0, 1, null);
  const e = a.ca; assert.ok(e && CA.list.includes(e) && e.who === 'officer');
  for (let i = 0; i < 60 * 25; i++) pf.frame(dt, 14, 0, 0, 1, null);
  assert.ok(pf.officers.includes(a), 'not cleared away while waiting');
  CA.claim(e.id, 2); CA.finish(e.id, 2, { away: true }); pf.frame(dt, 14, 0, 0, 1, null);
  assert.ok(!pf.officers.includes(a) && pf.officers.includes(b) || pf.officers.length < 2);
}
pf.dispose();
assert.ok(doubles.every(d => d.gone), 'avatars released');
console.log('[PASS] officers on foot wear the citizen avatar');

// 5. 과속: 순찰차 앞에서 제한속도를 넘겨 달려도 과속만으로는 수배가 오르지 않는다
{
  const sig = (2166136261).toString(36) + ':0';
  globalThis.innerWidth = 1280;
  globalThis.fetch = async () => ({ json: async () => ({ n: 0, sig, v: [], s: '' }) });
  const edge = { id: 0, vl: 50 / 3.6, vo: true, pts: [-40, 0, 0, 0, 40, 0], u: 0, v: 1, L: 400, dx1: 1, dz1: 0 };
  const pc = { police: true, active: true, edge, motion: new Float64Array(14) };
  const got = [];
  const tr = { agents: [pc], graph: { edges: [edge], nodes: [] }, wanted: { add: (n, r) => got.push([n, r]) } };
  const car = { pos: new THREE.Vector3(), speed: 0 };
  const g0 = globalThis.__game;
  globalThis.__game = { traffic: tr, st: { mode: 'drive', pos: car.pos, car }, fleet: { currentSpec: { kind: 'car' } }, manifest: { mapRoads: [] } };
  let sign = null;
  const make = document.createElement;
  document.createElement = tag => { const e = make(tag); return Object.defineProperty(e, 'id', { set(v) { if (v === 'speed-limit') sign = e; } }); };
  const { createStreetTraffic } = await import('../public/carjack/street-traffic.js');
  const ST = createStreetTraffic();
  const run = async s => { for (let i = 0; i < 10 * s; i++) { ST.update(0.1); if (i % 10 === 0) await tick(); } };
  pc.motion[4] = 40;
  car.speed = 80 / 3.6; await run(35);
  assert.equal(got.length, 0, '80 in a 50 zone seen by police: no star');
  // 비행기, 헬기, 배는 길 위를 지나가도 제한속도 표지가 없다. 차로 돌아오면 다시 뜬다
  assert.equal(sign.style.display, '', 'the limit sign shows in a car');
  for (const kind of ['plane', 'heli', 'boat']) {
    __game.fleet.currentSpec = { kind };
    await run(35);
    assert.equal(sign.style.display, 'none', 'no road speed limit in a ' + kind);
  }
  __game.fleet.currentSpec = { kind: 'moto' };
  car.speed = 0; await run(1);
  assert.equal(sign.style.display, '', 'the sign is back on a road vehicle');
  document.createElement = make;
  globalThis.__game = g0;
  console.log('[PASS] speeding alone does not raise the wanted level');
}

// 6. 순찰차는 1 km 안에서 건물에 가리지 않으면 플레이어를 본다(수배가 식지 않음). 가리면 못 본다
{
  const { createPursuit } = await import('../public/traffic-ext/pursuit.js');
  const wall = { push: p => (p.x > 400 && p.x < 420 ? { nx: 1, nz: 0 } : null) }; // x 400 ~ 420 m에 건물 하나
  const pc = { police: true, active: true, pursuit: true, motion: new Float64Array(14) };
  const WS = { seeR: 1000, heli: 9, free: 9, speed: [0, 19] };
  const noop = () => {};
  const ctx = [THREE, new THREE.Scene(), () => 0, wall, false, WS, [], [], new Map(), noop, noop, noop, noop, noop, noop,
    noop, () => true, () => true, () => false, () => true, noop, noop, [pc], [150, 360], k => k, noop, () => 1, () => null, noop, null];
  const PU = createPursuit(ctx);
  const see = (x, z) => { pc.motion[4] = x; pc.motion[6] = z; PU.frame(0.6, 0, 0, 0, 1, { yaw: 0, speed: 0 }); return PU.sees; };
  assert.equal(see(0, 900), true, 'a patrol car 900 m down an open road sees the player');
  assert.equal(see(0, 1100), false, 'not beyond 1 km');
  assert.equal(see(800, 0), false, 'a building in between hides the player');
  assert.equal(see(300, 0), true);
  PU.dispose();
  console.log('[PASS] patrol cars see the player up to 1 km unless a building is in between');
}
