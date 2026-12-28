// node --test tests/regional-rail-links.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { makeLinks } from '../scripts/bake-regional-links.mjs';
import { appendStop } from '../public/app-ext/regional/access/plan.js';
import { clock, departures, destinations, timetable, trainStop, types, validate } from '../public/app-ext/regional/access/rail-data.js';

const file = path => new URL('../' + path, import.meta.url);
const read = path => JSON.parse(readFileSync(file(path)));
const source = read('data/transit/regional-trains.json');
const { stations } = read('public/data/regional-trains.json');
const { nearby } = read('public/app-ext/regional-index.json');
const pins = nearby.rail.flatMap(box => read('public/korea/regional-pages/' + box.at(-1) + '.json'));
const dir = 'public/korea/rail-links/';
const key = ([, x, z]) => x + '_' + z + '.json';
const excluded = ['청량리', '옥수', '상봉', '서울', '수서', '왕십리', '영등포', '용산'];
const stop = id => {
  const [name, x, z] = stations[id];
  return [name.endsWith('역') ? name : name + '역', x, z];
};

test('catalog and pages match the same 264 non-Seoul stations', t => {
  assert.deepEqual(types, source.types);
  assert.deepEqual(stations.map(r => r[0]), source.stations.map(r => r[0]));
  const expected = stations.map((_, i) => i).filter(i => !excluded.includes(stations[i][0])).map(stop);
  assert.equal(expected.length, 264);
  assert.deepEqual(pins.map(r => r.slice(0, 3)).sort(), expected.sort());
  assert.deepEqual(readdirSync(file(dir)).filter(s => s.endsWith('.json')).sort(), [...expected.map(key), 'direct.json'].sort());
  const baked = makeLinks(source, stations, pins);
  assert.equal(baked.size, expected.length);
  let max = 0;
  for (const origin of expected) {
    const bytes = readFileSync(file(dir + key(origin)));
    max = Math.max(max, bytes.length);
    assert.equal(bytes.toString().replaceAll('\r\n', '\n'), baked.get(key(origin)), origin[0]);
  }
  assert.ok(max <= 32768);
  t.diagnostic('largest page in bytes: ' + max);
});

// Derive service days independently of the baker's local IDs and arrays.
// Loop trains 1241 through 1246 return to their origin. These are not self journeys.
function callsFrom(id) {
  const calls = new Map();
  for (const [type, number, mask, , route] of source.trains) {
    for (const [index, [at, , departure]] of route.entries()) {
      if (at !== id) continue;
      for (const [target, arrival] of route.slice(index + 1)) {
        if (target === id || excluded.includes(stations[target][0])) continue;
        if (!calls.has(target)) calls.set(target, Array.from({ length: 7 }, () => []));
        for (const [day, list] of calls.get(target).entries()) {
          if (Math.floor(mask / (2 ** day)) % 2) list.push([type, number, departure, arrival]);
        }
      }
    }
  }
  return calls;
}

test('every service weekday, direct destination, train number, time and count', t => {
  let origins = 0, pairs = 0, active = 0, total = 0, nextDay = 0;
  for (const [id, [name]] of stations.entries()) {
    if (excluded.includes(name)) continue;
    const origin = stop(id);
    const page = validate(read(dir + key(origin)), [origin[0], '기차역', 'p', ...origin.slice(1)]);
    const calls = callsFrom(id);
    const ids = [...calls.keys()].sort((a, b) => {
      const A = stop(a)[0], B = stop(b)[0];
      return A === B ? a - b : A < B ? -1 : 1;
    });
    assert.deepEqual(page.places, ids.map(stop), name);
    origins++;
    pairs += ids.length;
    for (let day = 0; day < 7; day++) {
      const counts = [];
      for (const [local, target] of ids.entries()) {
        const expected = calls.get(target)[day];
        expected.sort((a, b) => a[2] - b[2] || a[1] - b[1]);
        assert.deepEqual(departures(page, day, local), expected, name + ' → ' + stations[target][0] + ' day ' + day);
        if (expected.length) counts.push([local, expected.length]);
        total += expected.length;
        nextDay += expected.filter(row => row[2] >= 1440).length;
      }
      assert.deepEqual(destinations(page, day), counts, name + ' day ' + day);
      active += counts.length;
    }
  }
  assert.equal(origins, 264);
  assert.ok(nextDay > 0);
  assert.deepEqual([0, 1439, 1440, 1499, 2879].map(clock), ['00:00', '23:59', '00:00 (+1)', '00:59 (+1)', '23:59 (+1)']);
  t.diagnostic(JSON.stringify({ origins, pairs, active, total, nextDay }));
});

const page = { v: 1, from: ['가역', 0, -1], places: [['나역', 1, 2], ['다역', 3, 4]], trips: [[65, 0, 17, 1420, 0, 1439, 1, 1450]] };
const anchor = trainStop(page.from);

test('station identity survives a district suffix on either selection', () => {
  const plain = trainStop(stop(stations.findIndex(([name]) => name === '아화')));
  const area = plain.slice();
  area[1] = '기차역, 경북 경주시';
  for (const a of [plain, area]) for (const b of [plain, area]) {
    assert.throws(() => appendStop([a], b), /Repeated stop/);
  }
  assert.equal(appendStop([plain], [plain[0], '버스 정류장', ...plain.slice(2)]).length, 2);
});

test('station, label, service, time, mask and local index validation', () => {
  assert.deepEqual(anchor, ['가역', '기차역', 'p', 0, -1]);
  assert.deepEqual(departures(page, 6, 1), [[0, 17, 1420, 1450]]);
  assert.deepEqual(destinations(page, 1), []);
  for (const bad of [
    { v: 2 }, { from: ['가역', 0, 1] }, { from: [...page.from, 2] }, { from: ['나역', 0, -1] },
    { places: null }, { places: Array.from({ length: 301 }, (_, i) => ['역' + i, i, 0]) },
    { places: [page.from, page.places[1]] }, { places: [['나역', 3, 4], page.places[1]] },
    { trips: null }, { trips: Array(641).fill(page.trips[0]) },
  ]) assert.throws(() => validate({ ...page, ...bad }, anchor));
  assert.throws(() => validate({ ...page, from: ['가역', .5, -1] }, ['가역', '기차역', 'p', .5, -1]));
  for (const place of [null, [], ['<b>', 1, 1], ['나\u202e', 1, 2], [' ', 1, 1], ['나', .5, 1], ['나', -450001, 0], ['다', 1, 510001]]) {
    assert.throws(() => validate({ ...page, places: [place, page.places[1]] }, anchor));
  }
  for (const [column, bad] of [[0, 0], [0, 128], [1, -1], [1, types.length], [2, 100000], [2, 5.5], [3, -1],
    [3, 2880], [4, 2], [4, -1], [5, 1419], [6, .5], [6, 0], [7, 1438], [7, 2880]]) {
    const trip = page.trips[0].slice();
    trip[column] = bad;
    assert.throws(() => validate({ ...page, trips: [trip] }, anchor));
  }
  for (const trips of [[null], [[]], [[1, 0, 1, 10, 0]], [[1, 0, 1, 10, 0, 30, 1]], [...page.trips, [1, 0, 1, 2, 0, 3]]]) {
    assert.throws(() => validate({ ...page, trips }, anchor));
  }
});

test('one bounded origin request, HTTP failures, corrupt bodies and cancellation', async t => {
  const original = globalThis.fetch;
  t.after(() => { globalThis.fetch = original; });
  const controller = new AbortController();
  const context = { signal: controller.signal, assetUrl: path => 'https://assets.invalid/' + path };
  let requests = 0;
  globalThis.fetch = async (url, { signal }) => {
    assert.equal(url, 'https://assets.invalid/korea/rail-links/0_-1.json');
    assert.equal(signal, context.signal);
    requests++;
    return Response.json(page);
  };
  assert.deepEqual(await timetable(anchor, context), page);
  assert.equal(requests, 1);
  for (const response of [new Response(null, { status: 404 }), new Response('{'), Response.json({ ...page, v: 0 }),
    new Response(JSON.stringify(page), { headers: { 'Content-Length': '32769' } }),
    new Response(JSON.stringify(page).padEnd(32769))]) {
    globalThis.fetch = async () => response;
    await assert.rejects(timetable(anchor, context));
  }
  // A late successful response from a transport that ignores the signal must not reopen the page.
  globalThis.fetch = async () => {
    controller.abort();
    return Response.json(page);
  };
  await assert.rejects(timetable(anchor, context), { name: 'AbortError' });
  globalThis.fetch = async () => { requests++; return Response.json(page); };
  await assert.rejects(timetable(anchor, context), { name: 'AbortError' });
  assert.equal(requests, 1);
});
