import assert from 'node:assert/strict';
import { setImmediate as settle } from 'node:timers/promises';
import { createStore } from '../public/grounds/store.js';
import { TILE, encodeTile } from '../public/grounds/format.js';

const previousFetch = globalThis.fetch;
const Controller = globalThis.AbortController;
let indexes = 0;
let release;
const requests = [];
const bytes = encodeTile([[100, 100]]);

function decode(row, x, z) {
  return { x, z, r: 3 };
}

globalThis.fetch = async (url, options) => {
  if (url.pathname.endsWith('/index.json')) {
    indexes++;
    assert.equal(options?.signal, undefined);
    return { ok: true, json: () => new Promise(resolve => { release = resolve; }) };
  }
  const req = { signal: options?.signal, path: url.pathname };
  requests.push(req);
  return {
    ok: true,
    arrayBuffer: () => new Promise((resolve, reject) => {
      req.finish = () => resolve(bytes.buffer);
      // Simulate both a browser cancelling a response stream and a client
      // which still delivers the body after abort.
      if (req.path.includes('dams')) {
        req.signal?.addEventListener('abort', () => reject(Error('left')), { once: true });
      }
    }),
  };
};

try {
  const dams = createStore('dams', decode);
  const schools = createStore('campuses', decode);
  const orchards = createStore('orchards', decode);
  assert.deepEqual(requests, []);
  assert.equal(dams.ready(10, 10), false);
  assert.equal(schools.ready(10, 10), false);
  dams.clear();
  await settle();
  release({ groups: { dams: [0, 0], campuses: [0, 0], orchards: [-1, 0, 0, 0] } });
  await settle();
  assert.equal(indexes, 1);
  assert.equal(requests.length, 0);
  schools.near(10, 10, 20);
  dams.near(10, 10, 20);
  await settle();
  const [first, other] = requests;
  assert.match(first.path, /campuses_0_0/);
  assert.match(other.path, /dams_0_0/);
  schools.ready(TILE + 6000, 10);
  assert.equal(first.signal.aborted, false);
  schools.ready(TILE + 6001, 10);
  assert.equal(first.signal.aborted, true);
  assert.equal(other.signal.aborted, false);
  assert.equal(schools.tiles.size, 0);
  dams.clear();
  dams.clear();
  assert.equal(other.signal.aborted, true);
  assert.equal(dams.tiles.size, 0);

  // Revisit before either old completion can update the new tile.
  schools.near(10, 10, 20);
  dams.near(10, 10, 20);
  first.finish();
  await settle();
  assert.equal(schools.ready(10, 10), false);
  assert.equal(dams.ready(10, 10), false);
  assert.equal(requests.length, 4);
  requests[2].finish();
  requests[3].finish();
  await settle();
  for (const store of [schools, dams]) {
    assert.equal(store.ready(10, 10), true);
    assert.equal(store.near(10, 10, 20).length, 1);
    store.clear();
  }
  assert.equal(requests[2].signal.aborted, false);
  assert.equal(requests[3].signal.aborted, false);

  // At the seam only the western tile becomes obsolete.
  orchards.near(0, 10, 20);
  await settle();
  orchards.near(0, 10, 20);
  await settle();
  const [, , , , west, east] = requests;
  assert.match(west.path, /orchards_-1_0/);
  orchards.near(6001, 10, 20);
  assert.equal(west.signal.aborted, true);
  assert.equal(east.signal.aborted, false);
  orchards.clear();
  assert.equal(east.signal.aborted, true);
  west.finish();
  east.finish();
  await settle();
  assert.equal(orchards.tiles.size, 0);

  // Older embedded browsers can still discard late responses by identity.
  globalThis.AbortController = undefined;
  schools.near(10, 10, 20);
  await settle();
  assert.equal(requests[6].signal, undefined);
  schools.clear();
  requests[6].finish();
  await settle();
  assert.equal(schools.tiles.size, 0);
  assert.equal(indexes, 1);
} finally {
  globalThis.fetch = previousFetch;
  globalThis.AbortController = Controller;
}
console.log('regional ground downloads retire independently');
