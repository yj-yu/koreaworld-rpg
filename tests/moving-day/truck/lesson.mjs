import assert from 'node:assert/strict';
import test from 'node:test';
import { lesson, startLesson, step } from '../../../public/journey/moving-day/truck/lesson.js';
import { balance, command, pressure, room } from '../../../public/journey/moving-day/truck/engine.js';

test('practice teaches rotation, pressure and balance through ordinary truck rules', () => {
  const start = startLesson();
  assert.equal(step(start, 'drop-0'), start);
  const rotated = step(start, 'turn');
  assert.equal(rotated.turned, true);
  const left = step(rotated, 'drop-0');
  assert.equal(left.state.deck[0].w, 2);
  assert.equal(balance(left.state).good, false);
  const balanced = step(left, 'drop-2');
  assert.equal(balance(balanced.state).good, true);
  const lamp = step(balanced, 'drop-0');
  assert.equal(command(lamp.state, 'pC0').error, 'crush');
  const rejected = step(lamp, 'drop-0');
  assert.equal(rejected.state, lamp.state);
  const reset = step(rejected, 'undo');
  assert.equal(reset.state, balanced.state);
  assert.equal(start.state.deck.length, 0);
});

test('all practice prompts advance, including the staged second-room delivery', () => {
  let current = startLesson();
  for (const [i, guide] of lesson.entries()) {
    assert.equal(current.index, i);
    assert.equal(guide.text.length, 2);
    if (guide.action === 'go') {
      const { loads, overload } = pressure(current.state.deck, 3);
      assert.equal(loads.get('A'), 19);
      assert.equal(overload, null);
      assert.equal(balance(current.state).good, true);
    }
    const before = current.state;
    current = step(current, guide.action);
    if (guide.action === 'box-E') {
      if (room(before) === 1) assert.equal(current.state.staged[0].id, 'E');
      else assert.equal(current.state.staged.length, 0);
    }
  }
  assert.equal(current.state.phase, 'done');
  assert.equal(current.state.transfers, 1);
  assert.equal(current.state.delivered.length, 6);
  assert.equal(step(current, 'undo'), current);
});
