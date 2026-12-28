import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { legServices, linkGuide } from '../public/app-ext/regional/access/link-guide.js';
import { checkRoutes, directory, ridePoints } from '../public/app-ext/regional/access/coach-data.js';
import { insertRide } from '../public/app-ext/regional/access/link-pairs.js';

const read = key => JSON.parse(readFileSync('public/korea/coach-links/' + key + '.json'));
const data = directory(read('index'));
const id = name => data.places.findIndex(p => p[0] === name);
function board(from) {
  const [start, hash] = data.pages.findLast(([first]) => first <= from);
  return checkRoutes(data, from, read(hash)[from - start]);
}

test('Gangneung to Uijeongbu keeps the shortest route and the real arrival via Guri', async t => {
  const stops = [
    ['평창역', '기차역', 'p', 128085, 499], ['강릉역', '기차역', 'p', 169530, -21957],
    ['의정부', '시외버스, 추정 위치', 'p', 6799, -19800], ['목포역', '기차역', 'p', -52122, 307908]
  ];
  let reads = 0;
  t.mock.method(globalThis, 'fetch', async url => {
    reads++;
    return new Response(readFileSync(url));
  });
  const context = { signal: new AbortController().signal, enN: s => s };
  const leg = await linkGuide('linkleg', '1', { stops }, context);
  const detail = await linkGuide('linkpair', '0', leg.access, context);
  const [shortest, reuse] = detail.access.services;
  assert.equal(shortest.at, 0);
  assert.deepEqual(shortest.row[4][0], [id('의정부'), 6776, -19790]);
  assert.deepEqual(reuse.row[4].slice(0, reuse.at + 1),
    [[id('구리'), 14542, -3923], [id('의정부'), 6799, -19800]]);
  assert.match(detail.head, /중간 정류장.*구리.*linkadd:1/);
  assert.doesNotMatch(detail.head, /linkadd:0/);
  const trip = await linkGuide('linkadd', '1', detail.access, context);
  assert.deepEqual(trip.access.stops, [...stops.slice(0, 2),
    ['강릉', '시외버스, 추정 위치', 'p', 167746, -20907], ...stops.slice(2)]);
  assert.equal(reads, 3);
});

test('Jumunjin boarding can reuse the exact kerb without confusing adjacent stops', () => {
  const from = id('주문진'), to = id('고양'), rows = board(from);
  const stops = [
    ['앞', '', 'p', 0, 0], ['주문진', '고속버스, 추정 위치', 'p', 162988, -35351],
    ['근처', '', 'p', -16380, -8549], ['뒤', '', 'p', 1000, 1000]
  ];
  const list = pins => legServices(data, rows, from, to, pins, 1);
  const choices = list(stops);
  assert.equal(choices.length, 2);
  assert.deepEqual(choices.map(o => o.row[2]), [163001, 162988]);
  const points = ridePoints(data, from, choices[1]);
  assert.equal(insertRide(stops, 1, points).length, 5);
  const normal = [choices[0]];
  assert.deepEqual(list(stops.slice(0, 3)), normal);
  assert.deepEqual(list([...stops, points[1]]), normal);
  assert.deepEqual(list([points[1], ...stops.slice(1)]), normal, 'no repeated arrival');
  stops[1][3]++;
  assert.deepEqual(list(stops), normal, 'a one-metre mismatch still needs two slots');
});
