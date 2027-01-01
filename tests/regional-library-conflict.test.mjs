import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { rejectedLibrary } from '../scripts/regional-services/library-conflict.mjs';
import { initialPrefix } from '../public/app-ext/regional/indexing.js';
import { nameSearch } from '../public/app-ext/regional/district/query.js';
import { romanizeKo } from '../src/road-name-roman.js';

const read = file => JSON.parse(readFileSync(new URL('../public/' + file + '.json', import.meta.url)));
const page = hash => read('korea/regional-pages/' + hash);
const crossed = ['신광면/비학산 작은도서관', 209756, 173051, 'library', 152];
const neighbor = ['어린이영어도서관', 209751, 173051, 'library', 152];

test('the Pohang decision requires the exact crossed pin, not a nearby site or a namesake', () => {
  const moved = crossed.with(1, crossed[1] + 1);
  const other = crossed.with(3, 'school');
  assert.equal(rejectedLibrary([other, moved, neighbor, crossed]), crossed);
  assert.throws(() => rejectedLibrary([other, moved, neighbor]));
  assert.throws(() => rejectedLibrary([crossed, [...crossed]]));
});

test('regional and education searches agree on the surviving Pohang point', async () => {
  const index = read('app-ext/regional-index');
  const education = read('app-ext/regional/education');
  assert.deepEqual(index.nearby.library, education.library);
  const local = education.library.flatMap(box => page(box.at(-1)));
  assert.deepEqual(local.filter(row => row[0] === neighbor[0]), [neighbor]);
  assert(!local.some(row => row[0] === crossed[0]));

  const initial = read('app-ext/regional-initials');
  const pos = { x: crossed[1], z: crossed[2] };
  const signal = new AbortController().signal;
  for (const query of ['신광면비학산작은도서관', 'ㅅㄱㅁㅂㅎㅅㅈㅇㄷㅅㄱ', romanizeKo('신광면비학산작은도서관'),
    '어린이영어도서관', 'ㅇㄹㅇㅇㅇㄷㅅㄱ', romanizeKo(neighbor[0])]) {
    const initials = initialPrefix(query);
    const result = await nameSearch(initials ? initial : index, { query, initials, pos, signal, romanize: romanizeKo }, page);
    assert(result.count <= 3);
    assert(!result.rows.some(row => row[0] === crossed[0]));
    if (['어린이영어도서관', 'ㅇㄹㅇㅇㅇㄷㅅㄱ', romanizeKo(neighbor[0])].includes(query)) {
      assert(result.rows.some(row => row[0] === neighbor[0] && row[1] === neighbor[1]));
    }
  }
});
