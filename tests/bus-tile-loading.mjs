// node --test tests/bus-tile-loading.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setImmediate as settle } from 'node:timers/promises';
import { createBusTiles, joinCoach, joinTiles, TILE } from '../public/traffic-ext/bus-net.js';
import { createBusService } from '../public/traffic-ext/bus-service.js';

const read = url => JSON.parse(readFileSync(new URL('../public/' + url, import.meta.url)));
const center = i => (i + .5) * TILE;
const tile = { s: [], r: [] };
const origin = { lat: 37.5665, lon: 126.978, kx: 88000, kz: 110950 };

test('real Jeju bus routes and intercity routes load without waiting for a second tick', async () => {
  const asked = [];
  const net = createBusTiles(url => { asked.push(url); return read(url); }, () => {});
  net.load(['jeju'], center(-1), center(56), 2600);
  await settle();
  assert.deepEqual(asked, ['bus/jeju/index.json', 'bus/jeju/t_-1_56.json']);
  assert.ok(joinTiles([...net.tiles.values()]).size > 0);
  net.load(['coach'], center(-1), center(-2), 2600);
  await settle();
  assert.equal(net.tiles.size, 1);
  assert.ok(joinCoach(net.lists.get('coach').ix, [...net.tiles.values()]).size > 0);
});

test('a delayed province list follows the latest coordinates, or stays idle after departure', async () => {
  const calls = [], pending = new Map();
  const net = createBusTiles(url => {
    calls.push(url);
    if (url.endsWith('index.json')) return new Promise(resolve => pending.set(url, resolve));
    return tile;
  }, () => {});
  net.load(['jeolla', 'chungcheong'], center(1), center(1), 2600);
  net.load(['jeolla'], center(6), center(1), 2600);
  for (const resolve of pending.values()) resolve(['1_1', '6_1']);
  await settle();
  assert.deepEqual(calls, ['bus/jeolla/index.json', 'bus/chungcheong/index.json', 'bus/jeolla/t_6_1.json']);
  assert.deepEqual([...net.tiles.keys()], ['jeolla/6_1']);
});

test('HTTP nulls, rejected reads and bad payloads retry only on demand', async t => {
  let now = 0, changes = 0;
  t.mock.method(performance, 'now', () => now);
  const timers = t.mock.method(globalThis, 'setTimeout', () => {});
  const calls = [];
  const replies = [null, ['1_1'], null, Error('offline'), { error: 'unavailable' }, tile];
  const net = createBusTiles(url => {
    calls.push(url);
    const next = replies.shift();
    if (next instanceof Error) throw next;
    return next;
  }, () => changes++);
  const poll = () => net.load(['gangwon'], center(1), center(1), 2600);
  for (const n of [1, 3, 4, 5]) {
    poll();
    await settle();
    now += 14999;
    poll();
    await settle();
    assert.equal(calls.length, n);
    assert.equal(changes, 0);
    now++;
  }
  poll();
  await settle();
  assert.equal(changes, 1);
  assert.equal(net.tiles.get('gangwon/1_1'), tile);
  assert.equal(timers.mock.callCount(), 0);
});

test('moving beyond retention drops pending slots, including a late same-key response', async () => {
  const requests = [];
  let changes = 0;
  const keys = Array.from({ length: 80 }, (_, i) => i + '_0');
  const net = createBusTiles(url => url.endsWith('index.json') ? keys
    : new Promise(resolve => requests.push(resolve)), () => changes++);
  const visit = i => net.load(['gyeongbuk'], center(i), center(0), 2600);
  for (let i = 0; i < keys.length; i++) {
    visit(i);
    visit(i);
    await settle();
    assert.ok(net.tiles.size <= 3);
  }
  visit(0);
  assert.equal(requests.length, 81);
  requests.pop()(tile);
  await settle();
  for (const resolve of requests.reverse()) resolve({ ...tile });
  await settle();
  assert.equal(changes, 1);
  assert.equal(net.tiles.size, 1);
  assert.equal(net.tiles.get('gyeongbuk/0_0'), tile);
});

test('an old response cannot delay or invalidate the new route plan', async () => {
  let release;
  const service = createBusService({ origin, get(url) {
    if (url === 'bus/coach/index.json') return { t: [], r: [], s: [] };
    if (url.endsWith('index.json')) return ['-1_56', '-7_56', '-8_56'];
    if (url.endsWith('t_-1_56.json')) return new Promise(resolve => { release = resolve; });
    return tile;
  } });
  service.load(center(-1), center(56));
  await settle();
  assert.equal(typeof release, 'function');
  service.load(-7 * TILE, center(56));
  await settle();
  assert.equal(service.ver, 1);
  assert.equal(service.ver, 1);
  release(tile);
  await settle();
  assert.equal(service.ver, 1);
});

test('batch nearby arrivals without waiting indefinitely for one slow request', async t => {
  let now = 0;
  t.mock.method(performance, 'now', () => now);
  const finish = [];
  const service = createBusService({ origin, get(url) {
    if (url === 'bus/coach/index.json') return { t: [], r: [], s: [] };
    if (url.endsWith('index.json')) return ['-1_56', '-2_56', '-1_57', '-2_57'];
    return new Promise(resolve => finish.push(resolve));
  } });
  service.load(-TILE, 57 * TILE);
  await settle();
  assert.equal(finish.length, 4);
  for (const resolve of finish.slice(0, 3)) {
    resolve(tile);
    await settle();
    assert.equal(service.ver, 0);
  }
  now += 250;
  assert.equal(service.ver, 1);
  finish[3](tile);
  await settle();
  assert.equal(service.ver, 2);
});

test('dense city service polls the indexed batch together and drops it on departure', async () => {
  const calls = [];
  const net = createBusTiles(url => {
    calls.push(url);
    if (url === 'bus/coach/index.json') return { t: ['0_0'], r: [], s: [] };
    if (url === 'bus/coach/t_0_0.json') return { s: [], w: [] };
    return url.endsWith('/index.json') ? ['0_0'] : tile;
  }, () => {});
  const poll = () => net.load(['seoul', 'coach'], center(0), center(0), 2600);
  poll();
  await settle();
  assert.deepEqual(calls, ['bus/seoul/index.json', 'bus/coach/index.json']);
  poll();
  await settle();
  assert.deepEqual(calls.slice(2), ['bus/seoul/t_0_0.json', 'bus/coach/t_0_0.json']);
  assert.equal(net.tiles.size, 2);
  poll();
  await settle();
  assert.equal(calls.length, 4);
  net.load(['jeju'], center(-1), center(56), 2600);
  await settle();
  assert.equal(net.tiles.size, 0);
  net.dispose();
});
