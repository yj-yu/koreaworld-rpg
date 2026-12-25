// National flags on the street lights of main roads (public/props-ext/street-flags.js)
//  1. out from the day before a national day to its end, on Armed Forces Day itself, never on Memorial Day (Korean dates)
//  2. a V of at most 90 degrees, both flags clear of the pole, upright and above 4.5 m, 3 to 2
//  3. only first class roads of South Korea; the boxes leave the shared pool when the day is over
// Run: node tests/street-flags.mjs
import assert from 'node:assert/strict';
import * as THREE from 'three';
globalThis.location = { search: '' };
let frame = null; globalThis.requestAnimationFrame = f => { frame = f; return 1; }; globalThis.cancelAnimationFrame = () => { frame = null; };
const timers = []; globalThis.setInterval = f => { timers.push(f); return { unref() {} }; }; globalThis.clearInterval = () => {};
const { flagsOut, lightFlags, createStreetFlags, LEAN, W, H } = await import('../public/props-ext/street-flags.js');

const kst = s => Date.parse(s + '+09:00');
for (const d of ['2027-02-28T00:01', '2027-03-01T23:59', '2028-02-29T12:00', '2027-07-16T12:00', '2027-08-15T12:00', '2027-10-01T12:00', '2027-10-02T12:00', '2027-10-03T12:00', '2027-10-08T12:00', '2027-10-09T12:00']) assert.ok(flagsOut(kst(d)), d);
for (const d of ['2027-02-27T23:59', '2027-03-02T00:01', '2028-02-28T12:00', '2027-06-05T12:00', '2027-06-06T12:00', '2027-09-30T12:00', '2027-10-04T12:00', '2027-10-07T12:00', '2027-10-10T00:01', '2026-12-25T12:00']) assert.ok(!flagsOut(kst(d)), d);

assert.ok(LEAN * 2 <= Math.PI / 2 && Math.abs(W / H - 1.5) < 1e-9);
for (const yaw of [0, .7, 2.9, -1.8]) {
  const lamp = { x: 40, y: 12, z: -30, yaw }, B = lightFlags(lamp), cloth = B.filter(b => b[5] === W);
  assert.equal(cloth.length, 2);
  let sum = 0;
  for (const [x, y, z, a, roll, sx, sy] of cloth) {
    const m = new THREE.Matrix4().makeRotationY(a).multiply(new THREE.Matrix4().makeRotationZ(roll)).setPosition(x, y, z);
    for (const i of [-.5, .5]) for (const j of [-.5, .5]) {
      const v = new THREE.Vector3(i * sx, j * sy, 0).applyMatrix4(m), off = (v.x - lamp.x) * Math.cos(a) - (v.z - lamp.z) * Math.sin(a);
      assert.ok(v.y - lamp.y > 4.5 && v.y - lamp.y < 7, 'height ' + (v.y - lamp.y));
      assert.ok(off > .3 && off < 2.4, 'beside the pole ' + off);
    }
    sum += (x - lamp.x) * Math.cos(yaw) - (z - lamp.z) * Math.sin(yaw);
  }
  assert.ok(Math.abs(sum) < 1e-6, 'one to each side');
}

const scene = new THREE.Scene(), lamps = [{ x: 0, z: 0, y: 0, yaw: 0, c: 1 }, { x: 30, z: 0, y: 0, yaw: 0, c: 2 }, { x: 60, z: 0, y: 0, yaw: 0, c: 1, tee: true }, { x: -900, z: 0, y: 0, yaw: 0, c: 1 }, { x: 0, z: 90, y: 0, yaw: 0, c: 1 }];
let now = kst('2027-02-27T12:00');
globalThis.__game = { camera: { position: { x: 5, y: 2, z: 5 } }, streetlights: { version: 1, lamps }, news: { now: () => now }, streamer: { korea: { north: { has: (x, z) => z > 50 } } } };
const flags = createStreetFlags({ THREE }, scene), run = t => { now = t; const p = performance.now; performance.now = () => p.call(performance) + (run.k = (run.k || 0) + 2000); timers.forEach(f => f()); performance.now = p; const f = frame; frame = null; f?.(); };
run(now); assert.ok(!scene.userData.boxPool, 'nothing on a plain day');
run(kst('2027-02-28T12:00')); assert.equal(scene.userData.boxPool.count, 5, 'one light of a main road in the South');
run(kst('2027-03-02T12:00')); assert.ok(!scene.userData.boxPool, 'taken down');
flags.dispose();
console.log('street-flags: PASS');
