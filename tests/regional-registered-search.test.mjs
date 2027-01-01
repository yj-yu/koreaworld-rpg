import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { romanizeKo } from '../src/road-name-roman.js';
import { initialPrefix } from '../public/app-ext/regional/indexing.js';
import { nameSearch } from '../public/app-ext/regional/district/query.js';
import { lookup } from '../public/app-ext/regional/lookup.js';

const read = file => JSON.parse(readFileSync(new URL('../public/' + file + '.json', import.meta.url)));
const catalog = read('app-ext/regional-index');
const initial = read('app-ext/regional-initials');
const page = hash => read('korea/regional-pages/' + hash);
const places = [
  ['부석사', 'buseoksa', 'ㅂㅅㅅ', '충남 서산시', 'temple', -49907, 95704, -46878, 69763],
  ['경주 계림', 'gyeongju gyerim', 'ㄱㅈㄱㄹ', '경북 경주시', 'heritage', 197683, 192418, 198093, 188504],
  ['속초 조양동 유적', 'sokcho joyangdong yujeok', 'ㅅㅊㅈㅇㄷㅇㅈ', '강원 속초시', 'heritage', 142320, -68975, 140547, -69208],
  // Suhyeonsa is a commemorative shrine, not a Buddhist temple.
  ['수현사', 'suhyeonsa', 'ㅅㅎㅅ', '충남 보령시', 'monument', -27246, 147040, -26393, 143816]
];

async function names(query, pos) {
  const initials = initialPrefix(query);
  const index = initials ? initial : catalog;
  const signal = new AbortController().signal;
  const { rows } = await nameSearch(index, { query, initials, pos, signal, romanize: romanizeKo }, page);
  return rows;
}

function points(rows, name, district) {
  return rows.filter(r => r[0] === name && catalog.areas[r[4]] === district).map(r => r.slice(1, 4));
}

test('registered sites have one name result per district from either end of each correction', async () => {
  assert.deepEqual(initial.areas, catalog.areas);
  for (const [name, latin, keys, district, kind, x, z, oldX, oldZ] of places) {
    for (const pos of [{ x, z }, { x: oldX, z: oldZ }]) {
      for (const query of [name, latin, keys]) {
        const rows = await names(query, pos);
        assert.deepEqual(points(rows, name, district), [[x, z, kind]], query + ' ' + district);
        assert.ok(!rows.some(r => r[0] === name && r[1] === oldX && r[2] === oldZ));
      }
    }
  }
});

test('original monument pins remain searchable by category and only the shrine loses its temple entry', async () => {
  const all = new Map();
  for (const kind of ['temple', 'heritage', 'monument']) {
    all.set(kind, catalog.nearby[kind].flatMap(box => page(box.at(-1))));
  }
  assert.equal(all.get('temple').length, 116);
  assert.equal(all.get('heritage').length, 59);
  assert.ok(!all.get('temple').some(row => row[0] === '수현사'));
  for (const [name, , , district, primary, x, z] of places) {
    for (const kind of new Set([primary, 'monument'])) {
      const expected = [[x, z, kind]];
      assert.deepEqual(points(all.get(kind), name, district), expected);
      const signal = new AbortController().signal;
      const { rows } = await lookup(catalog, { pos: { x, z }, kind, query: '', signal }, page);
      assert.deepEqual(points(rows, name, district), expected);
    }
  }
});

test('Seosan and Yeongju Buseoksa retain separate temples and the Yeongju bus stop', async () => {
  const pos = { x: 150842, z: 62980 };
  const temple = [pos.x, pos.z, 'temple'];
  const stop = [150349, 63395, 'bus'];
  for (const query of ['부석사', 'buseoksa', 'ㅂㅅㅅ', '영주시/부석사']) {
    const rows = await names(query, pos);
    assert.deepEqual(points(rows, '부석사', '경북 영주시'), [temple, stop], query);
    if (query.includes('/')) assert.deepEqual(points(rows, '부석사', '충남 서산시'), []);
  }
  const scoped = await names('서산시/부석사', pos);
  assert.deepEqual(points(scoped, '부석사', '충남 서산시'), [[-49907, 95704, 'temple']]);
  assert.deepEqual(points(scoped, '부석사', '경북 영주시'), []);
});
