import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createService } from '../public/props-ext/timetable/service.js';
import { createStore, decodeTile, KEEP, TILE } from '../public/props-ext/timetable/store.js';

const index = JSON.parse(readFileSync('public/data/regional-trains.json'));
const base = 'https://example.test/';
const centre = key => key.split('_').map(v => (Number(v) + .5) * TILE);
const flush = () => new Promise(resolve => setImmediate(resolve));
const busan = '11_16';
const point = centre(busan);
const data = JSON.parse(readFileSync('public/korea/tt_11_16.json'));

function clock(t) {
  let ms = 0;
  t.mock.method(performance, 'now', () => ms);
  t.mock.timers.enable({ apis: ['setTimeout'] });
  return delta => {
    ms += delta;
    t.mock.timers.tick(delta);
  };
}

test('recover from non-OK index, stalled body and malformed tile without a station change', async t => {
  const tick = clock(t);
  const calls = [];
  let resolveBody;
  t.mock.method(globalThis, 'fetch', async (url, { signal }) => {
    calls.push({ url: url.pathname, signal });
    switch (calls.length) {
      case 1: return new Response('', { status: 503 });
      case 2: return Response.json(index);
      case 3: return { ok: true, json: () => new Promise(r => { resolveBody = r; }) };
      case 4: return Response.json({ w: null });
      default: return Response.json(data);
    }
  });
  const store = createStore(base);
  const poll = () => store.near(...point);
  assert.equal(poll(), null);
  await flush();
  tick(999);
  for (let i = 0; i < 100; i++) assert.equal(poll(), null);
  assert.equal(calls.length, 1);
  tick(1);
  poll();
  await flush();
  assert.ok(store.index);
  poll();
  await flush();
  assert.equal(calls[2].url, '/korea/tt_11_16.json');
  tick(15000);
  assert.equal(calls[2].signal.aborted, true);
  tick(1000);
  poll();
  await flush();
  tick(3999);
  poll();
  assert.equal(calls.length, 4);
  tick(1);
  poll();
  await flush();
  const [tile] = poll();
  assert.equal(tile.passes.length, data.p.length);
  resolveBody({ w: [], p: [] });
  await flush();
  tick(60000);
  assert.equal(poll()[0], tile);
  assert.equal(calls.length, 5);
  assert.equal(calls.at(-1).signal.aborted, false);
});

test('travelling through every tile cancels old work and keeps revisits isolated', async t => {
  clock(t);
  const requests = [];
  const store = createStore(base, async (url, signal) => {
    if (url.pathname.startsWith('/data/')) return index;
    return new Promise(resolve => requests.push({ signal, resolve }));
  });
  store.near(...point);
  await flush();
  for (const key of [busan, ...index.tiles.filter(k => k !== busan), busan]) {
    assert.equal(store.near(...centre(key)), null);
    assert.ok(store.tiles.size <= KEEP);
    assert.equal(requests.filter(r => !r.signal.aborted).length, 1);
  }
  requests.at(-1).resolve(data);
  await flush();
  const [tile] = store.near(...point);
  for (const request of requests.slice(0, -1)) request.resolve({ w: [], p: [] });
  await flush();
  assert.equal(store.tiles.size, 1);
  assert.equal(store.near(...point)[0], tile);
  assert.equal(tile.passes.length, data.p.length);
});

test('a late index cannot replace the successful retry', async t => {
  const tick = clock(t);
  let resolveFirst;
  const store = createStore(base, () => resolveFirst ? index : new Promise(r => { resolveFirst = r; }));
  store.near(...point);
  tick(15000);
  tick(1000);
  store.near(...point);
  await flush();
  resolveFirst({ ...index, tiles: [] });
  await flush();
  assert.equal(store.index, index);
});

const busanRuns = () => decodeTile(data).ways.map(({ p, D, L }) => ({
  pts: Array.from(D, (_, i) => [p[2 * i], p[2 * i + 1]]), D, L,
}));

test('a mismatched Busan tile retries before reaching the rail service', async t => {
  const tick = clock(t);
  for (const [at, value] of [[0, 2 * data.w.length], [1, index.trains.length],
    [4, index.stations.length], [0, -1], [1, null], [4, .5], ['length', 6]]) {
    const stale = structuredClone(data);
    stale.p[0][at] = value;
    let requests = 0;
    const store = createStore(base, async url => {
      if (url.pathname.startsWith('/data/')) return index;
      return ++requests === 1 ? stale : data;
    });
    const service = createService({ store, day: () => 20790 });
    service.setRuns(busanRuns());
    const step = async () => {
      service.step(.25, { px: point[0], pz: point[1], h: 4.5 });
      await flush();
    };
    await step(); // index
    await step(); // mismatched tile
    assert.equal(store.tiles.size, 0);
    tick(999);
    await step();
    assert.equal(service.departures(data.p[0][4]), null);
    assert.equal(requests, 1);
    tick(1);
    await step();
    await step();
    assert.equal(requests, 2);
    assert.ok(service.departures(data.p[0][4]).length);
  }
});

test('leaving the last regional track releases stalled requests before a Busan return', async t => {
  const tick = clock(t);
  const pending = [];
  const store = createStore(base, async (url, signal) => {
    if (url.pathname.startsWith('/data/')) return index;
    assert.equal(url.pathname, '/korea/tt_11_16.json');
    return new Promise(resolve => pending.push({ signal, resolve }));
  });
  const service = createService({ store, day: () => 20790 });
  const step = () => service.step(.25, { px: point[0], pz: point[1], h: 8 });
  service.setRuns(busanRuns());
  step();
  await flush();
  step();
  assert.equal(pending.length, 1);
  service.setRuns(busanRuns());
  step();
  assert.equal(pending.length, 1, 'nearby track redraws share the request');
  assert.equal(pending[0].signal.aborted, false);
  service.setRuns([]);
  assert.equal(pending[0].signal.aborted, true);
  tick(200);
  service.setRuns(busanRuns());
  step();
  assert.equal(pending.length, 2, 're-entry must not wait for the old timeout');
  pending[1].resolve(data);
  await flush();
  const [tile] = store.near(...point);
  assert.equal(tile.passes.length, data.p.length);
  step();
  assert.ok(service.list.length > 0, 'returning to Busan should restore scheduled trains');
  pending[0].resolve({ w: [], p: [] });
  await flush();
  tick(16000);
  assert.equal(store.near(...point)[0], tile);
});

test('returning after a failed index starts a fresh visit without a stale backoff', async t => {
  clock(t);
  let n = 0;
  const store = createStore(base, async () => ++n === 1 ? null : index);
  const service = createService({ store, day: () => 20790 });
  const step = () => service.step(.25, { px: point[0], pz: point[1], h: 8 });
  service.setRuns(busanRuns());
  step();
  await flush();
  step();
  assert.equal(n, 1, 'keep the normal backoff during the visit');
  service.setRuns([]);
  service.setRuns(busanRuns());
  step();
  await flush();
  assert.ok(store.index === index);
});
