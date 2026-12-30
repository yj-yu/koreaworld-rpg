import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { labels, toRow } from '../public/app-ext/regional/guide.js';
import { accessGuide } from '../public/app-ext/regional/access/guide.js';
import { nearby } from '../public/app-ext/regional/access/nearby.js';
import { appendStop, candidates, MAX_STOPS, measure, units } from '../public/app-ext/regional/access/plan.js';
import { MAX_PAGES } from '../public/app-ext/regional/indexing.js';

const row = (name, x, z, label = '학교') => [name, label, 'p', x, z];
const origin = row('도서관', 10, 10);
const detour = row('공원', 310, 410);
const harbour = row('항구', 310, 910);
const initial = { head: '<nav>Results</nav>', rows: [origin, detour] };
const settings = () => ({
  labels, pos: { x: 0, z: 0 }, enN: text => text,
  signal: new AbortController().signal
});
const act = (verb, previous, context = settings()) =>
  accessGuide('access:' + verb, { ...context, previous });

function serve(t, handler) {
  const before = globalThis.fetch;
  const calls = [];
  t.after(() => { globalThis.fetch = before; });
  globalThis.fetch = async (url, options) => {
    calls.push(url.pathname);
    return handler(url, options);
  };
  return calls;
}

const hash = '1'.repeat(20);
const catalog = {
  version: 1,
  nearby: { bus: [[0, 0, 50000, 50000, hash]] },
  sources: { bus: 'busStops' }
};
const decoded = [
  ['항구', 310, 410, 'bus'],
  ['마을', 10, 2010, 'bus'],
  ['학교', 10, 2011, 'bus'],
  ['터미널', 10, 15010, 'bus'],
  ['먼 섬', 10, 40010, 'bus']
];
const fake = url => Response.json(url.pathname.endsWith('regional-index.json') ? catalog : decoded);

test('an itinerary sums legs in visit order and leaves search rows untouched', () => {
  const stops = appendStop([origin, detour], harbour);
  assert.deepEqual(measure(stops), { legs: [500, 500], sum: 1000 });
  assert.deepEqual(measure([]), { legs: [], sum: 0 });
  assert.equal(units(999), '999 m');
  assert.equal(units(1000), '1.0 km');
  assert.throws(() => units(-1));
  stops[2][0] = 'changed';
  assert.equal(harbour[0], '항구');
  assert.throws(() => appendStop([origin], row('도 서관', 11, 11)), /Repeated/);
  assert.equal(appendStop([origin], row('도서관', 310, 10)).length, 2);
  assert.throws(() => appendStop(Array(MAX_STOPS).fill(origin), harbour), /limit|many/);
});

test('nearby selections preserve homonyms, exact radius and distinct kinds at one position', () => {
  const matches = [
    origin, row('도서관', 10, 10, '버스 정류장'), row('도 서관', 10, 11, '버스 정류장'),
    detour, row('공원', 10, 2010), row('공원', 10, 2011)
  ];
  assert.deepEqual(candidates([origin], matches, 2000).map(entry => entry.distance), [0, 500, 2000]);
  assert.throws(() => candidates([], matches, 2000), /Invalid/);
  assert.throws(() => candidates([origin], matches, Infinity), /Invalid/);
});

test('no lookup on choose or on local edits, bounded fetch on demand, no stale plan chains', async t => {
  const calls = serve(t, fake);
  const choose = await act('choose', initial);
  const start = await act('start:0', choose);
  const menu = await act('types', start);
  assert.equal(calls.length, 0);
  assert.equal(menu.rows.length, 0);
  const stops = await act('find:bus', menu);
  assert.equal(calls.length, 2);
  assert.equal(stops.access.options.length, 2);
  assert.match(stops.head, /500 m/);
  const medium = await act('radius:10000', stops);
  const wide = await act('radius:30000', medium);
  assert.equal(medium.access.options.length, 3);
  assert.equal(wide.access.options.length, 4);
  assert.doesNotMatch(wide.head, /먼 섬/);
  const plan = await act('add:0', wide);
  assert.deepEqual(plan.rows, [origin, row('항구', 310, 410, '버스 정류장, 추정 위치')]);
  assert.deepEqual(Object.keys(plan.access).sort(), ['base', 'stops']);
  assert.deepEqual((await act('undo', plan)).rows, [origin]);
  assert.deepEqual(await act('results', plan), initial);
  assert.deepEqual(await act('back', choose), initial);
  assert.equal(calls.length, 2);
});

test('invalid controls and tampered names are rejected before any network request', async t => {
  const calls = serve(t, fake);
  const bad = { head: '', rows: [row('<img>', 20, -1)] };
  await assert.rejects(act('choose', bad), /Invalid stop/);
  const choose = await act('choose', initial);
  for (const key of ['-1', '01', '2', '0:0', 'constructor']) {
    await assert.rejects(act('start:' + key, choose));
  }
  const first = await act('start:1', choose);
  await assert.rejects(act('find:__proto__', first));
  await assert.rejects(act('add:0', first));
  assert.equal(calls.length, 0);
});

test('an empty outer radius downloads only the index', async t => {
  const calls = serve(t, fake);
  const match = await nearby(row('섬', -50000, -10000), 'bus', settings());
  assert.deepEqual(match, { rows: [], partial: false, count: 0 });
  assert.equal(calls.length, 1);
});

test('late replies after exit are discarded, even when fetch ignores abort', async t => {
  const controller = new AbortController();
  const calls = serve(t, url => {
    controller.abort();
    return fake(url);
  });
  const start = await act('start:0', await act('choose', initial));
  await assert.rejects(act('find:bus', start, { ...settings(), signal: controller.signal }), { name: 'AbortError' });
  assert.equal(calls.length, 1);
});

test('a failed page allows retry from the same remote anchor', async t => {
  let unavailable = true;
  serve(t, url => unavailable && url.pathname.includes('regional-pages') ? new Response('', { status: 503 }) : fake(url));
  const first = await act('start:1', await act('choose', initial));
  const error = await act('find:bus', first);
  assert.match(error.head, /access:retry/);
  assert.deepEqual((await act('back', error)).rows, [detour]);
  unavailable = false;
  const ready = await act('retry', error);
  assert.equal(ready.access.options[0].distance, 0);
});

test('real island museum uses surrounding island stops even when the player is in Seoul', async t => {
  const calls = serve(t, url => new Response(readFileSync(url)));
  const { items } = JSON.parse(readFileSync(new URL('../data/places/wikidata-culture.json', import.meta.url)));
  const [, name, lon, lat] = items.find(item => item[1] === '독도박물관');
  const museum = row(name, (lon - 126.978) * 88237.38064104556, (37.5665 - lat) * 110950, '박물관');
  const start = await act('start:0', await act('choose', { head: '', rows: [museum] }));
  const matches = await act('find:bus', start);
  assert.ok(matches.access.options.length > 0);
  assert.ok(matches.access.options.every(o => o.row[3] > 300000 && o.distance <= 2000));
  assert.ok(calls.length <= 1 + MAX_PAGES);
});

test('a valid optional area label survives lookup, itinerary and ordinary search formatting', async t => {
  const areas = ['울릉군', '<b>'];
  const raw = ['항구', 310, 410, 'bus', 0];
  const expected = row('항구', 310, 410, '버스 정류장, 울릉군, 추정 위치');
  assert.deepEqual(toRow(raw, catalog.sources, areas), expected);
  for (const bad of [1, -1, '0', null, 'constructor']) {
    const result = toRow([...raw.slice(0, 4), bad], catalog.sources, areas);
    assert.equal(result[1], '버스 정류장, 추정 위치');
  }
  serve(t, url => Response.json(url.pathname.endsWith('regional-index.json') ? { ...catalog, areas } : [raw]));
  const first = await act('start:0', await act('choose', initial));
  const plan = await act('add:0', await act('find:bus', first));
  assert.deepEqual(plan.rows[1], expected);
});
