import assert from 'node:assert/strict';
import test from 'node:test';
import { network } from '../../public/journey/thirty/transfer/networks.js';
import { planner, replay } from '../../public/journey/thirty/transfer/session.js';

function draft(level, hold, data = null) {
  const writes = [];
  return {
    writes, open: () => planner(level, hold, writes.at(-1) || data, value => writes.push(value))
  };
}

test('every hint sequence solves after resuming each step on both clocks', () => {
  for (let level = 0; level < 8; level++) {
    for (const hold of [false, true]) {
      for (const sort of ['early', 'walk', 'buffer']) {
        const ref = draft(level, hold);
        const start = ref.open();
        start.sortBy(sort);
        let game = ref.open();
        assert.equal(game.priority, sort);
        for (let i = 0; !game.result && i < 20; i++) {
          const key = game.hint();
          assert.equal(key, game.hint());
          assert.notEqual(key, 'undo');
          assert.ok(game.choose(key).state);
          assert.ok(JSON.stringify(ref.writes.at(-1)).length < 16384);
          const next = ref.open();
          assert.deepEqual(next.state, game.state);
          game = next;
        }
        assert.ok(game.result);
        assert.equal(game.result.moves, game.depth);
        assert.ok(Number.isSafeInteger(game.result.seconds) && game.result.seconds > 0);
        assert.equal(game.hint(), null);
        const final = ref.writes.at(-1).steps.at(-1);
        const before = game.result;
        game.undo();
        assert.equal(game.result, null);
        game.choose(final);
        assert.equal(game.result.moves, before.moves + 1);
        assert.equal(game.result.seconds, before.seconds);
      }
    }
  }
});

test('undo releases a reserved seat and can cross a traveller handoff', () => {
  const ref = draft(6, false);
  const game = ref.open();
  assert.equal(game.undo(), false);
  for (const key of ['0.0', '4.0', '9.0']) assert.ok(game.choose(key).state);
  assert.equal(game.state.traveler, 1);
  assert.equal(game.hint(), 'undo');
  const loaded = ref.open();
  assert.ok(loaded.undo());
  assert.equal(loaded.state.traveler, 0);
  assert.equal(loaded.hint(), 'undo');
  assert.ok(loaded.undo());
  assert.equal(loaded.hint(), '4.1');
  assert.deepEqual(ref.writes[2].steps, ['0.0', '4.0', '9.0']);
});

test('invalid actions are side-effect free and do not mutate cached comparisons', () => {
  const ref = draft(0, true);
  const game = ref.open();
  const before = game.alternatives();
  assert.equal(game.sortBy('oops'), false);
  assert.equal(game.choose('0.0').errors[0], 'missed');
  assert.equal(game.choose('not-a-key').errors[0], 'unknown');
  assert.deepEqual(game.alternatives(), before);
  assert.equal(game.depth, 0);
  assert.equal(ref.writes.length, 0);
});

test('the wrong clock, version, level or tampered journal opens in read-only practice', () => {
  const base = { v: 1, level: 0, hold: false, priority: 'early', steps: [], undos: 0 };
  const board = network(0);
  for (const patch of [
    { v: 2 }, { hold: true }, { level: 1 }, { future: true }, { priority: 'score' }, { undos: -1 },
    { undos: 1.5 }, { steps: [null] }, { steps: ['99.0'] }, { steps: ['0.0', '0.0'] },
    { steps: ['0.0', '3.0', '8.0', '8.0'] }, { steps: Array(40).fill('0.0') }
  ]) {
    const data = { ...base, ...patch };
    assert.equal(replay(board, false, data), null);
    const ref = draft(0, false, data);
    const game = ref.open();
    assert.ok(game.practice);
    assert.equal(game.depth, 0);
    game.choose(game.hint());
    game.sortBy('walk');
    game.undo();
    assert.equal(ref.writes.length, 0);
  }
});
