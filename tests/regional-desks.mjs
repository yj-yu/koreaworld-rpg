import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gzipSync } from 'node:zlib';
import { ceiling, source, validate, load } from '../public/journey/regional-pass/desks/register.js';
import { rank, filter, range, exact } from '../public/journey/regional-pass/desks/search.js';

const raw = readFileSync(source);
const data = validate(JSON.parse(raw));
const point = row => [row[1], 'Example', row[2] / 1e6, row[3] / 1e6];
const [first, second] = data.rows;
const stops = [point(first), point(second)];
const ranked = rank(data, stops, -1);

test('published locations, dates, hours and language flags match the official register', () => {
  const register = JSON.parse(readFileSync(new URL('../data/places/tourism-desks.json', import.meta.url)));
  const index = new Map(register.rows.map(row => [row.slice(0, 3).join('/'), row]));
  assert.ok(raw.length <= ceiling && gzipSync(raw).length <= 20000);
  assert.equal(data.rows.length, 525);
  assert.equal(data.districts.length, 170);
  assert.equal(data.rows.filter(row => data.districts[row[0]].endsWith('군')).length, 195);
  for (const [area, name, lat, lon, date, languages, summer, winter, daily] of data.rows) {
    assert.ok(!data.districts[area].startsWith('서울'));
    const prefix = [name, lat / 1e6, lon / 1e6];
    assert.deepEqual(index.get(prefix.join('/')), [...prefix, date, languages,
      data.hours[summer], data.hours[winter], Boolean(daily)]);
  }
});

test('whole route uses nearest stop while selected stop wins even on a long route', () => {
  assert.deepEqual(ranked.slice(0, 2).map(hit => [hit.distance, hit.at]), [[0, 0], [0, 1]]);
  const local = rank(data, stops, 1);
  assert.equal(local[0].row, second);
  assert.ok(local.every(hit => hit.at === 1));
  assert.ok(local.every((hit, i) => i === 0 || local[i - 1].distance <= hit.distance));
  assert.throws(() => rank(data, stops, 2));
});

test('seasonal hours use inclusive opening and exclusive closing and require an explicit report', () => {
  const options = { hours: [null, [540, 1020], [600, 1080]] };
  const item = { row: first.with(6, 1).with(7, 2) };
  const missing = { row: first.with(6, 0).with(7, 0) };
  const at = hours => filter(options, [item, missing], { hours });
  assert.deepEqual(at(1), [item]);
  assert.deepEqual(at(2), []);
  assert.deepEqual(at(3), []);
  assert.deepEqual(at(4), [item]);
});

test('route card joins require a match by name, kind and both coordinates', () => {
  const row = ['district', 'info', first[1], first[2] / 1e6, first[3] / 1e6];
  assert.equal(exact(ranked, { row }).row, first);
  for (const [i, value] of [[1, 'library'], [2, 'Other'], [3, 0], [4, 0]]) {
    assert.ok(!exact(ranked, { row: row.with(i, value) }));
  }
});

test('positive filters exclude unknown or negative reports and preserve proximity order', () => {
  for (let language = 0; language < 3; language++) {
    const matches = filter(data, ranked, { language, allYear: true });
    assert.ok(matches.length > 0);
    assert.deepEqual(matches, ranked.filter(h => h.row[5][language] === 'Y' && h.row[8]));
  }
  const district = data.districts[first[0]];
  assert.equal(filter(data, ranked, { query: district.replaceAll(' ', '') })[0].row, first);
  const translated = value => value === first[1] ? 'River kiosk' : value;
  assert.equal(filter(data, ranked, { query: 'River-KIOSK' }, translated).length, 1);
  assert.equal(range([0, 1439]), '00:00 ~ 23:59');
  assert.equal(range(null, 'unknown'), 'unknown');
});

test('reject corrupt pages, unsafe names and out of bounds references', () => {
  const invalid = rows => assert.throws(() => validate({ ...data, rows }));
  invalid([first, first]);
  for (const [i, v] of [[0, -1], [1, '<안내소>'], [1, '안내소\n'], [2, 30], [3, 1.5],
    [4, '2024-02-31'], [5, 'yy?'], [6, 500], [7, -1], [8, 2]]) invalid([first.with(i, v)]);
  for (const pair of [[123, 45], [120, 120], [600, 1440], [0, null]]) {
    assert.throws(() => validate({ ...data, hours: data.hours.with(1, pair) }));
  }
});

test('bounded read enforces decoded size even without a length header and respects cancellation', async t => {
  let response;
  const controller = new AbortController();
  const read = () => load(controller.signal);
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, source);
    assert.equal(options.signal, controller.signal);
    return response;
  });
  for (response of [new Response(null, { status: 404 }), new Response(raw, { status: 206 }),
    new Response(raw, { headers: { 'content-length': ceiling + 1 } }), new Response(new Uint8Array(ceiling + 1)),
    new Response(Uint8Array.of(255)), new Response('{}')]) await assert.rejects(read());
  response = new Response(raw);
  assert.deepEqual(await read(), data);
  controller.abort();
  response = new Response(raw);
  await assert.rejects(read(), { name:'AbortError' });
});
