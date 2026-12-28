import test from 'node:test';
import assert from 'node:assert/strict';
import { setImmediate as settle } from 'node:timers/promises';
import { createBusTiles, TILE } from '../public/traffic-ext/bus-net.js';
import { createBusService } from '../public/traffic-ext/bus-service.js';

const tile = { r: [], s: [] };
const centre = i => (i + .5) * TILE;
const origin = { lat: 37.5665, lon: 126.978, kx: 88000, kz: 110950 };

test('stalled index and tile expire on demand even if a transport ignores abort', async t => {
  let now = 0, updates = 0;
  t.mock.method(performance, 'now', () => now);
  const requests = [];
  const net = createBusTiles((url, { signal }) => new Promise(resolve => {
    requests.push({ url, signal, resolve });
  }), () => updates++);
  const poll = () => net.load(['jeju'], centre(-1), centre(56), 2600);
  poll();
  now = 14999;
  poll();
  assert.equal(requests.length, 1);
  assert(net.pendingHere());
  now++;
  poll();
  assert(requests[0].signal.aborted);
  assert(!requests[1].signal.aborted);
  requests[0].resolve([]);
  requests[1].resolve(['-1_56']);
  await settle();
  assert.equal(requests[2].url, 'bus/jeju/t_-1_56.json');
  now += 15000;
  poll();
  assert(requests[2].signal.aborted);
  assert.equal(requests[3].url, requests[2].url);
  requests[3].resolve(tile);
  await settle();
  requests[2].resolve({ ...tile });
  await settle();
  assert.equal(net.tiles.get('jeju/-1_56'), tile);
  assert.equal(updates, 1);
  assert(!net.pendingHere());
});

test('travel and disposal abort obsolete network reads without a retry penalty', async () => {
  const signals = [];
  const net = createBusTiles((url, { signal }) => {
    if (url === 'bus/jeju/index.json') return ['-1_56'];
    signals.push(signal);
    return new Promise((resolve, reject) => {
      signal.addEventListener('abort', () => reject(signal.reason), { once: true });
    });
  }, () => assert.fail('no committed tiles'));
  const visit = () => net.load(['jeju', 'coach'], centre(-1), centre(56), 2600);
  visit();
  await settle();
  assert.equal(signals.length, 2);
  net.load([], 0, 0, 2600);
  assert(signals.every(s => s.aborted));
  visit();
  await settle();
  assert.equal(signals.length, 4);
  assert(signals.slice(2).every(s => !s.aborted));
  net.dispose();
  visit();
  await settle();
  assert.equal(signals.length, 4);
  assert(signals.every(s => s.aborted));
  assert.equal(net.tiles.size, 0);
  assert.equal(net.lists.size, 0);
  assert(!net.pendingHere());
});

test('a pending regional list batches with arrived coach data but never waits past 250 ms', async t => {
  let now = 0;
  t.mock.method(performance, 'now', () => now);
  for (const delay of [249, 250]) {
    const lists = [];
    const service = createBusService({ origin, get(url) {
      if (url === 'bus/coach/index.json') return { t: ['-1_56'], r: [], s: [] };
      if (url.includes('coach/')) return { w: [], s: [] };
      if (url.endsWith('index.json')) return new Promise(resolve => lists.push(resolve));
      return tile;
    } });
    service.load(centre(-1), centre(56));
    await settle();
    assert(lists.length);
    assert.equal(service.ver, 0);
    now += delay;
    assert.equal(service.ver, delay < 250 ? 0 : 1);
    for (const resolve of lists) resolve(['-1_56']);
    await settle();
    assert.equal(service.ver, delay < 250 ? 1 : 2);
    service.dispose();
  }
});
