import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { automatic } from '../public/app-ext/regional/access/local-hubs.js';
import { findLocal } from '../public/app-ext/regional/access/local-search.js';
import { walkingHints } from '../scripts/regional-bus-guide/walk-hubs.mjs';
import { clearGap } from '../scripts/regional-bus-guide/walk-clearance.mjs';

const weekday = [360, 1200, 3], closed = [0, 0, 0];
const stop = (x, i, name = 'Terminal') => ({ x, z: 0, i, name });
const left = { no: '12', wd: weekday, sat: closed, stops: [stop(1, 0, 'Origin'), stop(9500, 1)] };
const right = { no: '23', wd: weekday, stops: [stop(9600, 0), stop(18300, 1, 'End')] };

function search(first = left, second = right, hints = new Map(), clear = () => true) {
  const walks = new Map();
  walkingHints([first, second], hints, walks, clear);
  return walks;
}

test('opposite bay hints require a shared day, distinct lines, matching names and consecutive calls', () => {
  assert.equal(search().get(0).get(256).gap, 100);
  assert.equal(search().has(256), false);
  assert.equal(search(left, { ...right, no: '12' }).size, 0);
  assert.equal(search(left, { ...right, wd: closed, sat: weekday }).size, 0);
  assert.equal(search({ ...left, sun: weekday }, { ...right, wd: closed, sat: weekday }).size, 1);
  assert.equal(search({ ...left, stops: [left.stops[0], stop(9500, 2)] }).size, 0);
  assert.equal(search({ ...left, stops: [left.stops[0], stop(9500, 1, 'Market')] }).size, 0);
  assert.equal(search({ ...left, stops: [left.stops[0], stop(9499, 1)] }).size, 0);
  assert.equal(search(left, right, new Map([[0, new Set([256])]])).size, 0);
  assert.equal(search(left, right, undefined, () => false).size, 0);
});

test('cannot use a call on the return trip from an outbound stop', () => {
  const turn = { ...left, turn: 1, stops: [left.stops[0], stop(9100, 1, 'Turn'), stop(9500, 2)] };
  const walks = search(turn);
  assert.equal(walks.has(0), false);
  assert.equal(walks.get(128).get(256).gap, 100);
  assert.equal(search(left, { ...right, turn: 1, stops: [stop(9600, 0), stop(9800, 1, 'Turn'), stop(18300, 2)] }).get(0).has(256), false);
});

test('screen the whole gap for water, wetland, missing cover, rail and barriers in adjacent tiles', () => {
  const a = stop(-12, 0), b = stop(12, 0);
  const land = () => [0], none = () => false, empty = () => [];
  for (const cover of [10, 13, 255]) {
    assert.equal(clearGap(a, b, x => [0, x === 0 ? cover : 0], none, empty), false);
  }
  assert.equal(clearGap(a, b, land, x => x === 0, empty), false);
  const wall = { x: 0, z: 0, r: 15, wide: 0.3, points: [[0, -14], [0, 14]] };
  assert.equal(clearGap(a, b, land, none, x => x === 0 ? [wall] : []), false);
  assert.equal(clearGap(a, b, land, none, () => [{ ...wall, points: [[0, 4], [0, 14]] }]), true);
});

test('rural corridors without a direct ride resolve on one hint page and one two-leg search', async t => {
  let pages, reads;
  t.mock.method(globalThis, 'fetch', async url => {
    if (url.pathname.includes('/bus-hubs/')) pages++;
    reads++;
    return new Response(readFileSync(url));
  });
  const context = { signal: new AbortController().signal };
  for (const [x, z, u, v, first, second] of [
    [-63899, 470251, -22666, 475529, '761-3', '500'],
    [19862, 88269, -8190, 88982, '320', '430'],
    [95108, 119557, 79815, 102163, '313', '840'],
    [87836, 251103, 86440, 231872, '65', '57'],
    [-27962, 308362, -74021, 275380, '영암터미널 방면', '3004']
  ]) {
    const a = ['A', '', 'p', x, z], b = ['B', '', 'p', u, v];
    assert.equal((await findLocal(a, b, context)).rides.length, 0);
    pages = reads = 0;
    const { pairs } = await automatic(a, b, context);
    assert.equal(pages, 1);
    assert.ok(reads <= 10);
    const pair = pairs[0];
    assert.deepEqual([pair.first.no, pair.second.no], [first, second]);
    assert.equal(pair.first.to[0], pair.second.from[0]);
    assert.ok(pair.gap > 0 && pair.gap <= 100);
    assert.deepEqual(pair.days, [true, true, true]);
    assert.ok(clearGap({ x: pair.first.to[3], z: pair.first.to[4] }, { x: pair.second.from[3], z: pair.second.from[4] }));
  }
});
