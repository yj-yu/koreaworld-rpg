import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { initialKey, initialPrefix, MAX_PAGES } from '../public/app-ext/regional/indexing.js';
import { nameSearch } from '../public/app-ext/regional/district/query.js';
import { romanizeKo } from '../src/road-name-roman.js';

const read = path => readFileSync(new URL('../public/' + path + '.json', import.meta.url));
const bytes = read('app-ext/regional-initials');
const index = JSON.parse(bytes);
const regular = JSON.parse(read('app-ext/regional-index'));
const load = hash => JSON.parse(read('korea/regional-pages/' + hash));
const options = query => ({
  query, initials: initialPrefix(query), pos: { x: 0, z: 0 },
  romanize: romanizeKo, signal: new AbortController().signal
});

test('compatibility consonants and leading jamo agree across syllable boundaries', () => {
  const keys = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
  for (let i = 0; i < 19; i++) {
    const key = initialPrefix(keys[i]);
    assert.equal(key, initialPrefix(String.fromCharCode(0x1100 + i)));
    for (const end of [0, 587]) assert.equal(initialKey(String.fromCharCode(44032 + 588 * i + end)), key);
  }
  assert.equal(initialKey('제2 남해-공원'), initialPrefix('ㅈ ㄴㅎ ㄱㅇ'));
  for (const q of ['SRT', '남해군', 'ㅎㅏ', 'ㄱㅅa', 'ㄳ', '/ㄱ', '남해/ㄱ/ㅅ', 'ㄱ'.repeat(101)]) {
    assert.equal(initialPrefix(q), '');
  }
});

test('slim directory covers every Hangul row once with ordered, searchable keys', t => {
  assert.ok(bytes.byteLength <= 32768);
  assert.deepEqual(index.sources, regular.sources);
  assert.deepEqual(index.areas, regular.areas);
  assert.deepEqual(index.districts, regular.districts.map(([province]) => [province]));
  const missing = new Set();
  for (const [, , hash] of regular.ko) for (const row of load(hash)) missing.add(JSON.stringify(row));
  const size = missing.size;
  let previous = '', splits = 0;
  for (const [low, high, hash] of index.initials) {
    const rows = load(hash);
    if (initialKey(rows[0][0]) === previous) splits++;
    for (const row of rows) {
      const key = initialKey(row[0]);
      assert.ok(key && key >= low && key <= high && key >= previous);
      assert.ok(missing.delete(JSON.stringify(row)));
      previous = key;
    }
  }
  assert.equal(missing.size, 0);
  t.diagnostic(JSON.stringify({ size, splits, pages: index.initials.length }));
});

test('scoped initial matches preserve Korean and romanized district restrictions', async () => {
  for (const [query, expected] of [
    ['울릉군 / ㄷㄷㅂㅁㄱ', '독도박물관'], ['Ulleung / ㄷㄷㅂㅁㄱ', '독도박물관'],
    ['ㄴㅎㅅㅍㅊㅍㅋ', '남해스포츠파크'], ['남해 / ㄴㅎㅁㅎㅅㅌ', '남해문화센터']
  ]) {
    const result = await nameSearch(index, options(query), load);
    assert.ok(result.rows.some(row => row[0] === expected), query);
    assert.ok(result.count <= MAX_PAGES);
  }
  const bad = await nameSearch(index, options('없는군 / ㄷㄷㅂㅁㄱ'), assert.fail);
  assert.deepEqual(bad.rows, []);
  const common = await nameSearch(index, options('ㅅ'), load);
  assert.equal(common.count, MAX_PAGES);
  assert.ok(common.partial);
});

test('aborted district initials never return stale results or fetch another page', async () => {
  const controller = new AbortController();
  let count = 0;
  await assert.rejects(nameSearch(index, { ...options('경남 / ㄴ'), signal: controller.signal }, hash => {
    count++;
    controller.abort();
    return load(hash);
  }), { name: 'AbortError' });
  assert.equal(count, 1);
});
