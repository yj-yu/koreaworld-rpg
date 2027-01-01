import test from 'node:test';
import assert from 'node:assert/strict';
import { classes, lessons, checkpoint } from '../public/journey/alley/lessons.js';
import { practice, drillRoute } from '../public/journey/alley/practice.js';
import { replay } from '../public/journey/alley/day.js';
import { school } from '../public/journey/alley/school.js';

const find = id => lessons.find(l => l.id === id);

for (const item of lessons) {
  test('Practice through real street actions: ' + item.id, () => {
    const completed = [];
    const drill = practice(item, r => completed.push(r));
    const keys = item.prefix.slice();
    assert.deepEqual(drill.state, replay(item.block, keys).state);
    assert.equal(drill.back(), false);
    const route = drillRoute(item, drill.state);
    assert.ok(route.length > 0 && route.length <= item.budget);
    const n = route.length;
    route.pop();
    assert.equal(drillRoute(item, drill.state).length, n);
    for (let i = n; i > 0; i--) {
      const suggestion = drill.hint();
      assert.equal(suggestion.turns, i);
      keys.push(suggestion.key);
      assert.ok(drill.play(suggestion.key).next);
      assert.deepEqual(drill.state, replay(item.block, keys).state);
      assert.equal(drill.tip, null);
    }
    assert.equal(drill.complete, true);
    assert.deepEqual(completed, [{ id: item.id, guided: true, turns: n }]);
    assert.equal(drill.play('watch').error, 'schoolOver');
    assert.equal(drill.hint(), null);
    assert.ok(drill.back());
    assert.equal(drill.complete, false);
    assert.ok(drill.forward());
    assert.ok(drill.complete);
    drill.restart();
    assert.equal(drill.guided, false);
    assert.equal(drill.canForward, false);
    assert.deepEqual(drill.state, checkpoint(item));
  });
}

test('Weather, trust and lighting failures give feedback without consuming a turn', () => {
  for (const [id, action, error] of [
    ['showers', 'rest', 'wet'], ['greeting', 'eat', 'blinkFirst'], ['lamps', 'beckon', 'unlit'],
  ]) {
    const drill = practice(find(id));
    const before = drill.state;
    assert.equal(drill.play(action).error, error);
    assert.equal(drill.play('not-a-place').error, 'missing');
    assert.equal(drill.state, before);
    assert.equal(drill.used, 0);
  }
});

test('The local time limit can run out before the street ends, then be undone', () => {
  const drill = practice(find('sunspot'));
  drill.play('watch');
  drill.play('watch');
  assert.deepEqual(drill.hint(), { back: true });
  drill.play('watch');
  assert.ok(drill.over && !drill.complete && !drill.state.result);
  drill.back();
  drill.back();
  drill.play('rail');
  assert.equal(drill.forward(), false);
  drill.play('rest');
  assert.ok(drill.complete);
});

test('Review list retains guided lessons until independently solved in a fresh attempt', () => {
  const book = school();
  const item = find('sunspot');
  const run = book.start(item);
  assert.equal(book.start({ ...item }), null);
  run.play(run.hint().key);
  assert.equal(book.start(item), run);
  run.play('rest');
  assert.deepEqual(book.list('schoolReview'), [item]);
  run.restart();
  for (const k of ['watch', 'rail', 'rest']) run.play(k);
  assert.deepEqual(book.result(item), { best: 2, unaided: 3 });
  run.restart();
  run.play(run.hint().key);
  run.play('rest');
  assert.equal(book.result(item).unaided, 3);
  assert.deepEqual(book.list('schoolReview'), []);
  assert.equal(school().count, 0);
});

test('Complete the course out of order and wrap back to the first unfinished exercise', () => {
  assert.equal(new Set(lessons.map(l => l.id)).size, lessons.length);
  assert.equal(classes.length, 4);
  const book = school();
  let lesson = lessons.at(-1);
  assert.equal(book.next(lesson), lessons[0]);
  for (let i = 0; i < lessons.length; i++) {
    const game = book.start(lesson);
    for (const key of drillRoute(lesson, game.state)) game.play(key);
    assert.equal(book.count, i + 1);
    lesson = book.next(lesson);
  }
  assert.equal(lesson, null);
  assert.equal(book.unaided, lessons.length);
  assert.deepEqual(book.list('schoolPending'), []);
});
