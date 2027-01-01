import test from 'node:test';
import assert from 'node:assert/strict';
import { gardens } from '../../../public/journey/moving-day/garden/terraces.js';
import { begin, diagnosis, planner } from '../../../public/journey/moving-day/garden/planner.js';
import { gardenSession } from '../../../public/journey/moving-day/garden/session.js';
import { terrace } from '../../../public/journey/moving-day/garden/water.js';

const noop = () => {};
const start = (level, data = null, save = noop) => gardenSession(gardens[level], level, data, save);

for (const [level, garden] of gardens.entries()) {
  test('reachable full harvest / ' + garden.title[1], () => {
    let saved;
    const game = start(level, null, value => { saved = JSON.stringify(value); });
    assert.ok(planner(garden).possible(begin(garden)));
    while (!game.result && game.moves < 100) {
      const hint = game.hint();
      assert.deepEqual(hint, game.hint());
      if (hint.tile === -1) {
        const preview = game.preview();
        assert.equal(preview.error, undefined);
        assert.equal(preview.wet, hint.mask);
      } else {
        assert.ok(garden.plan.editable.includes(hint.tile));
      }
      assert.ok(game.follow());
      if (game.moves === 2) {
        const restored = start(level, JSON.parse(saved));
        assert.deepEqual(restored.state, game.state);
        assert.deepEqual(restored.preview(), game.preview());
      }
    }
    assert.equal(game.result.score, 100);
    assert.equal(game.result.moves, game.moves);
    assert.equal(game.follow(), false);
    assert.equal(game.water(), false);
    assert.equal(game.rotate(garden.plan.editable[0]), false);
    assert.equal(game.state.calendar.left.every(n => n === 0), true);
    const log = game.state.log;
    assert.ok(log.length <= garden.sunlight.length);
    for (const [i, crop] of garden.crops.entries()) {
      const days = log.map(mask => !!(mask & (1 << i)));
      assert.equal(days.filter(Boolean).length, crop.need);
      for (const [d, watered] of days.entries()) {
        if (!watered) continue;
        assert.ok(garden.sunlight[d] & (1 << i));
        if (crop.rest) assert.ok(!days[d - 1]);
      }
    }
    for (const mask of log) {
      const amount = garden.crops.filter((_, i) => mask & (1 << i)).length;
      assert.ok(amount <= garden.capacity);
    }
    assert.ok(saved.length < 32768);
    const replay = start(level, JSON.parse(saved));
    assert.deepEqual(replay.result, game.result);
    replay.undo();
    assert.equal(replay.result, null);
    replay.redo();
    assert.deepEqual(replay.result, game.result);
  });
}

test('a legal irrigation today can make the remaining calendar impossible', () => {
  const garden = gardens[0];
  const solver = planner(garden);
  const state = begin(garden);
  assert.equal(diagnosis(garden, state, 2), null);
  assert.equal(solver.check(state, 2).error, 'future');
  assert.equal(solver.check(state, 3).error, 'capacity');
  assert.equal(solver.check(state, 0).error, 'future');
  const tomorrow = solver.check(state, 1).next;
  assert.equal(solver.check(tomorrow, 2).error, 'shade');
  assert.equal(solver.check(tomorrow, 1).next.day, 2);
});

test('rest, mature plants, dry days and disconnected arrangements are tracked separately', () => {
  const garden = {
    plan: terrace(['*─A─B']),
    crops: [{ need: 2, rest: true }, { need: 0 }],
    sunlight: [3, 3, 3], capacity: 2
  };
  const solver = planner(garden);
  const first = solver.check(begin(garden), 1).next;
  assert.equal(solver.check(first, 1).error, 'rest');
  assert.equal(solver.check(first, 2).error, 'full');
  const second = solver.check(first, 0).next;
  assert.equal(second.resting, 0);
  assert.equal(solver.check(second, 1).next.left[0], 0);
  const impossible = { ...begin(garden), left: [0, 1] };
  assert.equal(solver.check(impossible, 2).error, 'route');
  assert.equal(solver.possible(impossible), false);
});

test('rejected changes never persist or consume moves', () => {
  let writes = 0;
  const game = start(0, null, () => writes++);
  for (const bad of [0, 7, -1, '6', null, 9999]) assert.equal(game.rotate(bad), false);
  assert.equal(game.water(), false);
  assert.equal(writes, 0);
  game.rotate(8);
  assert.equal(game.water(), false);
  assert.equal(game.moves, 1);
  assert.equal(writes, 1);
});

test('wasted equivalent turns reduce the score only on a committed day', () => {
  const game = start(0);
  game.rotate(6);
  game.rotate(6);
  game.rotate(6);
  assert.equal(game.state.waste, 0);
  game.water();
  assert.equal(game.state.waste, 2);
  game.rotate(6);
  game.dawn();
  assert.equal(game.state.turns, 0);
  assert.equal(game.state.calendar.day, 1);
  game.redo();
  assert.equal(game.state.turns, 1);
  game.dawn();
  assert.equal(game.follow(), true);
  assert.equal(game.canRedo, false);
  for (let i = 0; i < 10 && !game.result; i++) game.follow();
  assert.equal(game.result.score, 96);
  game.restart();
  assert.deepEqual(game.state.calendar, begin(gardens[0]));
  assert.equal(game.result, null);
});

test('save validation checks all actions, including the future redo branch', () => {
  const valid = { level: 0, v: 1, actions: [6, -1], cursor: 1 };
  assert.equal(start(0, valid).moves, 1);
  for (const patch of [
    { actions: [6, 90] }, { actions: ['6'] }, { actions: [-1] }, { actions: null },
    { v: 55 }, { level: 3 }, { cursor: 4 }, { cursor: -1 }, { cursor: .5 },
    { actions: Array(641).fill(6) }
  ]) {
    assert.equal(start(0, { ...valid, ...patch }).moves, 0);
  }
});

test('long games bound memory and support undo past the action limit', () => {
  const game = start(0);
  for (let i = 0; i < 640; i++) assert.ok(game.rotate(6));
  assert.equal(game.limit, true);
  assert.equal(game.rotate(6), false);
  assert.equal(game.hint(), null);
  game.dawn();
  assert.equal(game.limit, false);
  assert.equal(game.moves, 0);
  assert.ok(game.follow());
});
