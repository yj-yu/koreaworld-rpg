import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { regionalGuide, toRow } from '../public/app-ext/regional/guide.js';
import { MAX_PAGES } from '../public/app-ext/regional/indexing.js';
import { lookup } from '../public/app-ext/regional/lookup.js';
import { districtSearch, serviceAreas } from '../public/app-ext/regional/district/query.js';

const read = file => JSON.parse(readFileSync(new URL('../public/' + file, import.meta.url)));
const index = read('app-ext/regional-index.json');
const page = hash => read('korea/regional-pages/' + hash + '.json');

function session(t, query, catalog = index, load = page) {
  const options = {
    query, pos: { x: 0, z: 0 }, signal: new AbortController().signal,
    assetUrl: path => 'https://assets.example/' + path
  };
  const directories = new Set(catalog.districts.map(d => d[2]));
  let reads;
  t.mock.method(globalThis, 'fetch', async url => {
    if (String(url).endsWith('/regional-index.json')) {
      reads.catalog++;
      return Response.json(catalog);
    }
    const match = /^https:\/\/assets\.example\/korea\/regional-pages\/([0-9a-f]{20})\.json$/.exec(url);
    assert.ok(match, String(url));
    const hash = match[1];
    if (directories.has(hash)) reads.directories.push(hash);
    else reads.data.push(hash);
    return Response.json(load(hash));
  });
  async function turn(action) {
    reads = { catalog: 0, directories: [], data: [] };
    const result = await regionalGuide(action, options);
    if (/:(next|prev)$/.test(action)) {
      assert.equal(reads.catalog, 0);
      assert.equal(reads.directories.length, 0);
      assert.equal(result.pager.service, options.previous.pager.service);
      assert.deepEqual(Object.keys(result.pager.service.index).sort(), ['areas', 'sources']);
    }
    assert.ok(reads.catalog <= 1);
    assert.ok(reads.directories.length <= 1);
    assert.ok(reads.data.length <= MAX_PAGES);
    assert.equal(reads.data.length, new Set(reads.data).size);
    assert.ok(result.rows.length <= 14);
    options.previous = result;
    return result;
  }
  return { options, turn };
}

const has = (result, action) => result.head.includes('data-region="' + action + '"');

test('equal distances keep source order through multiple three-leaf windows and back', async t => {
  const hash = i => String(i).padStart(20, '0');
  const leaves = Array.from({ length: 5 }, (_, i) => [-10, 0, 10, 0, hash(i)]);
  const pages = new Map(), expected = [];
  leaves.forEach((box, i) => {
    const rows = Array.from({ length: 17 }, (_, j) =>
      ['마을' + i + '-' + j, j % 2 ? -10 : 10, 0, 'bus', 1]);
    expected.push(...rows.map(r => r[0]));
    rows.splice(2, 0, ['인접 군', 0, 0, 'bus', 2]);
    pages.set(box[4], rows);
  });
  pages.set(hash(9), [[1, expected.length, [['bus', expected.length, leaves.map((_, i) => i)]]]]);
  const catalog = {
    version: 1, areas: ['', '강원 평창군', '강원 정선군'],
    districts: [['강원', expected.length, hash(9)]], sources: { bus: 'busStops' },
    nearby: { bus: leaves }
  };
  const { turn, options } = session(t, '평창군 버스 정류장', catalog, key => pages.get(key));
  const batches = [];
  let result = await turn('names');
  assert.ok(!has(result, 'scope:0:prev'));
  for (;;) {
    assert.ok(result.rows.length && batches.length < expected.length);
    batches.push(result.rows);
    if (!has(result, 'scope:0:next')) break;
    options.pos.x = 1000;
    result = await turn('scope:0:next');
    assert.ok(has(result, 'scope:0:prev'));
  }
  assert.deepEqual(batches.flat().map(r => r[0]), expected);
  await assert.rejects(turn('scope:0:next'));
  for (const batch of batches.slice(0, -1).reverse()) {
    result = await turn('scope:0:prev');
    assert.deepEqual(result.rows, batch);
  }
  assert.ok(!has(result, 'scope:0:prev'));
  await assert.rejects(turn('scope:0:prev'));
});

test('both Goseong counties paginate independently, including the four-leaf county', async t => {
  const query = '고성 정류장';
  const { turn } = session(t, query);
  const choices = serviceAreas(index, query);
  assert.equal(choices.length, 2);
  const menu = await turn('names');
  for (const [i, choice] of choices.entries()) {
    const action = 'scope:' + i;
    assert.ok(has(menu, action));
    const expected = index.nearby.bus.flatMap(box => page(box.at(-1)))
      .filter(row => choice.ids.has(row[4])).map(row => toRow(row, index.sources, index.areas));
    assert.ok(expected.length > 14);
    let result = await turn(action);
    const seen = [];
    for (;;) {
      assert.ok(result.rows.length && result.rows.every(r => r[1].includes(choice.name)));
      seen.push(...result.rows);
      assert.ok(seen.length <= expected.length);
      if (!has(result, action + ':next')) break;
      result = await turn(action + ':next');
      assert.ok(has(result, action + ':prev'));
    }
    const sorted = rows => rows.map(r => JSON.stringify(r)).sort();
    assert.deepEqual(sorted(seen), sorted(expected));
  }
});

test('a service bookmark cannot be reused for another query or another province', async t => {
  const { options, turn } = session(t, '고성 정류장');
  await turn('names');
  const previous = await turn('scope:0');
  assert.ok(has(previous, 'scope:0:next'));
  await assert.rejects(turn('scope:1:next'));
  options.query = '평창군 정류장';
  await assert.rejects(turn('scope:0:next'));
});

test('combined wards keep their union across shared library leaves', async t => {
  const query = '수원시 도서관';
  const { turn } = session(t, query);
  const [city] = serviceAreas(index, query);
  assert.equal(city.ids.size, 4);
  const expected = index.nearby.library.flatMap(box => page(box.at(-1)))
    .filter(row => city.ids.has(row[4])).map(row => toRow(row, index.sources, index.areas));
  assert.ok(expected.length > 14);
  let result = await turn('names');
  const shown = [...result.rows];
  while (has(result, 'scope:0:next')) {
    result = await turn('scope:0:next');
    assert.ok(result.rows.length);
    shown.push(...result.rows);
    assert.ok(shown.length <= expected.length);
  }
  const sorted = rows => rows.map(r => JSON.stringify(r)).sort();
  assert.deepEqual(sorted(shown), sorted(expected));
});

test('every populated district category can reach all its distinct rows', async t => {
  let total = 0, first = 0, combinations = 0, overflow = 0, turns = 0;
  const affected = new Set(), signal = new AbortController().signal;
  for (const [province, [, , hash]] of index.districts.entries()) {
    // Cache fixture data per province only. Count requests even on cache hits.
    const cache = new Map();
    let reads;
    const io = { lookup, loadPage(key) {
      reads.push(key);
      if (!cache.has(key)) cache.set(key, page(key));
      return cache.get(key);
    } };
    for (const [id, , categories] of page(hash)) for (const [kind, size] of categories) {
      const selection = { province, ids: new Set([id]), kind };
      const args = { query: index.areas[id] + ' ' + kind, scope: 'scope:0', pos: { x: 0, z: 0 }, signal };
      const seen = new Set();
      let count = 0;
      for (;;) {
        reads = [];
        const result = await districtSearch(index, selection, args, io);
        turns++;
        assert.ok(reads.length <= MAX_PAGES + 1);
        assert.equal(reads[0], hash);
        assert.equal(new Set(reads).size, reads.length);
        assert.ok(result.rows.length && result.rows.length <= 14, args.query);
        if (!count) first += result.rows.length;
        for (const row of result.rows) {
          assert.equal(row[4], id);
          assert.equal(row[3], kind);
          seen.add(JSON.stringify(row));
        }
        count += result.rows.length;
        assert.ok(count <= size, args.query);
        if (!result.pager?.next) break;
        args.direction = 'next';
        args.previous = result;
      }
      assert.equal(seen.size, size, args.query);
      combinations++;
      total += count;
      if (size > 14) {
        affected.add(id);
        overflow++;
      }
    }
  }
  assert.equal(affected.size, index.areas.filter(Boolean).length);
  assert.equal(total, index.districts.reduce((sum, [, n]) => sum + n, 0));
  t.diagnostic(JSON.stringify({ combinations, overflow, turns, districts: affected.size,
    total, first, beyondFirst: total - first }));
});
