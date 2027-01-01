import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { browseNames, nameSearch } from '../public/app-ext/regional/district/query.js';
import { compact, MAX_PAGES } from '../public/app-ext/regional/indexing.js';

const read = file => JSON.parse(readFileSync(new URL('../public/' + file + '.json', import.meta.url)));
const index = read('app-ext/regional-index');
const page = key => read('korea/regional-pages/' + key);
const options = query => ({ query, pos: { x: 0, z: 0 }, signal: new AbortController().signal });

test('joined names reach a published place in every district without widening the read budget', async t => {
  const samples = new Map();
  for (const kind of ['school', 'hamlet', 'bus']) {
    for (const box of index.nearby[kind]) for (const [label, , , , id] of page(box.at(-1))) {
      const key = compact(label);
      if (id && !samples.has(id) && /^[가-힣]{3,}$/.test(key)) samples.set(id, key);
    }
  }
  assert.equal(samples.size, index.areas.filter(Boolean).length);
  for (const [id, name] of samples) {
    const query = compact(index.areas[id]) + name;
    let reads = 0;
    const result = await nameSearch(index, options(query), key => { reads++; return page(key); });
    assert.equal(result.count, reads);
    assert.ok(reads <= MAX_PAGES, query);
    assert.ok(result.rows.some(row => row[4] === id && compact(row[0]) === name), query);
    assert.ok(result.rows.every(row => row[4] === id), query);
  }
  t.diagnostic(samples.size + ' districts');
});

test('province aliases, partial spacing and abbreviated schools share the literal search budget', async () => {
  for (const [query, expected] of [
    ['평창군봉평초교', '봉평초등학교'],
    ['강원 평창군봉평초교', '봉평초등학교'],
    ['강원특별자치도평창군봉평초교'.normalize('NFD'), '봉평초등학교'],
    ['전라남도신안군임자고교', '임자고등학교'],
    ['경북울릉군독도박물관', '독도박물관'],
    ['제주특별자치도서귀포시천지연폭포', '천지연폭포'],
    ['강진군도서관', '강진군도서관']
  ]) {
    const result = await nameSearch(index, options(query), page);
    assert.ok(result.count <= MAX_PAGES);
    assert.equal(result.rows[0][0], expected);
  }
});

test('literal and incomplete runs win, joined homonyms stay scoped across page turns', async () => {
  const north = index.areas.indexOf('강원 고성군'), south = index.areas.indexOf('경남 고성군');
  const other = index.areas.indexOf('경남 거제시');
  const catalog = { ...index, ko: [['고', '고힣', 0], ['중', '중힣', 1]] };
  const args = options('고성군중앙');
  const literal = ['고성군중앙시장', 1, 1, 'market', north];
  const exact = await nameSearch(catalog, args, id => {
    assert.equal(id, 0);
    return [literal];
  });
  assert.deepEqual(exact.rows, [literal]);
  const many = { ...index, ko: [...Array(4).fill(catalog.ko[0]), catalog.ko[1]] };
  const partial = await nameSearch(many, args, id => { assert.equal(id, 0); return []; });
  assert.equal(partial.partial, true);
  assert.equal(partial.count, MAX_PAGES);
  const calls = [];
  const get = id => {
    calls.push(id);
    return id ? Array.from({ length: 30 }, (_, i) => ['중앙', i, 0, 'bus', [north, south, other][i % 3]]) : [];
  };
  const first = await browseNames(catalog, 'names', args, get);
  const second = await browseNames(catalog, 'names:next', { ...args, previous: first }, get);
  assert.deepEqual(calls, [0, 1, 1]);
  const rows = [...first.rows, ...second.rows];
  assert.equal(new Set(rows.map(row => row[1])).size, 20);
  assert.deepEqual(new Set(rows.map(row => row[4])), new Set([north, south]));
  assert.deepEqual((await browseNames(catalog, 'names:prev', { ...args, previous: second }, get)).rows, first.rows);
  const controller = new AbortController();
  await assert.rejects(nameSearch(catalog, { ...args, signal: controller.signal }, () => {
    controller.abort();
    return [];
  }), { name: 'AbortError' });
});

// With the province present, the final administrative suffix can be
// omitted without treating a bare shop name as a district prefix.
test('province-qualified contractions stay local and share the page budget', async t => {
  const samples = new Map();
  for (const kind of ['school', 'hamlet', 'bus']) {
    for (const box of index.nearby[kind]) for (const [label, , , , id] of page(box.at(-1))) {
      const area = index.areas[id], unit = area?.split(' ').at(-1);
      if (!area?.includes(' ') || unit.length < 3 || !/[시군구]$/.test(unit)) continue;
      if (!samples.has(id) && /^[가-힣]{3,}$/.test(compact(label))) samples.set(id, compact(label));
    }
  }
  assert.ok(samples.size >= 200);
  for (const [id, name] of samples) {
    const query = compact(index.areas[id]).slice(0, -1) + name;
    let reads = 0;
    const result = await nameSearch(index, options(query), key => { reads++; return page(key); });
    assert.equal(result.count, reads);
    assert.ok(reads <= MAX_PAGES, query);
    assert.ok(result.rows.some(row => row[4] === id && compact(row[0]) === name), query);
    assert.ok(result.rows.every(row => row[4] === id), query);
  }
  t.diagnostic(samples.size + ' contracted districts');
  for (const [query, expected] of [
    ['강원 평창봉평초교', '봉평초등학교'],
    ['전라남도신안임자고교', '임자고등학교'],
    ['경북울릉독도박물관', '독도박물관'],
    ['제주특별자치도서귀포천지연폭포'.normalize('NFD'), '천지연폭포']
  ]) {
    const result = await nameSearch(index, options(query), page);
    assert.equal(result.rows[0]?.[0], expected, query);
    assert.ok(result.count <= MAX_PAGES);
  }
  for (const q of ['평창봉평초교', '경남평창봉평초교', '강원평창/독도박물관']) {
    assert.deepEqual((await nameSearch(index, options(q), page)).rows, [], q);
  }
});

test('a school starting with 군 can page after a full district miss', async () => {
  const id = index.areas.indexOf('전남광주 진도군');
  const catalog = { ...index, ko: [['군', '군힣', 0], ['내', '내힣', 1], ['전', '전힣', 2]] };
  const args = options('전남진도군내북');
  const calls = [];
  const get = key => {
    calls.push(key);
    return key ? [] : Array.from({ length: 25 }, (_, i) => ['군내북초등학교', i, 0, 'school', id]);
  };
  const first = await browseNames(catalog, 'names', args, get);
  assert.deepEqual(calls, [2, 1, 0]);
  const second = await browseNames(catalog, 'names:next', { ...args, previous: first }, get);
  assert.deepEqual(calls, [2, 1, 0, 0]);
  assert.ok(second.rows.length);
  assert.ok(second.rows.every(r => !first.rows.some(a => a[1] === r[1])));
  assert.deepEqual((await browseNames(catalog, 'names:prev', { ...args, previous: second }, get)).rows, first.rows);
});
