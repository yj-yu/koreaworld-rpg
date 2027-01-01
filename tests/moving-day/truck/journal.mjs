import assert from 'node:assert/strict';
import test from 'node:test';
import { manifest, stages } from '../../../public/journey/moving-day/truck/catalogue.js';
import { initial } from '../../../public/journey/moving-day/truck/engine.js';
import { replay, session } from '../../../public/journey/moving-day/truck/session.js';
import { solve } from '../../../public/journey/moving-day/truck/solver.js';

function fixture(level, data = null) {
  const saves = [];
  const load = () => session(level, saves.at(-1) ?? data, value => saves.push(value));
  return { saves, load };
}

test('replay derives a fresh chapter without accepting injected progress', () => {
  const move = manifest(0);
  const row = { v: 1, level: 0, log: ['pA0'], hints: 2, undos: 1 };
  const forged = { ...row, phase: 'done', score: 100, deck: [], delivered: move.pieces };
  const game = fixture(0, forged).load();
  assert.equal(game.state.phase, 'load');
  assert.equal(game.state.deck[0].weight, move.pieces[0].weight);
  assert.equal(game.result, null);
  const history = replay(move, row);
  assert.equal(history.length, 2);
  assert.equal(history[0].deck.length, 0);
  assert.equal(history[1].deck.length, 1);
  game.play('pB2');
  assert.deepEqual(row.log, ['pA0']);
});

test('invalid journals and future formats remain untouched through hints, undo and completion', () => {
  const base = { v: 1, level: 0, log: [], hints: 0, undos: 0 };
  const solution = solve(initial(manifest(0)));
  for (const patch of [
    { v: 2 }, { level: 1 }, { log: null }, { log: 'pA0' }, { log: ['pA0', 'pA0'] },
    { log: ['pA4'] }, { log: ['rA0'] }, { log: ['uA'] }, { log: ['go'] },
    { log: ['d0'] }, { log: [{ id: 'A' }] }, { log: Array(100).fill('pA0') },
    { log: [...solution, 'uA'] }, { hints: -1 }, { undos: Infinity },
    { hints: 1.1 }, { undos: 9999999 }, { backhaul: 'yes' }
  ]) {
    const { load, saves } = fixture(0, { ...base, ...patch });
    const game = load();
    assert.ok(game.protectedSave);
    assert.equal(game.depth, 0);
    assert.equal(game.chooseRun(true), false);
    game.play(game.hint());
    assert.equal(game.undo(), true);
    for (const key of solution) game.play(key);
    assert.equal(game.state.phase, 'done');
    assert.equal(saves.length, 0);
  }
});

test('an invalid command cannot rewrite the journal or consume a hint twice', () => {
  const { load, saves } = fixture(0);
  const game = load();
  assert.equal(game.play('go').error, 'incomplete');
  assert.equal(game.undo(), false);
  assert.equal(saves.length, 0);
  const key = game.hint();
  assert.equal(game.play('rA0').error, 'upright');
  assert.equal(game.hint(), key);
  assert.equal(game.hints, 1);
  assert.equal(saves.length, 1);
  game.play(key);
  assert.deepEqual(saves[0].log, []);
  assert.deepEqual(saves[1].log, [key]);
});

test('chosen run persists until the player returns to the first move', () => {
  const { load } = fixture(4);
  assert.equal(load().chooseRun(true), true);
  const game = load();
  assert.equal(game.state.move.backhaul, true);
  game.play(game.hint());
  assert.equal(game.chooseRun(false), false);
  assert.equal(game.undo(1.2), false);
  assert.equal(game.undo(0), false);
  assert.equal(game.undo(2), false);
  assert.equal(game.undo(), true);
  assert.equal(game.chooseRun(false), true);
  const standard = load();
  assert.equal(standard.state.move.backhaul, false);
  assert.equal(standard.undos, 1);
  assert.equal(standard.hints, 1);
  assert.equal(standard.depth, 0);
});

test('rewinding a staging transfer restores the room, bay, departure and score', () => {
  const { load } = fixture(6);
  const game = load();
  game.chooseRun(true);
  const solution = solve(game.state);
  const before = solution.indexOf('uK');
  for (const key of solution.slice(0, before)) game.play(key);
  const previous = game.state;
  assert.equal(previous.staged.length, 0);
  for (const key of solution.slice(before)) game.play(key);
  const first = game.result;
  assert.equal(first.score, 97);
  assert.equal(game.hint(), null);
  const undoCount = solution.length - before;
  const restored = load();
  assert.equal(restored.undo(undoCount), true);
  assert.deepEqual(restored.state, previous);
  assert.equal(restored.result, null);
  for (const key of solution.slice(before)) restored.play(key);
  assert.equal(restored.result.score, first.score - undoCount);
  assert.equal(restored.result.moves, first.moves + undoCount);
  assert.deepEqual(load().result, restored.result);
});

test('a blocked board can be recovered with the undo suggestion', () => {
  const game = fixture(0).load();
  // A fragile single box on the floor leaves two unreachable cells.
  game.play('pH1');
  assert.equal(game.hint(), 'undo');
  assert.equal(game.undo(), true);
  assert.notEqual(game.hint(), 'undo');
  assert.equal(game.undos, 1);
});

test('all hint paths survive unloading and reloading after every move', () => {
  for (let level = 0; level < stages; level++) {
    for (const extra of [false, true]) {
      const { load, saves } = fixture(level);
      let game = load();
      game.chooseRun(extra);
      for (let i = 0; i < 60 && !game.result; i++) {
        const key = game.hint();
        assert.notEqual(key, 'undo');
        assert.ok(game.play(key).state);
        const restored = load();
        assert.deepEqual(restored.state, game.state);
        assert.ok(JSON.stringify(saves.at(-1)).length < 32768);
        game = restored;
      }
      assert.ok(game.result);
      assert.equal(game.hints, game.result.moves);
      assert.ok(game.result.score >= 10 && game.result.score <= 100);
    }
  }
});
