// A ride may lose the walk loop or its current terrain before the next park survey.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createSeoulLand } from '../public/rides/regional/seoulland.js';

const real = Date.now, midnight = Date.UTC(2026, 11, 26, 15);
let time = midnight - 1000, height = 105;
Date.now = () => time;
const saved = new Map(), bills = [];
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
  getItem: k => saved.get(k), setItem: (k,v) => saved.set(k,v),
} });
const pending = Promise.withResolvers(), keys = new Set(), ground = () => height;
const st = { mode: 'walk', pos: new THREE.Vector3(), camPitch: .1, camYaw: 0, camDist: 5, onGround: true };
const game = globalThis.__game = {
  manifest: { origin: { lat: 37.4344324, lon: 127.0183976, kx: 88237, kz: 110950 } },
  clockH: 23, keys, st, heightAt: ground, surfaceAt: ground,
  streamer: { terrainHeightAt: ground, groundReady: () => true }, ensureQuests: () => pending.promise,
};
const park = await createSeoulLand({ THREE, scene: new THREE.Scene() });
const step = dt => park.update(dt, st.pos, null, true);
const board = () => {
  const gate = park.gates[0], out = [];
  st.pos.set(gate.x, gate.y, gate.z);
  park.near(st.pos.x, st.pos.z, out);
  return out[0].run();
};
step(.02);
const request = board();
time = midnight + 1000; game.clockH = 0;
const wallet = { stats: () => ({ won: 200000 }), addWon: n => bills.push(n) };
pending.resolve(wallet);
await request;
assert.ok(!st.seat && !st.airView && !saved.size && !bills.length);
// A higher detail terrain tile can replace a ready grid while the wallet is pending.
const wait = Promise.withResolvers(); game.ensureQuests = () => wait.promise;
const delayed = board(); height = 142;
wait.resolve(wallet); await delayed;
assert.ok(!st.seat && !st.airView && !saved.size && !bills.length);
step(.6); await board();
assert.deepEqual(bills, [-52000]);
assert.deepEqual([...saved.values()], ['2026-12-27']);

// The ground changed within the .55 s survey interval. W on the platform cancels boarding.
height = 68; step(.02); keys.add('KeyW');
assert.equal(st.seat(), false); keys.clear();
assert.equal(st.pos.y, height);
step(.6);
for (const mode of ['fly', 'drive']) {
  st.mode = 'walk';
  await board(); assert.ok(st.seat && st.airView);
  // Neither flight nor driving runs the seat controller in src/walking.js.
  st.mode = mode; st.camDist = 7.2; st.camPitch = .84;
  const away = st.pos.clone(); away.y += 12; st.pos.copy(away);
  step(.02);
  assert.ok(!st.seat && !st.airView && !park.player.ride);
  assert.ok(st.pos.equals(away));
  assert.equal(st.camDist, 7.2); assert.equal(st.camPitch, .84);
}
assert.equal(bills.length, 1);
park.dispose(); Date.now = real;
console.log('KST rollover, immediate terrain change and switching out of walk clear.');
