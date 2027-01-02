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
const velocity = new THREE.Vector3();
const person = new THREE.Group();
const cj = createCarjack({ THREE, st, keys: new Set(), camera: new THREE.PerspectiveCamera(), velVec: velocity, toast: t => toasts.push(t),
  getPerson: () => person, setMode: m => { st.mode = m; }, surfaceAt: () => 0, coll: { push: () => null } });

// Follow a complete fall through walking and the parked-car collision.
// At 10 Hz the ground itself is crossed in this step and resets vertical speed.
{
  const { createWalking } = await import('../src/walking.js');
  const { ChunkCollider } = await import('../src/streamer.js');
  const { topAt } = await import('../public/carjack/car-climb.js');
  const start = st.pos.clone();
  for (const limb of ['la', 'ra', 'll', 'rl']) person.userData[limb] = new THREE.Group();
  st.walkPhase = 0;
  const walk = createWalking([new ChunkCollider(), st, {}, {}, new Set(), velocity],
    [() => 0, () => 0, () => {}, () => person], {});
  const h = topAt('sedan_c', -.4, 0, car.len / 2, car.wid / 2);
  for (const hz of [10, 20, 60, 120]) {
    st.pos.set(2.6, h + .04, 0); st.vy = -18; st.onGround = false;
    walk.updateWalk(1 / hz);
    assert.ok(cj.onCar?.who === car, 'land on the parked sedan at ' + hz + ' Hz');
    assert.ok(cj.onCar.fresh && cj.onCar.fall >= 18, 'keep the landing speed');
    assert.ok(st.onGround && st.vy === 0 && Math.abs(st.pos.y - h) < 1e-6);
    walk.updateWalk(1 / hz);
    assert.ok(!cj.onCar.fresh && cj.onCar.fall === 0, 'one landing per fall');
    st.pos.copy(start);
    walk.updateWalk(1 / hz);
    assert.equal(cj.onCar, null);
  }
  st.pos.copy(start); st.vy = 0; st.onGround = true;
}

// At the shop entrance the two paths intersect at an angle. Steering
// around the player's current position used to keep both people
// abreast, then push the player as they were already moving apart.
{
  const { createAmbientSim, ambRand } = await import('../public/npc/ambient-crowd.js');
  const { createContact, TOUCH } = await import('../public/interact/contact.js');
  for (const hz of [20, 60]) for (const dir of [-1, 1]) for (const mergeAngle of [null, .22, .42]) {
    const beside = mergeAngle !== null;
    const c = { p: [0, 60, 60, 60], u: [0, 60], l: 60, c: 2, v: 1, zn: 'commercial',
      tx: 0, tz: 0, x: 30, z: 60, y0: 0, y1: 0, n0: [], n1: [] };
    const env = { nets: [{ chs: [c] }], px: 30, pz: 55, density: () => .5, ground: () => 0,
      width: () => [4, 4], pave: (x, z) => Math.abs(z - 60) < 4, pairs: 0, seen: () => true, stopMul: 1e-6 };
    const m = createAmbientSim(1, ambRand(16)), dt = 1 / hz, p = st.pos;
    const contact = window.__game.contact = createContact({ st, velVec: velocity });
    m.frame(dt, env);
    m.x[0] = m.s[0] = 30; m.z[0] = 60; m.lat[0] = 0; m.d[0] = dir;
    m.v[0] = m.v0[0] = beside ? 1.19 : 1.35; m.tp[0] = 0;
    for (let i = 0; i < hz; i++) m.frame(dt, env);
    // On leaving the shop another walker is easing back to the middle
    // of the pavement, with us just behind their shoulder.
    if (beside) { m.z[0] += 1.5; m.lat[0] += 1.5; }
    const x = m.x[0], z = m.z[0];
    if (beside) {
      p.set(x - .6 * dir, 0, z - .81);
      velocity.set(1.4 * dir * Math.cos(mergeAngle), 0, 1.4 * Math.sin(mergeAngle));
    } else {
      p.set(x + 2.73 * dir, 0, z - 1.11);
      velocity.set(-.7 * dir, 0, .7 * Math.sqrt(3));
    }
    env.avoid = cj.avoid; env.nOth = 1; env.oth = new Float32Array(2);
    let slowed = false;
    for (let f = 0; f < 5 * hz; f++) {
      const x0 = m.x[0], z0 = m.z[0];
      p.addScaledVector(velocity, dt);
      env.oth[0] = env.px = p.x; env.oth[1] = env.pz = p.z;
      m.frame(dt, env); contact.step(dt);
      slowed ||= m.v[0] < .7;
      assert.ok(m.ch[0] === c && Math.hypot(x0 - m.x[0], z0 - m.z[0]) <= 2.7 * dt + 1e-5);
      assert.ok(Math.hypot(p.x - m.x[0], p.z - m.z[0]) >= TOUCH, 'leave a shoulder of space');
      if (beside) assert.ok(m.z[0] - z < 1.5, 'come back behind instead of being led off the pavement');
      assert.equal(p.x, env.px); assert.equal(p.z, env.pz); assert.equal(contact.recoil, 0);
    }
    if (mergeAngle === .22) assert.ok(!slowed, 'walk on while abreast');
    else assert.ok(slowed, 'let the player pass');
    assert.ok((m.x[0] - x) * dir > 4 && m.v[0] > 1, 'resume the same walk');
  }
  delete window.__game.contact;
  // Standing, running into people and walking on another level keep
  // their usual contact rules. Change motion without replacing the proxy.
  st.pos.set(0, 0, -1);
  const pace = y => cj.avoid.passBehind(-1, y, 0, 1, 0, 1.2, .7, true);
  velocity.set(0, 0, 1.4);
  assert.ok(pace(0) < 1.2); assert.equal(pace(4), Infinity);
  // The last step is committed. Never stop someone already in our lane.
  assert.equal(cj.avoid.passBehind(-.6, 0, 0, 1, 0, 1.2, .7, false), Infinity);
  assert.equal(cj.avoid.passBehind(-1, 0, 0, 0, 1, 1.2, .7, false), Infinity);
  st.onGround = false; assert.equal(pace(0), Infinity); st.onGround = true;
  velocity.set(0, 0, 4.5); assert.equal(pace(0), Infinity);
  velocity.set(0, 0, 0); assert.equal(pace(0), Infinity);
}

// A real pavement crosses the parked car's footprint. Leave the player out
// of the way, and exercise the same obstacle list the crowd sees in play.
{
  const { createAmbientSim, ambRand } = await import('../public/npc/ambient-crowd.js');
  st.pos.set(3, 0, -10);
  const refresh = () => { for (let f = 0; f < 10; f++) cj.update(.05); };
  for (const yaw of [0, Math.PI / 4, Math.PI / 2]) {
    car.motion[9] = yaw;
    refresh();
    if (yaw === 0) {
      // The door at x = 3.925 is across a cell edge from these feet.
      assert.ok(!cj.avoid.clear(4.1, 0, 0) && cj.avoid.clear(4.1, 0, 5));
      const p = { x: 4.1, z: 0 };
      assert.equal(cj.pushProps(p, .3, 0, false), null, 'the player handles parked cars separately');
      assert.ok(cj.pushProps(p, .3, 0, true) && p.x > 4.2);
    }
    for (const dir of [-1, 1]) for (const height of [0, 5]) {
      const c = { p: [-12, 0, 19, 0], u: [0, 31], l: 31, c: 2, v: 1, zn: 'commercial',
        tx: 0, tz: 0, x: 3.5, z: 0, y0: height, y1: height, n0: [], n1: [] };
      const env = { nets: [{ chs: [c] }], px: 3, pz: -10, density: () => .5, ground: () => height,
        width: () => [4, 4], pave: (x, z) => Math.abs(z) < 4, pairs: 0, seen: () => true, stopMul: 1e-6 };
      const walker = createAmbientSim(1, ambRand(16));
      walker.frame(1 / 30, env);
      walker.x[0] = dir > 0 ? -1 : 9;
      walker.s[0] = walker.x[0] + 12;
      walker.z[0] = walker.lat[0] = 0;
      walker.d[0] = dir;
      env.avoid = cj.avoid;
      let passed = false;
      for (let f = 0; f < 450; f++) {
        const x = walker.x[0], z = walker.z[0];
        cj.update(1 / 30);
        walker.frame(1 / 30, env);
        assert.ok(walker.ch[0] && Math.hypot(x - walker.x[0], z - walker.z[0]) < .1, 'no jump');
        assert.ok(Math.abs(z) < 4 && cj.avoid.clear(x, z, height), 'clear of both bumper and pavement edge');
        if (height) assert.ok(Math.abs(z) < .2, 'keep walking straight on the upper deck');
        if ((x - 3) * dir > 3.6) { passed = true; break; }
      }
      assert.ok(passed, 'continue past the car');
    }
  }
}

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
// F checks the last vehicle scan before the nearby menu. A ride can also
// start between a vehicle request and loading the fleet for the first time.
{
  cj.update(.2);
  assert.equal(cj.nearCar?.parked, car);
  const main = fs.readFileSync('src/main.js', 'utf8');
  const code = main.slice(main.indexOf('function toggleCar('), main.indexOf('const syncP ='));
  const { runInNewContext } = await import('node:vm');
  const ready = Promise.withResolvers(), R = { cj };
  let boards = 0;
  const fleet = { board: () => boards++ };
  const toggle = runInNewContext(code + '\ntoggleCar', {
    st, R, fleet, coll: {}, streamer: {}, setMode() {}, ensureFleet: () => ready.promise,
  });
  toggle(true);
  const ride = st.seat = Object.assign(() => true, { reservesKey: true });
  assert.equal(cj.nearCar, null, 'the cached prompt is no longer valid');
  assert.ok(cj.f() && !cj.busy && st.seat === ride, 'a late tap cannot take the car');
  R.fleet = fleet;
  ready.resolve(fleet);
  await ready.promise;
  toggle(true);
  assert.equal(boards, 0, 'neither a queued request nor a new one can replace the seat');
  st.seat = null;
  toggle(true);
  assert.equal(boards, 1, 'summoning works again on foot');
}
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
