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
  const staleError = jobs[1].onerror;
  sun.castShadow = true;
  step();
  await until(() => jobs.length === 3);
  assert.equal(jobs[2].hi, true);
  assert.ok(jobs[1].terminated, 'detail upgrade stops the superseded worker');
  staleError.call(jobs[1], new Error('late failure from the standard cabin'));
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

  const pair = boats.open().meshes;
  const released = new Set();
  for (const o of [...pair, ...pair.map(m => m.geometry), pair[1].material]) {
    o.addEventListener('dispose', () => released.add(o));
  }
  let hullDisposed = false;
  pair[0].material.addEventListener('dispose', () => { hullDisposed = true; });
  step(1, { x: pos.x + 260, z: pos.z });
  assert.equal(released.size, 0, 'no rebuilding between nearby berths');
  step(1);
  assert.equal(boats.open().meshes[0], pair[0]);
  const inland = { x: 0, z: 0 };
  step(1, inland);
  step(29, inland);
  assert.equal(released.size, 0, 'short trips inland keep the warm cabin');
  step(1);
  assert.equal(boats.open().meshes[0], pair[0]);
  step(1, inland);
  step(29, inland);
  assert.equal(released.size, 0, 'revisiting resets the grace period');
  step(1, inland);
  assert.equal(released.size, 5, 'both instance buffers, both geometries and cabin glass released');
  assert.equal(hullDisposed, false, 'other ferries still use the hull material');
  assert.ok(pair.every(m => !scene.children.includes(m)));
  assert.deepEqual(boats.open().meshes, [null, null]);

  step(1);
  await until(() => jobs.length === 4);
  const late = jobs[3].onmessage;
  step(1, inland);
  assert.ok(jobs[3].terminated, 'leaving while loading stops the worker');
  late.call(jobs[3], { data: packed() });
  await wait(0);
  assert.deepEqual(boats.open().meshes, [null, null]);
  step(1);
  await until(() => jobs.length === 5);
  jobs[4].onmessage({ data: packed() });
  await wait(0);
  step();
  assert.equal(boats.open().meshes[0].count, 1, 'a fresh cabin opens on return');
  assert.equal(scene.children.filter(m => m.name === 'port-ferry-open').length, 1);
  boats.dispose();
  assert.equal(hullDisposed, true);
  assert.equal(globalThis.__game.portBoats, undefined);
  step(1);
  assert.equal(scene.children.filter(m => m.name.startsWith('port-')).length, 0);
} finally {
  boats.dispose();
  Object.assign(globalThis, saved);
}
