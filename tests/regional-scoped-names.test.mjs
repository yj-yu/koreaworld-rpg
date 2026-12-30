import test from 'node:test';
import { isDeepStrictEqual } from 'node:util';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { nameSearch, areaPrefix } from '../public/app-ext/regional/district/query.js';
import { MAX_PAGES } from '../public/app-ext/regional/indexing.js';
import { romanizeKo } from '../src/road-name-roman.js';

const read = file => JSON.parse(readFileSync(new URL('../public/' + file, import.meta.url)));
const index = read('app-ext/regional-index.json');
const page = key => read('korea/regional-pages/' + key + '.json');
const options = { pos: { x: 0, z: 0 }, signal: new AbortController().signal, romanize: romanizeKo };
const run = (query, get = page) => nameSearch(index, { ...options, query }, get);

test('qualified names work across districts including islands and city wards', async t => {
  const sample = new Map();
  for (const boxes of Object.values(index.nearby)) {
    for (const box of boxes) {
      for (const row of page(box.at(-1))) {
        const [name, , , , id] = row;
        if (!id || name.length < 3 || !/[가-힣]/.test(name)) continue;
        if (!sample.has(id)) sample.set(id, []);
        const pins = sample.get(id);
        if (pins.length < 6) pins.push(row);
      }
    }
  }
  const cache = new Map();
  let attempts = 0, reads = 0;
  const get = key => {
    reads++;
    if (!cache.has(key)) cache.set(key, page(key));
    return cache.get(key);
  };
  assert.equal(sample.size, index.areas.filter(Boolean).length);
  for (const [id, pins] of sample) {
    for (const pin of pins) {
      const query = index.areas[id] + ' ' + pin[0];
      const before = reads;
      const result = await run(query, get);
      assert.equal(result.count, reads - before);
      assert.ok(result.count <= MAX_PAGES);
      assert.ok(result.rows.every(row => row[4] === id), query);
      assert.ok(result.rows.some(r => isDeepStrictEqual(r, pin)), query);
      attempts++;
    }
  }
  t.diagnostic(JSON.stringify({ districts: sample.size, attempts, reads }));
});

test('short names, romanization and multi-province aliases stay scoped', async () => {
  for (const query of ['울릉군 독도박물관', 'Ulleung / Dokdo', '경상북도 울릉군 / 독도']) {
    const { rows } = await run(query);
    assert.equal(rows[0][0], '독도박물관');
    assert.ok(rows.every(row => index.areas[row[4]] === '경북 울릉군'));
  }
  const { rows, count } = await run('제주도/중앙약국');
  assert.deepEqual(new Set(rows.map(row => index.areas[row[4]])), new Set(['제주 제주시', '제주 서귀포시']));
  assert.equal(count, 1);
  const both = areaPrefix(index, '고성 / 중앙', romanizeKo);
  assert.deepEqual([...both.ids].map(id => index.areas[id]).sort(), ['강원 고성군', '경남 고성군']);
  assert.deepEqual((await run('경남 고성군/독도박물관')).rows, []);
});

test('a slash inside a published name stays inside the selected district', async t => {
  const districts = new Set();
  const pages = new Map();
  let count = 0, reads = 0;
  const get = key => {
    reads++;
    if (!pages.has(key)) pages.set(key, page(key));
    return pages.get(key);
  };
  for (const [, , hash] of index.ko) {
    for (const pin of page(hash)) {
      const [name, , , , id] = pin;
      if (!id || !name.includes('/')) continue;
      districts.add(id);
      count++;
      for (const delimiter of [' / ', ' ']) {
        const query = index.areas[id] + delimiter + name;
        const before = reads;
        const result = await run(query, get);
        assert.equal(result.count, reads - before);
        assert.ok(result.count <= MAX_PAGES, query);
        assert.ok(result.rows.every(row => row[4] === id), query);
        assert.ok(result.rows.some(row => isDeepStrictEqual(row, pin)), query);
      }
    }
  }
  assert.ok(count > 400 && districts.size > 40);
  t.diagnostic(JSON.stringify({ count, districts: districts.size, reads }));
});

test('invalid qualified queries do not silently search nationwide', async () => {
  for (const query of ['/독도', '없는지역/독도', '고성/', '고성//독도', '울릉/???',
    '없는지역/학교/마을', '고성/학교/ ', '강원 고성군/학교/ /마을', '울릉/???/독도']) {
    const result = await run(query, () => assert.fail(query));
    assert.deepEqual(result.rows, []);
  }
});

test('ordinary names win and fallback shares the page cap', async () => {
  const id = index.areas.indexOf('경북 울릉군');
  const full = ['울릉독도', 1, 2, 'museum', id];
  const ranges = [['독', '독힣', 1], ['독', '독힣', 2], ['독', '독힣', 3], ['울', '울힣', 4]];
  const catalog = { ...index, ko: ranges };
  const args = { ...options, query: '울릉 독도' };
  const result = await nameSearch(catalog, args, key => key === 4 ? [full] : assert.fail());
  assert.deepEqual(result.rows, [full]);
  const seen = [];
  const partial = await nameSearch(catalog, args, key => { seen.push(key); return []; });
  assert.equal(partial.partial, true);
  assert.deepEqual(seen, [4, 1, 2]);
  const controller = new AbortController();
  await assert.rejects(nameSearch(catalog, { ...args, signal: controller.signal }, () => {
    controller.abort();
    return [];
  }), { name: 'AbortError' });
});

test('district initials before a slash restrict place names without widening the page budget', async () => {
  const full = await run('경북 울릉군 / 독도박물관');
  const short = await run('경북 ㅇㄹ / 독도박물관');
  assert.ok(full.rows.length);
  assert.deepEqual(short, full);
  assert.deepEqual((await run('경남 ㄱㅅ / 독도박물관')).rows, []);
  const both = areaPrefix(index, 'ㄱㅅㄱ / 중앙', romanizeKo);
  const areas = [...both.ids].map(id => index.areas[id]);
  assert.ok(areas.includes('강원 고성군') && areas.includes('경남 고성군'));
  assert.equal(areaPrefix(index, 'ㄱㅅㄱ 중앙', romanizeKo), undefined);
  assert.equal(areaPrefix(index, 'ㄱ / 중앙', romanizeKo), undefined);
});
