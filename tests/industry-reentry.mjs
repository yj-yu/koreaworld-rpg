import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setTimeout as wait } from 'node:timers/promises';
import * as THREE from '../src/three-ns.js';
import { createIndustry } from '../public/industry/index.js';
import { PLACES } from '../public/industry/places.js';

// Hold geometry jobs until the next trip. Only requests may finish in this test.
globalThis.__game = { streamer: { collider: { extra: [], kindAt: () => 0, hits: () => false } } };
globalThis.requestAnimationFrame = () => 1;
globalThis.cancelAnimationFrame = () => {};
const scene = new THREE.Scene(), requests = new Map();
const layer = createIndustry({
  THREE, H: () => 1, low: true,
  json(path) {
    const deferred = Promise.withResolvers();
    requests.set(path, deferred);
    return deferred.promise;
  }
}, scene);
const go = (x, z) => layer.tick(x, z, () => true);
function leave() {
  go(0, 0);
  requests.clear();
  assert.equal(layer.open.size, 0);
  assert.equal(scene.children.length, 0);
}

for (const [id, x, z] of PLACES) {
  const path = 'industry/' + id + '.json';
  const data = JSON.parse(readFileSync('public/data/' + path, 'utf8'));
  for (let n = 0; n < 200 && !requests.has(path); n++) {
    go(x, z);
    if (!requests.has(path)) await wait(10);
  }
  const first = requests.get(path);
  assert.ok(first, id);
  leave();
  go(x, z);
  const second = requests.get(path);
  leave();
  go(x, z);
  const current = requests.get(path);
  current.resolve(data);
  await wait(0);
  const live = layer.open.get(id);
  assert.equal(live.pieces.length, data.p.length);
  second.resolve(data);
  await wait(0);
  assert.equal(layer.open.get(id) === live, true, id + ' stale success');
  first.reject(new Error('late'));
  await wait(0);
  assert.equal(layer.open.get(id) === live, true, id + ' stale rejection');
  leave();
}

const [id, x, z] = PLACES[0], path = 'industry/' + id + '.json';
const clock = Date.now;
try {
  let now = clock();
  Date.now = () => now;
  go(x, z);
  const failed = requests.get(path);
  failed.reject(new Error('offline'));
  await wait(0);
  now += 9999;
  go(x, z);
  assert.equal(requests.get(path), failed);
  now++;
  go(x, z);
  const retry = requests.get(path);
  assert.notEqual(retry, failed);
  layer.dispose();
  retry.resolve({ p: [] });
  await wait(0);
  go(x, z);
  assert.equal(layer.open.size, 0);
  assert.equal(scene.children.length, 0);
  assert.equal(layer.stats.sites, 0);
} finally {
  Date.now = clock;
}
console.log('[PASS] stale responses, retry and disposal across', PLACES.length, 'industrial complexes');
