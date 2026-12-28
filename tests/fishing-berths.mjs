import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { createPortBoats } from '../public/hanriver/port-boats.js';
import { create } from '../public/jobs/fish.js';

const bytes = readFileSync('public/data/port-boats.bin');
const fishing = [];
for (let i = 0; i < bytes.readUInt32LE(8); i++) {
  const p = 12 + i * 10;
  if (bytes[p + 9]) continue;
  fishing.push({
    i, x: Math.fround(bytes.readInt32LE(p) / 10), z: Math.fround(bytes.readInt32LE(p + 4) / 10),
    yaw: Math.fround(bytes[p + 8] * Math.PI / 128)
  });
}
const original = globalThis.fetch;
globalThis.fetch = async () => new Response(bytes);
const ports = createPortBoats({ THREE, scene: new THREE.Scene(), assetUrl: path => path });
globalThis.fetch = original;
assert.deepEqual(ports.nearest(0, 0), []);
await new Promise(resolve => setImmediate(resolve));
assert.equal(ports.count, bytes.readUInt32LE(8));

const taken = new Set();
function reference(x, z, n, accept = () => true) {
  return fishing.filter(b => !taken.has(b.i) && accept(b.x, b.z))
    .map(b => ({ ...b, d: Math.hypot(b.x - x, b.z - z) }))
    .sort((a, b) => a.d - b.d).slice(0, n);
}
for (const b of fishing) assert.equal(ports.nearest(b.x, b.z)[0].d, 0);
for (let i = 0; i < fishing.length; i += 79) {
  const { x, z } = fishing[i];
  const accept = (u, v) => Math.hypot(x - u, z - v) >= 700;
  ports.take(fishing[i].i);
  taken.add(fishing[i].i);
  for (const n of [1, 14, 32, 33]) {
    assert.deepEqual(ports.nearest(x, z, n), reference(x, z, n));
    assert.deepEqual(ports.nearest(x, z, n, accept), reference(x, z, n, accept));
  }
}
const far = reference(0, 0, fishing.length).at(-1);
assert.ok(fishing.length - taken.size > 900);
assert.deepEqual(ports.nearest(0, 0, 1, (x, z) => x === far.x && z === far.z), [far]);
assert.deepEqual(ports.nearest(0, 0, 1, () => false), []);
ports.dispose();

// A blocked stretch of coast should not finish a move to a fishing berth.
const stops = Array.from({ length: 8 }, (_, i) => ({ x: 1000 * (i + 1), z: 0 }));
const moved = [];
let arrived = 0;
globalThis.__game = {
  portBoats: { nearest: (x, z, n, accept) => stops.filter(b => accept(b.x, b.z)).slice(0, n) },
  teleport: async x => moved.push(x),
  coverAt: () => 0
};
const duty = { me: () => ({ x: 0, z: 0 }), here: () => arrived++ };
const job = create({ st: { mode: 'walk' } }, duty);
await job.go();
assert.deepEqual(moved, [1000, 2000, 3000, 4000, 5000, 6000, 0]);
assert.equal(arrived, 0);
assert.equal(job.rest().x, 7000);
const loading = Promise.withResolvers();
globalThis.__game.streamer = { ensureInitial: () => loading.promise };
const crossing = job.go();
await Promise.resolve();
job.stop();
loading.resolve();
await crossing;
assert.equal(arrived, 0);
assert.equal(moved.length, 8);
console.log('[PASS] berth selection and interrupted fishing trips for', fishing.length, 'boats');
