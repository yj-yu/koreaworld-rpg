import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { nameSearch, browseNames } from '../public/app-ext/regional/district/query.js';
import { lookup } from '../public/app-ext/regional/lookup.js';
import { romanizeKo as romanize } from '../src/road-name-roman.js';

const read = path => JSON.parse(readFileSync(new URL('../public/' + path, import.meta.url)));
const index = read('app-ext/regional-index.json');
const args = query => ({ query, romanize, pos: { x: 0, z: 0 }, signal: new AbortController().signal });

test('a translated ending can use the already downloaded romanized name page', async () => {
  for (const [query, name, district] of [
    ['Dokdo Museum', '독도박물관', '경북 울릉군'],
    ['Bongpyeong Elementary School', '봉평초등학교', '강원 평창군'],
    ['Imja High School', '임자고등학교', '전남광주 신안군']
  ]) {
    const hashes = [];
    const get = hash => {
      hashes.push(hash);
      return read('korea/regional-pages/' + hash + '.json');
    };
    const before = await lookup(index, args(query), get);
    assert.deepEqual(before.rows, [], query);
    for (const input of [query, district + ' / ' + query.toUpperCase()]) {
      const result = await nameSearch(index, args(input), get);
      assert.equal(result.count, 1);
      assert.ok(result.rows.some(row => row[0] === name && index.areas[row[4]] === district), input);
    }
    assert.equal(hashes.length, 3);
    assert.equal(new Set(hashes).size, 1);
  }
});

const catalog = { ...index, en: [['a', 'z', 'leaf']] };
const county = index.areas.indexOf('경북 울릉군');
const museum = ['독도박물관', 1, 2, 'museum', county];

test('literal English names win, unknown districts stay empty and no second page is read', async () => {
  const literal = ['Dokdo Museum', 10, 10, 'museum', county];
  const query = args('Dokdo Museum');
  assert.deepEqual((await nameSearch(catalog, query, () => [museum, literal])).rows, [literal]);
  const other = await nameSearch(catalog, args('강원 평창군 / Dokdo Museum'), () => [museum]);
  assert.deepEqual(other.rows, []);
  const split = { ...catalog, en: [['a', 'dokdoc', 'alias'], ['dokdod', 'z', 'literal']] };
  const seen = [];
  const result = await nameSearch(split, query, hash => { seen.push(hash); return []; });
  assert.deepEqual(seen, ['literal']);
  assert.deepEqual(result.rows, []);
});

test('English alias pagination stays scoped and preserves tied names', async () => {
  const pins = Array.from({ length: 18 }, () => [...museum]);
  const options = args('울릉군 / Dokdo Museum');
  let reads = 0;
  const get = () => { reads++; return pins; };
  const first = await browseNames(catalog, 'names', options, get);
  const second = await browseNames(catalog, 'names:next', { ...options, previous: first }, get);
  const back = await browseNames(catalog, 'names:prev', { ...options, previous: second }, get);
  assert.equal(first.rows.length, 14);
  assert.equal(second.rows.length, 4);
  assert.deepEqual(back.rows, first.rows);
  assert.equal(reads, 3);
});
