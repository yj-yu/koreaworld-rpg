// Run with --expose-gc to measure the live decoded arrays across an eight-site trip.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setImmediate as turn } from 'node:timers/promises';
import { mountainGrids } from '../public/app-ext/korea-stream.js';
import * as crags from '../public/app-ext/crags.js';
import * as halla from '../public/nature/halla-ground.js';
import * as ulsan from '../public/nature/ulsan-ground.js';

const places = [
  ...Object.entries(crags.PLACES).map(([id, box]) => [id, box, signal => crags.load(id, signal)]),
  ['halla', halla.bounds, halla.load],
  ['ulsan', ulsan.bounds, ulsan.load],
];
const away = { x: 0, z: 0 }, empty = new Map();
const refs = [];
const arrays = grid => Object.values(grid || {}).reduce((n, v) => n + (v?.byteLength || 0), 0);
const original = globalThis.fetch;
let requests = 0;
globalThis.fetch = async url => {
  requests++;
  return { ok: true, json: async () => JSON.parse(readFileSync(url)) };
};

async function trip(cache) {
  let bytes = 0;
  for (const entry of places) {
    const [a, b] = entry[1];
    const [first, next] = await Promise.all([cache.read(...entry), cache.read(...entry)]);
    assert(first && first === next);
    refs.push(new WeakRef(first));
    bytes += arrays(first);
    cache.sweep({ x: a * 1000, z: b * 1000 }, empty, 0);
  }
  assert.equal(requests, places.length);
  cache.sweep(away, empty, 5000);
  cache.sweep(away, empty, 20000);
  return bytes;
}

try {
  const cache = mountainGrids();
  const bytes = await trip(cache);
  if (global.gc) {
    for (let i = 0; i < 4; i++) { await turn(); global.gc(); }
    const retained = refs.reduce((sum, ref) => sum + arrays(ref.deref()), 0);
    console.log('Mountain array bytes loaded / retained after leaving:', bytes, retained);
    assert.equal(retained, 0);
  }
  for (const entry of places) assert(await cache.read(...entry));
  assert.equal(requests, places.length * 2, 'one fresh read per return');

  // A viewer lingering at the summit or on a pinned remote tile keeps the grid.
  const seorak = places.find(([id]) => id === 'seoraksan');
  const [a, b, c, d] = seorak[1];
  const summit = await cache.read(...seorak);
  cache.sweep({ x: a * 1000, z: b * 1000 }, empty, 30000);
  cache.sweep({ x: c * 1000, z: d * 1000 }, empty, 60000);
  cache.sweep(away, empty, 70000);
  cache.sweep(away, new Map([[1, { tx: a * 2, tz: b * 2 }]]), 85000);
  assert.equal(await cache.read(...seorak), summit);
  cache.sweep(away, empty, 90000);
  cache.sweep(away, empty, 96000);
  assert.equal(await cache.read(...seorak), summit, 'brief absence');
  cache.sweep(away, empty, 100000);
  cache.sweep(away, empty, 115000);
  const returned = await cache.read(...seorak);
  assert.notEqual(returned, summit);
  assert.deepEqual(returned, summit);
} finally {
  globalThis.fetch = original;
}

// A cancelled tile never cancels a neighbour's download. An old, late response
// cannot replace a subsequent visit, even if the transport ignored cancellation.
const cache = mountainGrids();
const box = halla.bounds;
const one = new AbortController(), two = new AbortController();
let release, shared, calls = 0;
const stalled = signal => new Promise(resolve => { calls++; shared = signal; release = resolve; });
const first = cache.read('halla', box, stalled, one.signal);
const second = cache.read('halla', box, stalled, two.signal);
one.abort();
assert.equal(shared.aborted, false);
assert.equal(calls, 1);
release({ id: 1 });
assert.equal(await first, null);
assert.equal((await second).id, 1);

const late = cache.read('ulsan', ulsan.bounds, stalled);
cache.sweep(away, empty, 0);
cache.sweep(away, empty, 12000);
assert(shared.aborted);
const newer = await cache.read('ulsan', ulsan.bounds, async () => ({ id: 2 }));
release({ id: 3 });
assert.equal(await late, null);
assert.equal(await cache.read('ulsan', ulsan.bounds, stalled), newer);
assert.equal(calls, 2);

const only = new AbortController();
const last = cache.read('halla', box, stalled, only.signal);
only.abort();
assert(shared.aborted);
release(null);
assert.equal(await last, null);
assert.equal(await cache.read('halla', box, stalled, only.signal), null);
assert.equal(calls, 3);
assert.equal(await cache.read('halla', box, async () => { throw Error('offline'); }), null);
assert.equal(await cache.read('halla', box, async () => 42), 42);
console.log('[PASS] Mountain terrain sharing, release, late results, cancellation and retry');
