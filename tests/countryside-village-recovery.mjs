// No wall-clock waits. A response can settle even after its connection
// was aborted, including while the replacement request is still in flight.
import test from 'node:test';
import assert from 'node:assert/strict';
import { encodeVillages, TILE } from '../public/countryside/village-format.js';
import { createVillages } from '../public/countryside/villages.js';

const x = -TILE / 2, z = 12.5 * TILE;
const index = { tiles: ['-1_12', '0_12'], towns: ['전북|군|면'] };
const tick = () => Promise.resolve();
function sample(gx, cx, houses) {
  const gate = { x: cx, z, yaw: 0, half: 2 };
  return encodeVillages(gx, 12, [{ x: cx, z, gate, houses, r: 80, town: 0, yards: [] }]);
}

function trip() {
  const requests = [];
  let time = 0;
  const store = createVillages((name, signal) => new Promise((resolve, reject) => {
    requests.push({ name, signal, resolve, reject });
  }), () => time);
  function visit(at, cx = x) {
    time = at;
    return store.near(cx, z, 300);
  }
  return { store, visit, requests };
}

// A silent connection used to leave every village in the country missing
// for the whole trip. Revisit the same point without going back to Seoul.
test('the next village lookup recovers a stalled country index once', async () => {
  const { visit, requests, store } = trip();
  visit(0);
  visit(29999);
  assert.equal(requests.length, 1);
  visit(30000);
  assert.equal(requests[0].signal.aborted, true);
  for (let i = 0; i < 50; i++) visit(30000);
  assert.equal(requests.length, 2);
  requests[0].resolve({ tiles: [], towns: [] });
  await tick();
  visit(30001);
  assert.equal(requests.length, 2, 'late index cannot clear the replacement');
  requests[1].resolve(index);
  await tick();
  visit(30002);
  assert.equal(requests[2].name, 'v_-1_12.bin');
  requests[2].resolve(sample(-1, x, 18));
  await tick();
  const [v] = visit(30003);
  assert.equal(v.houses, 18);
  assert.equal(store.town(v).town, '면');
  assert.deepEqual(store.stats, { tiles: 1, villages: 1, failed: 1 });
  store.away();
});

// Leave the loaded neighbour intact. A stale body for the same tile entry
// must not bump the village counter or clear the replacement controller.
test('retry only the stalled side of a tile boundary', async () => {
  const { visit, requests, store } = trip();
  visit(0, 0);
  requests[0].resolve(index);
  await tick();
  visit(1, 0);
  assert.deepEqual(requests.slice(1).map(r => r.name), ['v_-1_12.bin', 'v_0_12.bin']);
  requests[2].resolve(sample(0, 50, 21));
  await tick();
  const [east] = visit(30000, 0);
  assert.equal(east.houses, 21);
  assert.equal(requests.length, 3);
  assert.equal(visit(30001, 0)[0], east);
  assert.equal(requests[1].signal.aborted, true);
  assert.equal(requests[2].signal.aborted, false);
  requests[1].resolve(sample(-1, -50, 99));
  await tick();
  assert.deepEqual(visit(30002, 0), [east]);
  assert.equal(requests.length, 4);
  requests[3].resolve(sample(-1, -50, 22));
  await tick();
  assert.deepEqual(visit(30003, 0).map(v => v.houses), [22, 21]);
  assert.deepEqual(store.stats, { tiles: 2, villages: 2, failed: 1 });
  store.away();
  assert.equal(store.stats.villages, 0);
});

// A rejected replacement keeps the ordinary cooldown. Leaving cancels
// the next attempt. Its late failure cannot affect a fresh visit.
test('respect cooldown after retry and discard failures from the previous visit', async () => {
  const { visit, requests, store } = trip();
  visit(0);
  requests[0].resolve(index);
  await tick();
  visit(100);
  visit(30100);
  requests[1].reject(Error('stale'));
  requests[2].reject(Error('offline'));
  await tick();
  visit(32099);
  assert.equal(requests.length, 3);
  assert.equal(store.stats.failed, 2);
  visit(32100);
  assert.equal(requests.length, 4);
  store.away();
  assert.equal(requests[3].signal.aborted, true);
  visit(90000);
  requests[4].resolve(index);
  await tick();
  visit(90001);
  requests[3].reject(Error('old trip'));
  requests[5].resolve(sample(-1, x, 33));
  await tick();
  assert.equal(visit(90002)[0].houses, 33);
  assert.deepEqual(store.stats, { tiles: 1, villages: 1, failed: 2 });
  store.away();
});
