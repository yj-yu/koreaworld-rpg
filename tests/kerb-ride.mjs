// 연석 오르내리기(public/app-ext/kerb-ride.js, fleet.js): 앞바퀴와 뒷바퀴가 차례로 오름, 차체는 스프링 위에서 부드럽게, 빠를수록 큰 충격, 비탈에서는 가만히, 바닥 긁힘.
// node tests/kerb-ride.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
import { createKerbRide, wheelOn, kerbLoss, kerbHit, clearance, burst, flatRide, burstSpeed } from '../public/app-ext/kerb-ride.js';

// 바퀴는 모서리에 먼저 닿는다. 벽 같은 단은 타지 않는다
const step = h => (x, z) => (z < -10 ? h : 0);
assert.equal(wheelOn(step(.13), 0, -9.5, 0, -1), 0); assert.ok(Math.abs(wheelOn(step(.13), 0, -9.8, 0, -1) - .04) < 1e-9); assert.equal(wheelOn(step(.13), 0, -10.1, 0, -1), .13); assert.equal(wheelOn(step(.6), 0, -9.8, 0, -1), 0);
assert.ok(kerbLoss(10, .065) < 10 && kerbLoss(10, .065) > 9 && kerbLoss(-10, .065) === -kerbLoss(10, .065) && kerbLoss(.5, .065) === 0 && kerbHit(10, .065, 0) > 2 * kerbHit(4, .065, 0) && kerbHit(10, 0, .065) < kerbHit(10, .065, 0));
{ // 비탈과 고르지 않은 길에서는 떼어 두는 몫이 없다. 옮겨진 차도
  const k = createKerbRide(); for (let i = 0; i < 200; i++) { const y = -i * .2 * .15; k.step([y, y, y, y], .2, -.15, 1.3, -1.3, .75, 1 / 60); assert.equal(k.out.lift, 0); }
  k.step([9, 9, 9, 9], .2, 0, 1.3, -1.3, .75, 1 / 60); assert.equal(k.out.lift + k.out.up, 0);
}

let seed = 7; Math.random = () => (seed = seed * 16807 % 2147483647) / 2147483647; // 잔 흔들림을 늘 같게
globalThis.document = { getElementById: () => null, createElement: () => ({ getContext: () => new Proxy({}, { get: (o, k) => o[k] || (() => {}) }) }) };
globalThis.fetch = async url => new Response(fs.readFileSync('public/' + url.replace('fleet-core', 'fleet-pack')));
const { createFleetManager, setFleetSpecs, loadFleetPack } = await import('../src/fleet/index.js');
setFleetSpecs(JSON.parse(fs.readFileSync('public/data/world-static.json')).fleetSpecs);
await loadFleetPack('models/fleet-pack.fmb');
const thumps = [], cues = []; globalThis.__koopSfx = { thump: k => thumps.push(k), cue: n => cues.push(n) };

function cross(id, speed, { hz = 60, ground = step(.13), surfaceAt, yaw = 0, act = null, hump = null, hold = true } = {}) {
  const scene = new T.Scene(); if (hump) scene.userData.speedHumpRows = (a, b) => (a === 0 && b === -1 ? [hump] : []);
  const car = { pos: new T.Vector3(0, ground(0, 0), 0), yaw, fuel: 40 }, st = { mode: 'drive', pos: new T.Vector3(), car };
  const fleet = createFleetManager({ scene, st, coll: { push: () => null }, heightAt: ground, surfaceAt, clampWorld: () => {} }); fleet.selectVehicle(id, true); thumps.length = 0;
  const o = { y: [], jump: 0, up: 0, down: 0, roll: 0, belly: 0, lost: 0, z: [] }; let last;
  for (let i = 0; i < 12 * hz && car.pos.z > -24; i++) {
    if (i === hz / 2) thumps.length = 0;
    if (hold || i === 0) car.speed = speed; const v0 = car.speed; act?.(car, i); fleet.update(1 / hz, new Set(), new T.Vector3());
    const body = car.pos.y + (car.heave || 0); if (i > hz / 2) { o.jump = Math.max(o.jump, Math.abs(body - last)); o.up = Math.max(o.up, car.pitch); o.down = Math.min(o.down, car.pitch); o.roll = Math.max(o.roll, Math.abs(car.roll)); o.y.push(body); o.z.push(car.pos.z); o.lost += Math.max(0, v0 - car.speed); }
    last = body; o.belly = Math.max(o.belly, car.belly || 0); for (const n of [body, car.pitch, car.roll, car.speed]) assert.ok(Number.isFinite(n));
  }
  o.flat = car.flat; o.hp = car.hp; o.x = car.pos.x; o.pitch = car.pitch; o.tilt = car.roll; o.thump = Math.max(0, ...thumps); o.count = thumps.length; o.end = o.y.at(-1); o.rise = o.end - o.y[0]; fleet.dispose(); return o;
}
const show = o => JSON.stringify({ rise: o.rise, jump: o.jump, up: o.up, down: o.down, roll: o.roll, thump: o.thump, count: o.count, belly: o.belly });

const slow = cross('sedan_c', 3), mid = cross('sedan_c', 8), fast = cross('sedan_c', 15);
for (const [n, o] of Object.entries({ slow, mid, fast })) console.log(n, show(o));
for (const o of [slow, mid, fast]) { assert.ok(Math.abs(o.rise - .13) < .02, 'ends on the pavement'); assert.ok(o.belly === 0 && o.count <= 8); }
assert.ok(slow.up > .035 && slow.up < .09, 'the nose climbs first ' + slow.up);
assert.ok(slow.jump < .03 && mid.jump < .05, 'the body does not teleport ' + slow.jump + ' ' + mid.jump);
{ const i = slow.y.findIndex(y => y > slow.y[0] + .02), j = slow.y.findIndex(y => y > slow.y[0] + .115); assert.ok(slow.z[i] < -8 && slow.z[i] > -9.2 && slow.z[j] < -10.6, 'front wheels, then rear wheels ' + slow.z[i] + ' ' + slow.z[j]); }
assert.ok(slow.thump < mid.thump && mid.thump < fast.thump, 'louder with speed');
const off = cross('sedan_c', 5, { ground: (x, z) => .13 - step(.13)(x, z) }); console.log('off', show(off)); assert.ok(Math.abs(off.rise + .13) < .02 && off.down < -.03 && off.thump < cross('sedan_c', 5).thump);
const skew = cross('sedan_c', 5, { yaw: .5 }); assert.ok(skew.roll > .02, 'one wheel after the other leans the car ' + skew.roll);
const h30 = cross('sedan_c', 8, { hz: 30 }); assert.ok(Math.abs(h30.rise - .13) < .02 && Math.abs(h30.thump - mid.thump) < .2);
for (const id of ['truck_1t', 'shuttle', 'scooter_125']) { const o = cross(id, 5); console.log(id, show(o)); assert.ok(Math.abs(o.rise - .13) < .025 && o.belly === 0); }
assert.ok(cross('sedan_c', 6, { hold: false }).lost > cross('sedan_c', 6, { hold: false, ground: () => 0 }).lost + .3, 'a kerb costs speed');
const hill = cross('sedan_c', 12, { ground: (x, z) => -z * .15 }); assert.ok(hill.count === 0 && hill.jump < .05, 'a steep road stays quiet ' + show(hill));

// 바닥 긁힘: 두 바퀴 사이에 바닥보다 높은 둔덕이 들어오면 낮은 차는 닿고, 높은 차는 닿지 않는다. 과속방지턱(10 cm)에는 닿지 않는다
const ridge = (x, z) => (Math.abs(z + 12) < .3 ? .16 : 0), low = cross('sedan_c', 4, { ground: ridge }), tall = cross('truck_1t', 4, { ground: ridge }), hump = cross('sedan_c', 6, { ground: () => 0, hump: [0, 0, -12, Math.PI, 5, 0, 0] });
console.log('belly', low.belly, tall.belly, hump.belly); assert.ok(low.belly > .01 && low.belly < .1 && tall.belly === 0 && hump.belly === 0 && clearance({ kind: 'car', height: 1.2 }) < clearance({ kind: 'car', height: 1.45 }));
// 타이어: 45 km/h 아래에서는 멀쩡하고, 빠르면 앞바퀴가 터진다. 낮춘 연석과 트럭은 버틴다. 화면 속도가 달라도 같다
const car = { kind: 'car', height: 1.45 };
{ const f = [0, 0, 0, 0]; assert.ok(!burst(f, [.13, 0, 0, 0], 11, car) && !burst(f, [.05, .05, 0, 0], 30, car) && burst(f, [.13, 0, 0, 0], 14, car) && !burst(f, [.13, 0, 0, 0], 14, car)); assert.deepEqual(f, [1, 0, 0, 0]);
  const r = flatRide(f, 1.3, -1.3, .75); assert.ok(r.pull > 0 && r.tip < 0 && r.lean > 0 && r.drop < 0 && r.mu < 1 && r.roll > 0); assert.equal(flatRide([0, 0, 0, 0], 1.3, -1.3, .75).n, 0); assert.ok(burstSpeed({ kind: 'bus', height: 3.2 }) > burstSpeed(car)); }
const no = o => !o.flat || !o.flat.some(Boolean);
assert.ok(no(mid) && no(cross('sedan_c', 11)) && no(cross('truck_1t', 14)) && no(cross('sedan_c', 20, { ground: step(.05) })));
for (const hz of [30, 60, 120]) { cues.length = 0; const o = cross('sedan_c', 16, { hz }); assert.ok(o.flat[0] && o.flat[1] && o.hp < 100 && cues.includes('scrape'), hz + ' ' + JSON.stringify(o.flat)); }
const road = { ground: () => 0 }, lame = cross('sedan_c', 10, { ...road, act: (c, i) => { if (!i) { c.hp = 90; c.flat = [1, 0, 0, 0]; } } }), well = cross('sedan_c', 10, road), fixed = cross('sedan_c', 10, { ...road, act: (c, i) => { if (!i) { c.hp = 90; c.flat = [1, 0, 0, 0]; } if (i === 60) c.hp = 100; } });
console.log('flat', lame.x, lame.pitch, lame.tilt); assert.ok(lame.x < -.3 && Math.abs(well.x) < .01 && lame.pitch < well.pitch - .003 && lame.tilt > .006, 'pulls and leans to the flat side'); assert.ok(fixed.flat === null && Math.abs(fixed.tilt) < .003, 'mended at the garage');
{ // 터진 바퀴는 축이 내려앉고 밑이 땅에 눌린다. 어느 바퀴도 땅 밑으로 들어가지 않는다
  const scene = new T.Scene(), c = { pos: new T.Vector3(), yaw: 0, fuel: 40, hp: 90, flat: [1, 0, 0, 0] }, fleet = createFleetManager({ scene, st: { mode: 'drive', pos: new T.Vector3(), car: c }, coll: { push: () => null }, heightAt: () => 0, clampWorld: () => {} });
  fleet.selectVehicle('sedan_c', true); c.hp = 90; c.flat = [1, 0, 0, 0]; for (let i = 0; i < 240; i++) fleet.update(1 / 60, new Set(), new T.Vector3());
  const m = fleet.root.getObjectByName('body'), p = m.geometry.attributes.position, q = new T.Vector3(), low = {}, n = {}; fleet.root.updateMatrixWorld(true);
  for (let i = 0; i < p.count; i++) if (p.getY(i) < .16) { q.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); const k = (q.z < 0 ? 'f' : 'b') + (q.x < 0 ? 'l' : 'r'); low[k] = Math.min(low[k] ?? 9, q.y); if (q.y < .105) n[k] = (n[k] || 0) + 1; }
  console.log('wheels', JSON.stringify(low), JSON.stringify(n)); for (const y of Object.values(low)) assert.ok(Math.abs(y - .09) < .012, 'on the road ' + y); assert.ok(n.fl > n.fr * 1.5, 'a flat patch'); fleet.dispose();
}

// The pavement remains flat when the earth falls away below a deck.
// Sample both lips and a level crossing close to the old 35 cm cutoff.
for (const hz of [30, 60, 120]) {
  const drop = (x, z) => z < -16 ? 0 : z < -10 ? -2 : 0;
  const ride = cross('sedan_c', 8, { hz, ground: drop, surfaceAt: () => 0 });
  const at = z => ride.y[ride.z.findIndex(p => p <= z)];
  assert.ok(Math.abs(at(-7) - at(-15) - .07) < .01, 'settles at the bridge clearance');
  assert.ok(Math.abs(at(-7) - at(-22)) < .01, 'returns to street clearance');
  assert.ok(ride.jump * hz < .5 && ride.count === 0, 'no step over a flat deck at ' + hz + ' Hz ' + show(ride));
  // A centimetre of relief either side of the cutoff must not pump
  // the chassis on a flat road, from either approach.
  for (const depth of [0, 2]) {
    const uneven = (x, z) => z > -1 ? 0 : z > -8 ? -depth : Math.floor(-z) % 2 ? -.34 : -.36;
    const pass = cross('sedan_c', 8, { hz, ground: uneven, surfaceAt: () => 0 });
    // Compare against the same approach without the ripple. The dampers
    // are still settling from the first transition when the ripple starts.
    const plain = cross('sedan_c', 8, { hz, ground: (x, z) => z > -1 ? 0 : -depth, surfaceAt: () => 0 });
    assert.equal(pass.y.length, plain.y.length);
    const drift = Math.max(...pass.y.map((y, i) => Math.abs(y - plain.y[i])));
    assert.ok(drift < 1e-6 && pass.count === 0, 'subgrade oscillation at ' + hz + ' Hz, depth ' + depth + ', drift ' + drift);
  }
}

console.log('kerb-ride: PASS');
