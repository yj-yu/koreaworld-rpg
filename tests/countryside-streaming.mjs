// The same tile can be requested by several themes in one simulation tick.
// Resolve requests out of order, including transports that ignore cancellation.
import assert from 'node:assert/strict';
import test from 'node:test';
import { createVillages } from '../public/countryside/villages.js';
import { encodeVillages, TILE } from '../public/countryside/village-format.js';
import { loadCountry, THEMES } from '../public/countryside/index.js';

const center = TILE / 2;
const index = {
  towns: ['강원|고성군|현내면'],
  tiles: ['0_0', '-1_0', '0_-1', '-1_-1', '1_0', '2_0', '4_0', '5_0']
};
const settle = () => new Promise(resolve => setImmediate(resolve));

function bytes(gx = 0) {
  const x = gx * TILE + center, z = center;
  return encodeVillages(gx, 0, [{
    x, z, r: 50, town: 0, houses: 15, gate: { x, z, yaw: 0, half: 3 }, yards: []
  }]);
}

function deferred() {
  const calls = [];
  let clock = 0;
  const get = (name, signal) => new Promise((resolve, reject) => {
    calls.push({ name, signal, resolve, reject });
  });
  const store = createVillages(get, () => clock);
  const at = (x = center, z = center) => store.near(x, z, 200);
  const tick = ms => { clock += ms; };
  return { store, calls, at, tick };
}

async function ready() {
  const state = deferred();
  state.at();
  state.calls[0].resolve(index);
  await settle();
  return state;
}

test('a four-tile corner never fans out on repeated probes or jumps', async () => {
  const { at, calls, store } = await ready();
  for (let i = 0; i < 20; i++) at(0, 0);
  assert.equal(calls.length, 5);
  assert.equal(store.stats.tiles, 4);
  for (const gx of [1, 2, 4, 5, 0]) {
    at(gx * TILE + center);
    assert.ok(calls.slice(1).filter(c => !c.signal.aborted).length <= 4);
  }
  // No new tile exists at sea, so ordinary LRU insertion cannot evict.
  at(500000, 500000);
  assert.ok(calls.slice(1).every(c => c.signal.aborted));
  assert.deepEqual(store.stats, { tiles: 0, villages: 0, failed: 0 });
});

test('an evicted tile cannot decode, change counters or delete a newer visit', async () => {
  for (const outcome of ['reject', 'resolve']) {
    const { at, calls, store } = await ready();
    at();
    const first = calls.at(-1);
    at(5 * TILE + center);
    at();
    calls.at(-1).resolve(bytes());
    await settle();
    const [village] = at();
    assert.equal(village.houses, 15);
    assert.ok(first.signal.aborted);
    let touched = false;
    if (outcome === 'reject') first.reject(Error('late rejection'));
    else first.resolve({ get buffer() { touched = true; throw Error('decoded stale bytes'); } });
    await settle();
    assert.equal(touched, false);
    assert.equal(at()[0]?.key, village.key);
    assert.equal(calls.length, 4);
    assert.deepEqual(store.stats, { tiles: 1, villages: 1, failed: 0 });
    store.away();
    store.away();
    assert.equal(store.town(village), null);
    assert.deepEqual(store.stats, { tiles: 0, villages: 0, failed: 0 });
  }
});

test('the index is owned by the current countryside visit', async () => {
  const { store, at, calls } = deferred();
  at();
  store.away();
  assert.ok(calls[0].signal.aborted);
  at();
  calls[0].resolve({ tiles: [], towns: ['늦은|이전|응답'] });
  await settle();
  assert.equal(store.town({ town: 0 }), null);
  at();
  assert.equal(calls.length, 2);
  calls[1].resolve(index);
  await settle();
  assert.equal(store.town({ town: 0 }).town, '현내면');
  at();
  assert.equal(calls.at(-1).name, 'v_0_0.bin');
});

test('index and tile failures pause retries across themes, then recover without timers', async () => {
  const { at, calls, store, tick } = deferred();
  at();
  calls[0].reject(Error('offline'));
  await settle();
  tick(1999);
  for (let i = 0; i < 50; i++) at();
  assert.equal(calls.length, 1);
  tick(1);
  at();
  calls.at(-1).resolve(index);
  await settle();
  at();
  calls.at(-1).reject(Error('503'));
  await settle();
  tick(1999);
  for (let i = 0; i < 50; i++) at();
  assert.equal(calls.length, 3);
  tick(1);
  for (let i = 0; i < 50; i++) at();
  assert.equal(calls.length, 4);
  calls.at(-1).resolve(bytes());
  await settle();
  assert.equal(at().length, 1);
  assert.deepEqual(store.stats, { tiles: 1, villages: 1, failed: 2 });
});

test('the theme adapter cancels actual fetch signals on homecoming and scene disposal', async t => {
  const original = THEMES.slice();
  const document = globalThis.document;
  const fetch = globalThis.fetch;
  t.after(() => {
    THEMES.splice(0, THEMES.length, ...original);
    globalThis.fetch = fetch;
    if (document) globalThis.document = document;
    else delete globalThis.document;
  });
  const calls = [];
  globalThis.document = { baseURI: 'https://local.invalid/game/' };
  globalThis.fetch = (url, { signal }) => new Promise((resolve, reject) => {
    calls.push({ url, signal, resolve });
    signal.addEventListener('abort', () => reject(signal.reason), { once: true });
  });
  THEMES.splice(0, THEMES.length, async () => ({
    sites: (_, x, z, r, env) => env.villages.near(x, z, r)
  }));
  const visit = new AbortController();
  const mods = [];
  const errors = [];
  const start = () => loadCountry({ json: async () => [] }, m => mods.push(m), e => errors.push(e), visit.signal);
  await start();
  const { sites } = mods[0].m;
  const outside = () => sites(null, TILE + center, center, 100);
  outside();
  assert.match(calls[0].url.pathname, /country\/index.json$/);
  sites(null, 0, 0, 100);
  assert.ok(calls[0].signal.aborted);
  outside();
  calls[1].resolve(Response.json(index));
  await settle();
  outside();
  assert.match(calls[2].url.pathname, /country\/v_1_0.bin$/);
  visit.abort();
  assert.ok(calls[2].signal.aborted);
  await start();
  await settle();
  assert.deepEqual(outside(), []);
  assert.equal(calls.length, 3);
  assert.equal(mods.length, 1);
  assert.deepEqual(errors, []);
});
