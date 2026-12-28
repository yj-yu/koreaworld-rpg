import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { districtGuide } from '../public/app-ext/regional/district/guide.js';
import { accessGuide } from '../public/app-ext/regional/access/guide.js';
import { MAX_PAGES } from '../public/app-ext/regional/indexing.js';
import { lookup } from '../public/app-ext/regional/lookup.js';
import { labels, toRow } from '../public/app-ext/regional/place.js';

function session(index, load) {
  const controller = new AbortController();
  const options = { signal: controller.signal, labels, pos: { x: 0, z: 0 }, enN: text => text };
  const io = { loadIndex: async () => index, loadPage: async hash => load(hash), lookup };
  async function browse(action) {
    const page = await districtGuide('district:' + action, options, io);
    options.previous = page;
    return page;
  }
  return { options, browse, controller };
}

function fixture() {
  const pages = new Map();
  const table = [];
  const entries = [];
  for (let page = 0; page < 7; page++) {
    const rows = Array.from({ length: page < 6 ? 17 : 2 }, (_, i) =>
      ['섬' + page + '-' + i, i % 2, 0, 'island', 1]);
    entries.push(...rows.map(row => row[0]));
    rows.splice(2, 0, ['다른 군', 0, 0, 'island', 2]);
    pages.set(page, rows);
    table.push([0, 0, 1, 0, page]);
  }
  pages.set('directory', [[1, entries.length, [['island', entries.length, table.map((_, i) => i)]]]]);
  const index = {
    areas: ['', '전남 신안군', '전남 진도군'], districts: [['전남', entries.length, 'directory']],
    nearby: { island: table }, sources: { island: 'islands' }
  };
  const calls = [];
  const run = session(index, hash => { calls.push(hash); return pages.get(hash); });
  return { ...run, entries, calls };
}

test('fixed origin and source order across ties, group boundaries and reverse navigation', async () => {
  const { browse, entries, options, calls } = fixture();
  await assert.rejects(browse('next'), /Bad district page/);
  await browse('0:1');
  const batches = [];
  for (let action = '0:1:island'; action; action = 'next') {
    const before = calls.length;
    const page = await browse(action);
    assert.ok(page.rows.length > 0 && page.rows.length <= 14);
    assert.ok(calls.length - before <= MAX_PAGES);
    assert.ok(batches.length < entries.length);
    batches.push(page.rows);
    options.pos.x = 100;
    if (!page.pager.next) break;
    assert.match(page.head, /district:next/);
  }
  assert.deepEqual(batches.flat().map(row => row[0]).sort(), entries.sort());
  assert.deepEqual(batches[0].slice(0, 3).map(row => row[0]), ['섬0-0', '섬0-2', '섬0-4']);
  await assert.rejects(browse('next'), /Bad district page/);
  for (const expected of batches.slice(0, -1).reverse()) {
    const before = calls.length;
    assert.deepEqual((await browse('prev')).rows, expected);
    assert.ok(calls.length - before <= MAX_PAGES);
  }
  await assert.rejects(browse('prev'), /Bad district page/);
  const restarted = await browse('0:1:island');
  assert.equal(restarted.rows[0][0], '섬0-1');
});

test('nearby planning returns to the same batch without retaining the directory, cancellation stops a turn', async () => {
  const { browse, options, controller, calls } = fixture();
  const first = await browse('0:1:island');
  const second = await browse('next');
  assert.match(second.head, /15-28\/104/);
  options.previous = await accessGuide('access:choose', options);
  assert.equal(options.previous.access.base.district, undefined);
  options.previous = await accessGuide('access:back', options);
  assert.deepEqual((await browse('prev')).rows, first.rows);
  controller.abort();
  const before = calls.length;
  await assert.rejects(browse('next'), { name: 'AbortError' });
  assert.equal(calls.length, before);
});

test('published Shinan islands can all be reached from the district picker', async () => {
  const read = file => JSON.parse(readFileSync(file, 'utf8'));
  const index = read('public/app-ext/regional-index.json');
  const load = hash => read('public/korea/regional-pages/' + hash + '.json');
  const id = index.areas.findIndex(area => area.endsWith(' 신안군'));
  const province = index.districts.findIndex(([name]) => index.areas[id].startsWith(name + ' '));
  const [,, categories] = load(index.districts[province][2]).find(row => row[0] === id);
  const [, n, leaves] = categories.find(row => row[0] === 'island');
  const expected = leaves.flatMap(i => load(index.nearby.island[i].at(-1)))
    .filter(row => row[4] === id).map(row => toRow(row, index.sources, index.areas));
  assert.ok(n > 14);
  const { browse } = session(index, load);
  const actual = [];
  let page = await browse(province + ':' + id + ':island');
  for (;;) {
    assert.ok(page.rows.length && actual.length < n);
    actual.push(...page.rows);
    if (!page.pager.next) break;
    page = await browse('next');
  }
  assert.equal(actual.length, n);
  assert.deepEqual(actual.sort(), expected.sort());
});

test('exhausted leaves cost no further reads and keep their original page boundaries', async () => {
  const index = {
    areas: ['', '전남 신안군'], districts: [['전남', 72, 'directory']],
    nearby: { island: [[0, 0, 14, 0, 'near'], [0, 0, 72, 0, 'far']] },
    sources: { island: 'islands' }
  };
  const pages = {
    directory: [[1, 72, [['island', 72, [0, 1]]]]],
    near: Array.from({ length: 14 }, (_, i) => ['앞' + i, i, 0, 'island', 1]),
    far: Array.from({ length: 58 }, (_, i) => ['뒤' + i, i + 14, 0, 'island', 1])
  };
  const reads = [];
  const { browse } = session(index, key => { reads.push(key); return pages[key]; });
  const first = await browse('0:1:island');
  const second = await browse('next');
  reads.length = 0;
  const third = await browse('next');
  assert.deepEqual(reads, ['far']);
  assert.equal(third.rows[0][0], '뒤14');
  assert.deepEqual((await browse('prev')).rows, second.rows);
  assert.deepEqual((await browse('prev')).rows, first.rows);
  assert.deepEqual((await browse('next')).rows, second.rows);
  assert.deepEqual((await browse('next')).rows, third.rows);
});
