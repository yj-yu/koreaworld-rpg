import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { regionalGuide } from '../public/app-ext/regional/guide.js';
import { lookup } from '../public/app-ext/regional/lookup.js';
import { districtSearch, serviceAreas } from '../public/app-ext/regional/district/query.js';
import { MAX_PAGES } from '../public/app-ext/regional/indexing.js';
import { romanizeKo } from '../src/road-name-roman.js';

const read = name => JSON.parse(readFileSync(new URL('../public/' + name, import.meta.url)));
const index = read('app-ext/regional-index.json');
const page = key => read('korea/regional-pages/' + key + '.json');
const options = { pos: { x: 0, z: 0 }, signal: new AbortController().signal };
const resolve = query => serviceAreas(index, query, romanizeKo);
const names = query => resolve(query).map(item => item.name).sort();

test('homonyms do not silently pick a province, city or island', () => {
  assert.deepEqual(names('고성 약국'), ['강원 고성군', '경남 고성군']);
  assert.deepEqual(names('Goseong pharmacy'), names('고성 약국'));
  assert.deepEqual(names('광주 학교'), ['경기 광주시', '광주광역시']);
  assert.deepEqual(names('제주 도서관'), ['제주', '제주 제주시']);
  assert.deepEqual(names('제주도 도서관'), ['제주']);
  assert.deepEqual(names('강원특별자치도 약국'), ['강원']);
  assert.deepEqual(names('Busan park'), ['부산']);
  assert.deepEqual(names('강원 고성 약국'), ['강원 고성군']);
  assert.equal(resolve('고성중앙약국'), undefined);
  assert.equal(resolve('고성 중앙약국'), undefined);
});

test('the sixteen non-Seoul administrations partition all assigned areas exactly once', () => {
  const seen = new Set();
  for (const region of ['부산', '대구', '인천', '광주광역시', '대전', '울산', '세종', '경기',
    '강원', '충북', '충남', '전북', '전남', '경북', '경남', '제주도']) {
    const choices = resolve(region + ' 버스 정류장');
    assert.equal(choices.length, 1);
    for (const id of choices[0].ids) {
      assert.ok(!seen.has(id), index.areas[id]);
      seen.add(id);
      if (region === '광주광역시') assert.match(index.areas[id], /^전남광주 .+구$/);
      if (region === '전남') assert.match(index.areas[id], /^전남광주 .+[시군]$/);
    }
  }
  assert.equal(seen.size, index.areas.filter(Boolean).length);
});

test('every province and service respects the original page budget and membership', async () => {
  let count = 0;
  const all = new Map();
  for (const [province, [name, , hash]] of index.districts.entries()) {
    const directory = page(hash);
    for (const kind of new Set(directory.flatMap(row => row[2].map(entry => entry[0])))) {
      const ids = new Set(directory.map(row => row[0]));
      const requested = new Set();
      const result = await districtSearch(index, { province, ids, kind }, options, {
        lookup, loadPage(key) {
          assert.ok(!requested.has(key));
          requested.add(key);
          if (!all.has(key)) all.set(key, page(key));
          return all.get(key);
        }
      });
      assert.ok(requested.has(hash) && requested.size <= MAX_PAGES + 1);
      assert.ok(result.rows.length <= 14 && (result.rows.length || result.partial), name + kind);
      assert.ok(result.rows.every(row => ids.has(row[4]) && row[3] === kind));
      count++;
    }
  }
  console.log('Province and service pairs checked', count);
});

test('a phone user can switch counties without reading both province directories at once', async t => {
  const query = '고성 약국', choices = resolve(query), requested = [];
  t.mock.method(globalThis, 'fetch', async url => {
    if (String(url).endsWith('/regional-index.json')) return Response.json(index);
    const hash = String(url).match(/([a-f0-9]{20})\.json$/)[1];
    requested.push(hash);
    return Response.json(page(hash));
  });
  const menu = await regionalGuide('names', { ...options, query });
  for (const [i, area] of choices.entries()) {
    assert.ok(menu.head.includes('data-region="scope:' + i + '"'));
    requested.length = 0;
    const result = await regionalGuide('scope:' + i, { ...options, query, previous: menu });
    assert.equal(requested[0], index.districts[area.province][2]);
    assert.ok(requested.length <= MAX_PAGES + 1);
    assert.ok(result.rows.length && result.rows.every(row => row[1].includes(area.name)));
    assert.match(result.head, /aria-pressed="true"/);
  }
  await assert.rejects(regionalGuide('scope:99', { ...options, query }), /Unknown regional choice/);
});
