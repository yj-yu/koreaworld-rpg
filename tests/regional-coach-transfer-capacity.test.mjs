import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { changeDetails, directory, transferPins } from '../public/app-ext/regional/access/coach-data.js';
import { linkGuide } from '../public/app-ext/regional/access/link-guide.js';

const data = directory(JSON.parse(readFileSync('public/korea/coach-links/index.json')));
const id = name => data.places.findIndex(place => place[0] === name);
const route = { from: id('주문진'), via: id('고양'), to: id('포천') };
const stops = [
  ['주문진', '시외버스, 추정 위치', 'p', 162988, -35351],
  ['포천', '시외버스, 추정 위치', 'p', 19908, -36714],
  ['의정부', '', 'p', 6799, -19800]
];
const context = { signal: new AbortController().signal, enN: s => s };

test('Jumunjin to Pocheon reuses both endpoints while keeping both Goyang kerbs', async t => {
  const reads = t.mock.method(globalThis, 'fetch', async url => new Response(readFileSync(url)));
  const original = await changeDetails(data, route, context);
  const before = reads.mock.callCount();
  const state = { data, stops, changes: [route], leg: 0 };
  const preview = await linkGuide('linkvia', '0', state, context);
  const { detail } = preview.access;
  assert.equal(original.first.row[2], 163001);
  assert.equal(detail.first.row[2], stops[0][3]);
  assert.equal(detail.gap, original.gap);
  assert.ok(detail.gap > 0);
  assert.match(preview.head, /linkride/);
  const trip = await linkGuide('linkride', '', preview.access, context);
  const pins = trip.access.stops;
  assert.equal(pins.length, 5);
  assert.deepEqual([pins[0], ...pins.slice(3)], stops);
  assert.deepEqual(pins[1].slice(3), detail.first.row[4][detail.first.at].slice(1));
  assert.deepEqual(pins[2].slice(3), detail.second.row.slice(2, 4));
  assert.equal(reads.mock.callCount(), before * 2, 'no additional board requests');
});

test('keep the original example when it fits or no complete pair fits', async t => {
  t.mock.method(globalThis, 'fetch', async url => new Response(readFileSync(url)));
  const original = await changeDetails(data, route, context);
  const shifted = structuredClone(stops);
  shifted[0][3]++;
  const full = [...stops, ['A', '', 'p', 1, 2], ['B', '', 'p', 3, 4]];
  for (const list of [stops.slice(0, 2), shifted, full]) {
    assert.deepEqual(await changeDetails(data, route, context, list, 0), original);
  }
  const { middle } = transferPins(data, route, original, stops, 0);
  const repeat = [middle[0], ...stops.slice(0, 2)];
  const board = await linkGuide('linkvia', '0', { data, stops: repeat, leg: 1, changes: [route] }, context);
  assert.doesNotMatch(board.head, /linkride/);
});
