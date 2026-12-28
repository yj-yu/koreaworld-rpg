import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setTimeout as wait } from 'node:timers/promises';
import * as THREE from 'three';
import { createPortBoats } from '../public/hanriver/port-boats.js';

const bytes = readFileSync('public/data/port-boats.bin');
let offset = 12;
while (offset < bytes.length && !bytes[offset + 9]) offset += 10;
const pos = { x: bytes.readInt32LE(offset) / 10, z: bytes.readInt32LE(offset + 4) / 10 };
const scene = new THREE.Scene(), sun = new THREE.DirectionalLight();
scene.add(sun);
const jobs = [];
const saved = { Worker: globalThis.Worker, fetch: globalThis.fetch, __game: globalThis.__game };
globalThis.Worker = class {
  postMessage(hi) { this.hi = hi; jobs.push(this); }
  terminate() { this.terminated = true; }
};
globalThis.fetch = async () => new Response(bytes);
globalThis.__game = { streamer: { hasTerrainAt: () => true }, coverAt: () => 3 };
const boats = createPortBoats({ THREE, scene, assetUrl: p => p });
const step = (dt = 0, p = pos) => boats.update(dt, p, 'noon');
const until = async test => {
  for (let i = 0; !test() && i < 100; i++) await wait(10);
  assert.ok(test());
};
const fail = async job => {
  job.onerror(new Error('test interruption'));
  await wait(0);
  assert.ok(job.terminated);
};
try {
  await until(() => boats.count);
  step();
  await until(() => jobs.length === 1);
  await fail(jobs[0]);
  for (let i = 0; i < 60; i++) step(1 / 60);
  await wait(0);
  assert.equal(jobs.length, 1, 'no per-frame retry storm');
  step(60, { x: 0, z: 0 });
  await wait(0);
  assert.equal(jobs.length, 1, 'no retry when away from the harbour');
  step();
  await until(() => jobs.length === 2);
  assert.equal(jobs[1].hi, false);
  sun.castShadow = true;
  step();
  await until(() => jobs.length === 3);
  assert.equal(jobs[2].hi, true);
  await fail(jobs[1]);
  step(65);
  await wait(0);
  assert.equal(jobs.length, 3, 'obsolete failure cannot invalidate newer work');
  const { packed } = await import('../public/traffic-ext/coastal-ferry-cabin.js');
  jobs[2].onmessage({ data: packed() });
  await wait(0);
  step();
  assert.ok(boats.open().i >= 0, 'walk-in cabin recovered after retry');
  assert.equal(boats.open().meshes[0].count, 1);
  step(65);
  await wait(0);
  assert.equal(jobs.length, 3);
} finally {
  boats.dispose();
  Object.assign(globalThis, saved);
}
