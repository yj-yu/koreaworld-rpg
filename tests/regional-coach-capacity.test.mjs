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

  const full = await linkGuide('linkleg', '2', trip.access, context);
  const reopened = await linkGuide('linkpair', '0', full.access, context);
  assert.match(reopened.head, /구리.*이미 승하차 위치가 포함된 구간입니다/);
  assert.doesNotMatch(reopened.head, /linkadd:/);
});

test('A full Pyeongtaek to Incheon Airport itinerary keeps A8834 alongside shorter 8822', () => {
  const from = id('평택'), to = id('인천공항1터미널'), rows = board(from);
  const stops = [
    ['청주국제공항', '시외버스, 추정 위치', 'p', 45700, 93512],
    ['수원', '시외버스, 추정 위치', 'p', 3626, 34992],
    ['평택', '공항버스, 추정 위치', 'p', 9715, 63905],
    ['인천공항1터미널', '공항버스, 추정 위치', 'p', -46413, 13036],
    ['성남', '시외버스, 추정 위치', 'p', 13140, 17093]
  ];
  const list = () => legServices(data, rows, from, to, stops, 2);
  const options = list();
  assert.deepEqual(options.map(o => o.row[1]), ['8822', 'A8834']);
  assert.deepEqual(insertRide(stops, 2, ridePoints(data, from, options[1])), stops);
  stops[2][3]++;
  assert.deepEqual(list(), [options[0]], 'a full itinerary must reuse both kerbs');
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

test('Sacheon Airport keeps the exact pair of kerbs even when the itinerary is full', () => {
  const from = id('사천'), to = id('사천공항'), rows = board(from);
  const stops = [
    ['사천', '시외버스, 추정 위치', 'p', 98662, 275996],
    ['사천공항', '시외버스, 추정 위치', 'p', 97932, 274505],
    ['진주', '', 'p', 98008, 263497], ['앞', '', 'p', 0, 0], ['뒤', '', 'p', 100, 100]
  ];
  for (const length of [2, 4, 5]) {
    const trip = stops.slice(0, length);
    const options = legServices(data, rows, from, to, trip, 0);
    assert.equal(options.length, 1);
    const points = ridePoints(data, from, options[0]);
    assert.deepEqual(points, trip.slice(0, 2));
    assert.deepEqual(insertRide(trip, 0, points), trip);
  }
  stops[1][3]++;
  assert.equal(legServices(data, rows, from, to, stops, 0)[0].row[2], 98659);
});


test('Cheongju and Gimhae airport searches keep a boardable regional coach ride', async t => {
  t.mock.method(globalThis, 'fetch', async url => new Response(readFileSync(url)));
  const context = { signal: new AbortController().signal, enN: s => s };
  for (const [airport, destination] of [
    ['청주국제공항', '청주고속버스터미널'],
    ['김해국제공항', '동대구']
  ]) {
    const a = data.places[id(airport)], b = data.places[id(destination)];
    const stops = [
      [a[0], '시외버스, 추정 위치', 'p', a[1], a[2]],
      [b[0], '시외버스, 추정 위치', 'p', b[1], b[2]]
    ];
    const found = await linkGuide('linkleg', '0', { stops }, context);
    assert.ok(found.access.results.length, airport + ' search result');
    const pair = await linkGuide('linkpair', '0', found.access, context);
    assert.ok(pair.access.services.length, airport + ' boardable service');
    const saved = await linkGuide('linkadd', '0', pair.access, context);
    assert.ok(saved.access.stops.length > stops.length, airport + ' boarding pins');
    assert.equal(saved.access.stops[0][0], airport);
    assert.equal(saved.access.stops.at(-1)[0], destination);
  }
});
