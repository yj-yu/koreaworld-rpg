// A failed hop to the next 250 m cell must not clear the last
// good mesh, or leave a stale key that prevents the return trip.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from '../src/three-ns.js';
import { ChunkCollider } from '../src/streamer.js';
import { createStationHalls, PROBE_MS, RETRY_MS } from '../public/props-ext/station-halls.js';

const halls = JSON.parse(readFileSync(new URL('../public/props-ext/station-halls.json', import.meta.url)));
const [, x, z] = halls.s.find(r => r[0] === '익산');
const scene = new THREE.Scene(), a = new ChunkCollider(), b = new ChunkCollider();
const streamer = { collider: a }, other = { x0: 0, x1: 1, z0: 0, z1: 1 };
a.addExtra([other]);
const previous = { window: globalThis.window, fetch, setInterval, now: performance.now, warn: console.warn };
const flush = () => new Promise(resolve => setImmediate(resolve));
let time = 0, failures = 0, reads = 0, throwHeight = false, floor = 8, release, api;
const create = () => createStationHalls({ THREE, heroLandmarks: [] }, scene, () => {
  if (throwHeight) throw Error('test ground');
  return floor;
});
try {
  globalThis.window = { __game: { streamer } };
  globalThis.setInterval = () => undefined;
  performance.now = () => time;
  console.warn = (s, message) => {
    assert.match(s, /station-halls/);
    assert.equal(message, 'test ground');
    failures++;
  };
  globalThis.fetch = async () => ({ json: async () => halls });
  api = create();
  await flush();
  api.update(x, z);
  const original = api.mesh, hall = a.extra.find(o => o.stationHall);
  assert.ok(original && hall);
  let disposals = 0;
  original.geometry.addEventListener('dispose', () => disposals++);
  throwHeight = true;
  api.update(x + 336, z);
  throwHeight = false;
  api.update(x, z);
  time += RETRY_MS + 1;
  api.update(x, z);
  assert.ok(api.mesh === original, 'keep the original hall');
  assert.equal(disposals, 0);
  assert.deepEqual(a.extra, [other, hall]);

  a.lastRoof = hall;
  streamer.collider = b;
  api.update(x, z);
  assert.deepEqual(a.extra, [other]);
  assert.equal(a.lastRoof, null);
  assert.deepEqual(b.extra, [hall]);
  time += PROBE_MS + 1;
  throwHeight = true;
  api.update(x, z);
  assert.equal(failures, 2);
  assert.ok(api.mesh === original, 'keep the original hall');
  floor += 5;
  throwHeight = false;
  time += RETRY_MS + 1;
  api.update(x, z);
  assert.equal(disposals, 1);
  assert.equal(b.extra.length, 1);
  assert.equal(b.extra[0].top, hall.top + 5);
  assert.equal(scene.children.length, 1);
  window.__game = null;
  api.dispose();
  assert.equal(b.extra.length, 0);
  assert.equal(scene.children.length, 0);

  window.__game = { streamer };
  globalThis.fetch = async () => ++reads === 1 ? { ok: false, status: 503 }
    : new Promise(resolve => { release = () => resolve({ json: async () => halls }); });
  api = create();
  await flush();
  api.update(x, z);
  assert.equal(reads, 1);
  time += RETRY_MS;
  api.update(x, z);
  api.update(x, z);
  assert.equal(reads, 2);
  release();
  await flush();
  api.update(x, z);
  assert.ok(api.mesh);
  api.dispose();
  assert.equal(b.extra.length, 0);
  api = create();
  api.dispose();
  release();
  await flush();
  api.update(x, z);
  assert.equal(scene.children.length, 0);
  assert.equal(b.extra.length, 0);
  console.log('[PASS] Iksan station return, changed ground, collision ownership, source retry and late load');
} finally {
  api?.dispose();
  if (previous.window === undefined) delete globalThis.window;
  else globalThis.window = previous.window;
  globalThis.fetch = previous.fetch;
  globalThis.setInterval = previous.setInterval;
  performance.now = previous.now;
  console.warn = previous.warn;
}
