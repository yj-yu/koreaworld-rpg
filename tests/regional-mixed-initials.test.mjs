import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { browseNames, nameSearch } from '../public/app-ext/regional/district/query.js';
import { initialPrefix, MAX_PAGES } from '../public/app-ext/regional/indexing.js';

const read = path => JSON.parse(readFileSync(new URL('../public/' + path + '.json', import.meta.url)));
const index = read('app-ext/regional-index');
const page = hash => read('korea/regional-pages/' + hash);
const options = query => ({
  query, pos: { x: 0, z: 0 }, signal: new AbortController().signal,
  initials: initialPrefix(query)
});

test('attached initials narrow rural place names without fetching an initials index', async () => {
  for (const [query, label, district] of [
    ['봉평ㅊㄷ', '봉평초등학교', '강원 평창군'],
    ['평창군 / 봉평ᄎᄃ', '봉평초등학교', '강원 평창군'],
    ['임자ㄱㄷ', '임자고등학교', '전남광주 신안군'],
    ['진부ㅅㅇ', '진부시외버스터미널', '강원 평창군']
  ]) {
    const optionsForName = options(query);
    assert.equal(optionsForName.initials, '');
    const match = await nameSearch(index, optionsForName, page);
    assert.equal(match.count, 1);
    assert.deepEqual(match.rows.map(row => [row[0], index.areas[row[4]]]), [[label, district]]);
  }
  const mismatch = await nameSearch(index, options('신안군 / 봉평ㅊㄷ'), page);
  assert.deepEqual(mismatch.rows, []);
  const alias = await nameSearch(index, options('봉평초교ㅂ'), page);
  assert.deepEqual(alias.rows, [], 'alias fallback must not erase the final consonant');
});

test('trailing whitespace and village numbers preserve attached initials', async () => {
  for (const query of ['봉평ㅊㄷ  ', '봉평ㅊㄷ'.normalize('NFD') + '\t']) {
    const match = await nameSearch(index, options(query), page);
    assert.deepEqual(match.rows.map(row => row[0]), ['봉평초등학교']);
  }
  const village = await nameSearch(index, options('봉평1ㄹ '), page);
  assert.ok(village.rows.length > 0);
  assert.ok(village.rows.every(row => row[0].startsWith('봉평1리')));
  const miss = await nameSearch(index, options('봉평1ㅊ'), page);
  assert.deepEqual(miss.rows, []);
  const alias = await nameSearch(index, options('봉평초교ㅂ '), page);
  assert.deepEqual(alias.rows, []);
});

test('invalid clusters are never silently dropped into a broader search', async () => {
  for (const query of ['봉평ㄳ', '봉평ㅊㄳ', '봉평ㅊㅏ', '봉평ㄳ1ㅊ', '봉평ㅊ1', '평창군 / 봉평ㄳ']) {
    const result = await nameSearch(index, options(query), () => assert.fail(query));
    assert.deepEqual(result.rows, []);
    assert.equal(result.count, 0);
  }
});

test('only leaves intersecting the first and last syllables of each initial are requested', async () => {
  const order = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
  const leaves = Array.from(order, (_, i) => [0, 587].map(edge =>
    ['태안' + String.fromCharCode(0xac00 + i * 588 + edge), 0, 0, 'bus', 1]));
  const catalog = { ...index, ko: leaves.map(([a, b], i) => [a[0], b[0], i]) };
  for (let i = 0; i < order.length; i++) {
    const result = await nameSearch(catalog, options('태안' + order[i]), j => leaves[j]);
    assert.equal(result.count, 1);
    assert.deepEqual(result.rows, leaves[i]);
  }
});

test('exact length wins over nearby longer names and shorter names stay excluded', async () => {
  const rows = [['울릉', 1, 0], ['울릉도', 100, 0], ['울릉도항', 0, 0], ['울릉리', 1, 1]]
    .map(row => [...row, 'bus', 1]);
  const catalog = { ...index, ko: [['울릉', '울릉리', 0]] };
  const result = await nameSearch(catalog, options('울릉ㄷ'), () => rows);
  assert.deepEqual(result.rows.map(r => r[0]), ['울릉도', '울릉도항']);
});

test('mixed spelling filters before ranking, retaining ties across page turns', async () => {
  const leaves = Array.from({ length: 5 }, (_, i) => Array.from({ length: 22 }, (_, j) =>
    [j < 18 ? '진부사거리' : '진부시외버스터미널', 2, 1, 'bus', i * 22 + j + 1]));
  const catalog = { ...index, ko: leaves.map((leaf, i) => [leaf[0][0], leaf.at(-1)[0], i]) };
  const seen = [];
  let previous;
  do {
    const result = await browseNames(catalog, previous ? 'names:next' : 'names',
      { ...options('진부ㅅㅇ'), previous }, i => leaves[i]);
    assert.ok(result.count <= MAX_PAGES);
    seen.push(...result.rows);
    previous = result;
  } while (previous.pager?.next);
  assert.deepEqual(seen, leaves.flatMap(rows => rows.slice(18)));
});
