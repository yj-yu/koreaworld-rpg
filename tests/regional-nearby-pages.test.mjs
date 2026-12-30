import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { accessGuide } from '../public/app-ext/regional/access/guide.js';
import { labels } from '../public/app-ext/regional/place.js';
import { nearby, nextNearby } from '../public/app-ext/regional/access/nearby.js';
import { MAX_PAGES } from '../public/app-ext/regional/indexing.js';

const origin = ['읍면 안내판', '', 'p', 0, 0];
const begin = { access: { base: { head: '', rows: [origin] }, stops: [origin] } };
const act = (key, previous, signal = new AbortController().signal) =>
  accessGuide('access:' + key, { labels, signal, previous, enN: text => text });

function fixture(t, pages) {
  const hash = i => String(i).padStart(20, '0');
  const bus = pages.map((rows, i) => {
    const xs = rows.map(r => r[1]);
    return [Math.min(...xs), 0, Math.max(...xs), 0, hash(i)];
  });
  const index = { version: 1, nearby: { bus }, sources: { bus: 'busStops' } };
  const reads = [];
  t.mock.method(globalThis, 'fetch', async url => {
    reads.push(url.pathname);
    if (url.pathname.endsWith('regional-index.json')) return Response.json(index);
    return Response.json(pages[+url.pathname.split('/').at(-1).slice(0, 20)]);
  });
  return reads;
}

const names = result => result.access.options.map(o => o.row[0]);
const row = (name, x) => [name, x, 0, 'bus'];

test('tied stops across overlapping leaves can be visited once and paged back', async t => {
  const pages = Array.from({ length: 7 }, (_, i) =>
    Array.from({ length: 17 }, (_, j) => row('정류장' + i + '-' + j, j % 2 ? -30 : 30)));
  const reads = fixture(t, pages);
  let result = await act('find:bus', begin);
  const batches = [];
  for (;;) {
    assert.ok(reads.length <= MAX_PAGES + (batches.length ? 0 : 1));
    assert.equal(reads.filter(url => url.endsWith('regional-index.json')).length, batches.length ? 0 : 1);
    assert.ok(result.access.options.length <= 14);
    assert.ok(batches.length < 15);
    batches.push(names(result));
    if (!result.access.next) break;
    assert.match(result.head, /access:nearpage:next/);
    reads.length = 0;
    result = await act('nearpage:next', result);
  }
  assert.deepEqual(batches.flat(), pages.flat().map(r => r[0]));
  assert.ok(JSON.stringify(result.access.past).length < 1000);
  assert.ok(!JSON.stringify(result.access.past).includes('정류장'));
  assert.equal((await act('add:0', result)).rows[1][0], names(result)[0]);
  await assert.rejects(act('nearpage:next', result));
  reads.length = 0;
  for (const batch of batches.slice(0, -1).reverse()) {
    assert.match(result.head, /access:nearpage:prev/);
    result = await act('nearpage:prev', result);
    assert.deepEqual(names(result), batch);
  }
  assert.ok(!reads.some(url => url.endsWith('regional-index.json')));
  assert.equal((await act('back', result)).access.result, undefined);
  await assert.rejects(act('nearpage:prev', result));
});

test('a larger radius reveals more without another read, including the exact boundary', async t => {
  const reads = fixture(t, [
    [...Array.from({ length: 14 }, (_, i) => row('마을' + i, i)), row('병원', 10000)],
    [row('종점', 30000)], [row('먼곳', 30001)]
  ]);
  const small = await act('find:bus', begin);
  assert.equal(small.access.next, undefined);
  const medium = await act('radius:10000', small);
  assert.equal(reads.length, 2);
  assert.ok(medium.access.next);
  const second = await act('nearpage:next', medium);
  assert.deepEqual(names(second), ['병원']);
  assert.equal(second.access.next, undefined);
  const wide = await act('radius:30000', second);
  assert.deepEqual(names(wide), ['병원', '종점']);
  assert.equal(wide.access.next, undefined);
  const cancelled = new AbortController();
  cancelled.abort();
  await assert.rejects(act('nearpage:prev', wide, cancelled.signal), { name: 'AbortError' });
  assert.deepEqual(names(await act('nearpage:prev', wide)), names(small));
});

test('an unread leaf can contain the entire in-radius result', async t => {
  fixture(t, [
    [row('북서', -4000), row('동쪽', 3000)], [row('서남', -3800), row('동남', 3100)],
    [row('서쪽', -3300), row('북동', 4500)], [row('나루', 1900)]
  ]);
  const first = await act('find:bus', begin);
  assert.deepEqual(names(first), []);
  const second = await act('nearpage:next', first);
  assert.deepEqual(names(second), ['나루']);
  assert.deepEqual(names(await act('nearpage:prev', second)), []);
});

test('a wide leaf preserves the radius boundary but drops distant stops before paging', async t => {
  const pages = [[row('경계', 2000), row('바로 밖', 2001), ['대각선', 1500, 1500, 'bus'],
    ...Array.from({ length: 25 }, (_, i) => row('먼 곳' + i, 40000 + i))]];
  const reads = fixture(t, pages);
  const context = { labels, signal: new AbortController().signal };
  const landing = await nearby(origin, 'bus', context, undefined, 2000);
  assert.deepEqual(landing.rows.map(r => r[0]), ['경계']);
  assert.equal(landing.next, undefined);
  assert.equal(landing.hidden, undefined);
  assert.equal(reads.length, 2);
  const land = await nearby(origin, 'bus', context);
  assert.deepEqual(land.rows.map(r => r[0]), ['경계', '바로 밖', '대각선']);
});

test('real stations expose all bus pins within 2 km under the three-leaf cap', async t => {
  const read = file => JSON.parse(readFileSync('public/' + file + '.json'));
  const catalog = read('app-ext/regional-index');
  const rows = kind => catalog.nearby[kind].flatMap(box => read('korea/regional-pages/' + box.at(-1)));
  const buses = rows('bus');
  const data = new Map();
  t.mock.method(globalThis, 'fetch', async url => {
    if (url.pathname.includes('/regional-pages/')) reads++;
    if (!data.has(url.href)) data.set(url.href, readFileSync(url));
    return new Response(data.get(url.href));
  });
  const signal = new AbortController().signal;
  let more = 0, reads = 0, logical = 0;
  for (const [name, x, z] of rows('rail')) {
    const expected = buses.filter(r => (r[1] - x) ** 2 + (r[2] - z) ** 2 <= 2000 ** 2)
      .map(r => JSON.stringify([r[0], r[1], r[2]])).sort();
    const hits = [];
    let current, scope, turns = 0;
    do {
      const page = await nearby([name, '', 'p', x, z], 'bus', { labels, signal }, current, undefined, scope);
      scope = page.scope;
      logical += page.count;
      assert.ok(page.count <= MAX_PAGES && page.rows.length <= 14);
      for (const [n, , , a, b] of page.rows) {
        if (Math.hypot(a - x, b - z) <= 2000) hits.push(JSON.stringify([n, a, b]));
      }
      if (!turns && hits.length < expected.length) more++;
      current = nextNearby(page, 2000);
      assert.ok(++turns < 100);
    } while (current);
    assert.deepEqual(hits.sort(), expected, name);
  }
  assert.ok(more > 100);
  assert.ok(reads < logical, 'Overlapping windows reuse the preceding response bytes');
});

test('nearby bytes stay private to one search and one asset host', async t => {
  const rows = Array.from({ length: 30 }, (_, i) => row('Stop ' + i, i));
  const box = [0, 0, 29, 0, 'a'.repeat(20)];
  const index = { version: 1, nearby: { bus: [box] }, sources: { bus: 'busStops' } };
  const controller = new AbortController();
  let hits = 0;
  t.mock.method(globalThis, 'fetch', async url => {
    if (String(url).endsWith('regional-index.json')) return Response.json(index);
    hits++;
    if (hits === 2) return Response.json([['bad']]);
    return Response.json(rows);
  });
  const request = (host, previous) => nearby(origin, 'bus', {
    labels, signal: controller.signal, assetUrl: path => host + path
  }, previous?.next, undefined, previous?.scope);
  const first = await request('/one/');
  const second = await request('/one/', first);
  assert.equal(second.rows[0][0], 'Stop 14');
  assert.equal(hits, 1);
  await assert.rejects(request('/two/', first), /Invalid regional destination/);
  assert.deepEqual((await request('/one/', first)).rows, second.rows);
  assert.equal(hits, 2);
  await request('/two/', first);
  assert.equal(hits, 3);
  await request('/two/');
  assert.equal(hits, 4);
  controller.abort();
  await assert.rejects(request('/two/', first), { name: 'AbortError' });
  assert.equal(hits, 4);
});
