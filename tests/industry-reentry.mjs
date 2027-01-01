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
  json(path, signal) {
    const deferred = { ...Promise.withResolvers(), signal };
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
  assert.ok(first.signal instanceof AbortSignal, id + ' request has a cancel signal');
  assert.equal(first.signal.aborted, false);
  leave();
  assert.equal(first.signal.aborted, true, id + ' first departure');
  go(x, z);
  const second = requests.get(path);
  leave();
  assert.equal(second.signal.aborted, true, id + ' next departure');
  go(x, z);
  const current = requests.get(path);
  assert.equal(current.signal.aborted, false, id + ' current request');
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

// The shipyard and petrochemical site overlap in Ulsan. Leaving the
// petrochemical site alone must not cancel the shipyard's active request.
go(217100, 227300);
const yard = requests.get('industry/ulsan-yard.json'), petro = requests.get('industry/ulsan-petro.json');
assert.ok(yard && petro);
go(226100, 227300);
assert.equal(petro.signal.aborted, true);
assert.equal(yard.signal.aborted, false);
leave();
assert.equal(yard.signal.aborted, true);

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
  assert.equal(retry.signal.aborted, true, 'dispose aborts the current retry');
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
