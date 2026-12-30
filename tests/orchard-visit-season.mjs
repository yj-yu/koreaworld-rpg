import assert from 'node:assert/strict';
import { FRUITS } from '../public/grounds/orchards/fruits.js';
import { orchardOn, pickingOf } from '../public/grounds/orchards/calendar.js';
import { observe } from '../public/grounds/orchards/visit-season.js';

const site = (name, look = 0) => ({ fruit: FRUITS.findIndex(f => f.name === name), look, treeZ: 320000 });
const apple = site('apple');
const early = pickingOf(apple.fruit, apple.look);
assert.equal(observe(apple, early - 26).title, '사과, 반사 필름');
assert.match(observe(apple, early - 1, true).detail, /tomorrow/);
assert.equal(observe(apple, early, true).title, 'Apple, Harvest');
assert.notEqual(observe(site('apple', 15), early).title, '사과, 수확기');
assert.equal(observe(site('pear'), 180).title, '배, 봉지 씌우기');
assert.ok(Array.from({ length: 32 }, (_, i) => observe(site('plum'), i + 60).title).includes('매실, 개화'));
assert.equal(observe(apple, 0).title, '사과, 가지 관찰');

const winter = site('citrus', 15);
assert.equal(pickingOf(winter.fruit, winter.look), 376);
assert.match(observe(winter, 364).detail, /12일/);
assert.match(observe(winter, 0, true).detail, /11 days/);
assert.equal(observe(winter, 11).title, '감귤, 수확기');
assert.equal(observe(winter, 26).title, '감귤, 수확기');
assert.notEqual(observe(winter, 27).title, '감귤, 수확기');

for (const en of [false, true]) {
  for (let day = 0; day <= 365; day++) {
    const notes = ['a', 'b', 'c'].map(id => observe({ ...site('citrus', 14), id, treeZ: 472320 }, day, en));
    assert.equal(new Set(notes.map(n => n.title)).size, 1);
    assert.equal(new Set(notes.map(n => n.detail)).size, 3);
    assert.ok(notes.every(n => n.detail.length <= 90));
  }
}

// Both ends of the season and the full game year, including leap day.
for (let fruit = 0; fruit < FRUITS.length; fruit++) {
  for (const look of [0, 15]) {
    const stop = Object.freeze({ fruit, look, treeZ: look ? 450000 : 65000 });
    for (let day = 0; day <= 365; day++) {
      const ko = observe(stop, day);
      const en = observe(stop, day, true);
      const now = orchardOn(fruit, look, day, stop.treeZ);
      assert.equal(en.title.endsWith(', Harvest'), now.picking);
      assert.equal(ko.title.endsWith(', 수확기'), now.picking);
      assert.doesNotMatch(en.title + en.detail, /[가-힣]/);
      for (const { title, detail } of [en, ko]) {
        assert.ok(title.length <= 28 && detail.length <= 90);
        assert.doesNotMatch(title + detail, /undefined|NaN|[<>]/);
      }
    }
  }
}
console.log('Orchard notes match the picking calendar and journal bounds');
