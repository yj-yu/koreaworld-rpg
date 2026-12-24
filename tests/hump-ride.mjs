// 과속방지턱 넘기(public/traffic-ext/humps.js, public/app-ext/fleet.js): 그려진 모양과 같은 높이, 앞뒤 바퀴가 차례로 오름, 빠를수록 큰 충격, 자동 주행의 감속.
// node tests/hump-ride.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
import { humpLift, humpAhead, humpsOf, HUMP_H, HUMP_LEN } from '../public/traffic-ext/humps.js';

// 그리는 쪽(props-ext/speed-humps.js)과 같은 크기
const drawn = fs.readFileSync('public/props-ext/speed-humps.js', 'utf8').match(/LEN = ([\d.]+), H = ([\d.]+)/);
assert.deepEqual([HUMP_LEN, HUMP_H], [Number(drawn[1]), Number(drawn[2])]);
const row = [0, 0, -30, Math.PI, 5, 0, 0]; // 차가 가는 쪽(-z)으로 난 길
assert.ok(Math.abs(humpLift(row, 0, -30) - .1) < 1e-9 && humpLift(row, 0, -31.8) < 1e-6 && humpLift(row, 2.6, -30) === 0);
assert.ok(Math.abs(humpLift(row, 1, -30.9) - .075) < 1e-9 && humpLift(row, 2.35, -30) < .06);
const turned = [10, 0, 10, Math.PI / 4, 5, 0, 0], d = Math.SQRT1_2;
assert.ok(Math.abs(humpLift(turned, 10 + .9 * d, 10 + .9 * d) - .075) < 1e-9 && humpLift(turned, 10 + 2.2 * d, 10 - 2.2 * d) > .09);

globalThis.document = { getElementById: () => null, createElement: () => ({ getContext: () => new Proxy({}, { get: (o, k) => o[k] || (() => {}) }) }) };
globalThis.fetch = async url => new Response(fs.readFileSync('public/' + url.replace('fleet-core', 'fleet-pack')));
const { createFleetManager, setFleetSpecs, loadFleetPack } = await import('../src/fleet/index.js');
setFleetSpecs(JSON.parse(fs.readFileSync('public/data/world-static.json')).fleetSpecs);
await loadFleetPack('models/fleet-pack.fmb');

const thumps = []; globalThis.__koopSfx = { thump: k => thumps.push(k) };
function cross(id, speed, { hz = 60, slope = 0, z = 0, dir = 1 } = {}) {
  const scene = new T.Scene(), r = [0, -30 * slope, z || -30, Math.PI, 5, 0, -slope]; scene.userData.speedHumpRows = (a, b) => (a === 0 && b === -1 ? [r] : []);
  const car = { pos: new T.Vector3(), yaw: 0, fuel: 40 }, v = new T.Vector3(), st = { mode: 'drive', pos: new T.Vector3(), car };
  const fleet = createFleetManager({ scene, st, coll: { push: () => null }, heightAt: (x, q) => q * slope, clampWorld: () => {} });
  fleet.selectVehicle(id, true); thumps.length = 0; if (dir < 0) { car.pos.z = -60; car.pos.y = -60 * slope; car.yaw = Math.PI; }
  const out = { high: 0, up: 0, down: 0, squash: 0, air: 0, rollMax: 0 };
  let base;
  for (let i = 0; i < 14 * hz && Math.abs(car.pos.z) < 62 && car.pos.z < 1; i++) {
    car.speed = speed; fleet.update(1 / hz, new Set(), v);
    if (i === 5) base = car.pos.y - car.pos.z * slope;
    const y = car.pos.y - car.pos.z * slope - (base ?? 0);
    if (i > 5) { out.high = Math.max(out.high, y); out.up = Math.max(out.up, car.pitch - Math.atan(slope) * -dir); out.down = Math.min(out.down, car.pitch - Math.atan(slope) * -dir); out.squash = Math.max(out.squash, Math.abs(fleet.motion.z)); out.rollMax = Math.max(out.rollMax, Math.abs(car.roll)); }
    if (car.vy) out.air++;
    for (const n of [car.pos.y, car.pitch, car.roll, fleet.motion.z]) assert.ok(Number.isFinite(n));
  }
  out.thump = Math.max(0, ...thumps); out.end = car.pos.y - car.pos.z * slope - base; out.rest = Math.abs(fleet.motion.z) + Math.abs(fleet.motion.p); fleet.dispose();
  return out;
}
const slow = cross('sedan_c', 3), mid = cross('sedan_c', 8), fast = cross('sedan_c', 16);
console.log(JSON.stringify({ slow, mid, fast }));
for (const o of [slow, mid, fast]) { assert.ok(o.high > .05 && o.high < .101 && Math.abs(o.end) < .002, 'rides up and back down ' + o.high); assert.equal(o.air, 0); assert.ok(o.rollMax < .003, 'square crossing does not lean'); }
assert.ok(slow.up > .025 && slow.down < -.025, 'at walking pace the nose rises, then the tail');
assert.ok(slow.squash < mid.squash && mid.squash < .08 && fast.squash < .08, 'springs work harder with speed and stay inside their travel');
assert.ok(slow.thump < mid.thump && mid.thump < fast.thump && slow.thump < .2 && fast.thump > .35, 'louder with speed ' + [slow.thump, mid.thump, fast.thump]);
// 화면 속도가 달라도, 비탈에서도, 거꾸로 가도, 큰 차와 이륜차도
for (const hz of [30, 120]) { const o = cross('sedan_c', 8, { hz }); assert.ok(Math.abs(o.squash - mid.squash) < .012 && Math.abs(o.thump - mid.thump) < .09, hz + ' fps ' + o.squash + ' ' + o.thump); }
for (const o of [cross('sedan_c', 8, { slope: .08 }), cross('sedan_c', 8, { slope: .08, dir: -1 }), cross('sedan_c', 8, { dir: -1 })]) assert.ok(o.high > .05 && o.high < .12 && o.air === 0 && Math.abs(o.end) < .01, 'slope ' + JSON.stringify(o));
const bus = cross('shuttle', 6), bike = cross('scooter_125', 7), truck = cross('truck_1t', 7);
console.log(JSON.stringify({ bus, bike, truck }));
assert.ok(bus.high > .02 && bus.high < .101 && bike.high > .06 && bike.high < .101 && truck.high > .05);
assert.ok(bus.up < slow.up + .01, 'a long wheelbase tips less');

// 자동 주행: 턱까지 남은 거리, 타고 있으면 0, 다른 길이나 다른 높이의 턱은 보지 않는다
const line = n => Array.from({ length: 40 }, (_, k) => n(k)), rx = line(() => 0), rz = line(k => -k * 2.5), P = { x: 0, y: 0, z: 0 };
const a = humpAhead([row], rx, rz, 40, 2.5, P, 1.4);
assert.ok(a > 23 && a < 27.5, 'front wheels to the hump ' + a);
assert.equal(humpAhead([row], rx, rz, 40, 2.5, { x: 0, y: 0, z: -33 }, 1.4), 0); assert.equal(humpAhead([row], rx.slice(20), rz.slice(20), 20, 2.5, { x: 0, y: 0, z: -34 }, 1.4), null);
assert.equal(humpAhead([row], rx.map(() => 6), rz, 40, 2.5, { x: 6, y: 0, z: 0 }, 1.4), null); assert.equal(humpAhead([row], rx, rz, 40, 2.5, { x: 0, y: 7, z: 0 }, 1.4), null);
// 모으는 일은 15 m나 1초마다 한 번
{ let calls = 0, t = 0; const scene = { userData: { speedHumpRows: () => (calls++, [row]) } }, H = humpsOf(scene, () => t); H.near(250, -250); const n = calls; for (let i = 0; i < 100; i++) H.near(250, -250 - i * .1); assert.equal(calls, n); t = 1500; H.near(250, -260); assert.ok(calls > n); assert.equal(humpsOf(scene), H); }
console.log('hump-ride: PASS');
