import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { libraryAreas } from '../public/journey/reading-areas.js';
import { libraryRows } from '../public/journey/reading-catalog.js';
import { dispatch, shifts } from '../public/journey/library-relay/dispatch.js';
import { requests } from '../public/journey/library-relay/readers.js';

const stories = new Set();
let branches = 0;
for (const [region,,url] of libraryAreas) {
  const rows = libraryRows(JSON.parse(readFileSync(url)), region, { x: 0, z: 0 }, s => s);
  const rotations = new Set();
  for (const home of rows) {
    const season = [];
    for (const mode of Object.keys(shifts)) {
      const route = dispatch(rows, home, mode);
      const letters = requests(route, region);
      assert.equal(letters.length, route.orders.length);
      const saved = JSON.parse(JSON.stringify(route));
      saved.stops[0].name = 'Renamed branch';
      assert.deepEqual(requests(saved, region), letters);
      // A display sorted by destination can index back into the original deal.
      const reordered = { ...route, orders: route.orders.slice().reverse() };
      assert.deepEqual(requests(reordered, region), letters.slice().reverse());
      for (const letter of letters) stories.add(letter);
      season.push(...letters);
    }
    branches++;
    for (const lang of [0, 1]) for (const field of ['reader', 'title']) {
      assert.equal(new Set(season.map(card => card[field][lang])).size, season.length, home.name);
    }
    rotations.add(season.map(card => card.title[1]).join('|'));
  }
  assert.ok(rotations.size > 1, region);
}

for (const card of stories) {
  for (const field of ['title', 'reader', 'request', 'thanks']) {
    const pair = card[field];
    assert.equal(pair.length, 2);
    const [ko, en] = pair;
    assert.match(ko, /[가-힣]/);
    assert.match(en, /[A-Za-z]/);
    assert.doesNotMatch(en, /[가-힣]/);
    for (const value of pair) {
      assert.equal(value.trim(), value);
      assert.doesNotMatch(value, /[<>\p{Cc}]/u);
      assert.ok(value.length <= 120, value);
    }
  }
}
assert.equal(stories.size, libraryAreas.length * 4 + 14);
assert.throws(() => requests({ mode: 'exchange' }, 'constructor'), RangeError);
assert.throws(() => requests({ mode: 'constructor' }, '제주'), RangeError);
console.log({ branches, bilingualLetters: stories.size });
