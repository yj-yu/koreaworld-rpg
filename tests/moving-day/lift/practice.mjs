import { test } from 'node:test';
import assert from 'node:assert/strict';
import { practiceRoom, lesson, practiceAction } from '../../../public/journey/moving-day/lift/practice.js';
import { stage } from '../../../public/journey/moving-day/lift/levels.js';
import { pick, start } from '../../../public/journey/moving-day/lift/game.js';

const scene = practiceRoom();
const steps = [pick(1), 'unload', pick(0), 'unload', 'shift', pick(2), pick(3), 'unload'];

test('the practice route teaches waiting, ordered transfer, reach and a full load', () => {
  const day = stage(0);
  let frame = lesson(scene);
  for (const [index, cmd] of steps.entries()) {
    assert.equal(frame.index, index);
    assert.equal(frame.expected, cmd);
    assert.equal(frame.ready, false);
    const selected = practiceAction(scene, frame, cmd);
    assert.equal(selected.ready, true);
    assert.deepEqual(selected.state, frame.state);
    frame = practiceAction(scene, selected, index % 2 ? 'go' : cmd);
    if (index === 1) assert.deepEqual(frame.state.yard, [1]);
    if (index === 3) {
      assert.deepEqual(frame.state.yard, []);
      assert.equal(frame.state.delivered, 2);
    }
    if (index === 4) assert.equal(frame.state.bay, 1);
    if (index === 6) assert.deepEqual(frame.state.cargo, [2, 3]);
  }
  assert.equal(frame.expected, undefined);
  assert.equal(frame.state.delivered, 4);
  assert.equal(frame.state.runs, 3);
  assert.equal(frame.state.parked, 1);
  assert.deepEqual(practiceAction(scene, frame, 'again'), lesson(scene));
  assert.deepEqual(stage(0), day);
  assert.equal(stage(0).boxes.length, 10);
});

test('wrong choices, including a legal but out-of-order pickup, cost no beats', () => {
  for (const key of [pick(0), pick(2), 'unload', 'shift']) {
    const frame = practiceAction(scene, lesson(scene), key);
    assert.equal(frame.ready, false);
    assert.deepEqual(practiceAction(scene, frame, key).state, start());
    assert.deepEqual(practiceAction(scene, frame, 'go').state, start());
    assert.equal(practiceAction(scene, frame, pick(1)).ready, true);
  }
});

test('practice rewind removes the selection and recovers the previous exact step', () => {
  let frame = lesson(scene, steps.length);
  for (let i = steps.length - 1; i >= 0; i--) {
    frame = practiceAction(scene, frame, 'previous');
    assert.deepEqual(frame, lesson(scene, i));
    assert.equal(frame.key, '');
  }
  assert.deepEqual(practiceAction(scene, frame, 'previous'), frame);
});
