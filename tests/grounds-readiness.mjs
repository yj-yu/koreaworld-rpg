import assert from 'node:assert/strict';
import { setImmediate as settle } from 'node:timers/promises';
import { TILE, encodeTile } from '../public/grounds/format.js';
import { squareIndex } from '../public/grounds/square-index.js';
import { createStore } from '../public/grounds/store.js';

const manifest = { groups: { plots: [-1, 0, 0, 0] } };
let time = 0;
const clock = () => time;
const left = encodeTile([[159970, 50000], [159990, 50000]]);
const right = encodeTile([[10, 50000], [30, 50000]]);
const indexTile = squareIndex(3, row => row.length === 2);
let decoded = 0;
const decode = (_, x, z) => {
  decoded++;
  return { x, z, r: 3 };
};

// A failed first index request is terminal for the current poll, but not
// for a subsequent attempt. The retry should itself wait for its response.
let indexes = 0, requests = 0;
let releaseIndex, releaseRight;
const get = async name => {
  if (name === 'index.json') {
    if (++indexes === 1) throw Error('offline');
    return new Promise(resolve => { releaseIndex = resolve; });
  }
  requests++;
  if (name === 'plots_-1_0.bin') return left;
  assert.equal(name, 'plots_0_0.bin');
  return new Promise(resolve => { releaseRight = resolve; });
};
const store = createStore('plots', decode, { get, clock, indexTile });
assert.equal(store.ready(0, 5000), false);
await settle();
assert.equal(store.ready(0, 5000), true);
time = 19999;
assert.deepEqual(store.near(0, 5000, 10), []);
assert.equal(indexes, 1);
time++;
assert.equal(store.ready(0, 5000), false);
assert.equal(indexes, 2);
releaseIndex(manifest);
await settle();
assert.equal(store.ready(0, 5000), false);
await settle();
assert.equal(requests, 2);
assert.equal(store.ready(0, 5000), false);
assert.equal(decoded, 0, 'the completed neighbour stays packed while waiting');
releaseRight(right);
await settle();
for (let i = 0; i < 20; i++) assert.equal(store.ready(0, 5000), true);
assert.equal(decoded, 0, 'polling does not visit any square');
const sites = store.near(0, 5000, 1);
assert.deepEqual(sites.map(s => s.x), [-3, -1, 1, 3]);
assert.equal(decoded, 4);
assert.equal(store.near(0, 5000, 1)[0], sites[0]);
assert.equal(store.ready(2 * TILE, 5000), true);
assert.equal(store.tiles.size, 0);

// A slow arrival after departure must not replace a newer request.
assert.equal(store.ready(3000, 5000), false);
const stale = releaseRight;
assert.equal(store.ready(2 * TILE, 5000), true);
assert.equal(store.ready(3000, 5000), false);
stale(left);
await settle();
assert.equal(store.ready(3000, 5000), false);
releaseRight(right);
await settle();
assert.deepEqual(store.near(0, 5000, 1).map(s => s.x), [1, 3]);
store.clear();

// Injected clocks often start at zero. A timestamp of zero is a failed
// attempt, not an outstanding load. The same rule holds for eager tiles.
for (const lazy of [false, true]) {
  let attempts = 0;
  time = 0;
  const retry = createStore('plots', decode, { clock, indexTile: lazy ? indexTile : undefined,
    get: async name => {
      if (name === 'index.json') return manifest;
      if (++attempts === 1) throw Error('offline');
      return right;
    },
  });
  retry.near(3000, 5000, 0);
  await settle();
  assert.equal(retry.ready(3000, 5000), false);
  await settle();
  assert.equal(retry.ready(3000, 5000), true);
  time = 20001;
  assert.equal(retry.ready(3000, 5000), false);
  await settle();
  assert.equal(retry.ready(3000, 5000), true);
  assert.equal(attempts, 2);
  assert.deepEqual(retry.near(2, 5000, 2).map(s => s.x), [1, 3]);
  retry.clear();
}
console.log('grounds readiness: ok');
