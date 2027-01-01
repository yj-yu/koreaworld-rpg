import assert from 'node:assert/strict';
import test from 'node:test';
import { hall, hallCount } from '../../public/journey/thirty/signs/halls.js';
import { titles } from '../../public/journey/thirty/signs/titles.js';
import { edit, readSign, simulate, solve, trace } from '../../public/journey/thirty/signs/simulation.js';
import { arrow } from '../../public/journey/thirty/signs/map.js';
import { restore, wayfinding } from '../../public/journey/thirty/signs/journal.js';

function install(board, keys) {
  let signs = [];
  for (const key of keys) {
    const result = edit(board, signs, key);
    assert.ok(result.signs, key + ' ' + result.error);
    signs = result.signs;
  }
  return signs;
}

test('every floor has distinct corridors, connected starts and terminal exits', () => {
  assert.equal(hallCount, titles.length);
  assert.throws(() => hall(-1), RangeError);
  assert.throws(() => hall(hallCount), RangeError);
  const layouts = new Set();
  for (let level = 0; level < hallCount; level++) {
    const board = hall(level);
    const links = board.edges.map(e => e.from + '-' + e.to);
    assert.equal(links.length, new Set(links).size);
    layouts.add(links.join());
    assert.ok(board.nodes.every(i => i >= 0 && i < 15));
    for (const edge of board.edges) {
      assert.ok(edge.duration > 0);
      assert.ok(arrow(edge.from, edge.to));
      assert.notEqual(arrow(edge.from, edge.to), arrow(edge.to, edge.from));
    }
    for (const rider of board.riders) {
      assert.equal(board.outgoing[rider.start].length, 1);
      assert.equal(board.outgoing[rider.goal].length, 0);
    }
  }
  assert.equal(layouts.size, 8);
});

test('one sign can direct everyone, but cannot hide an exit-specific arrow', () => {
  const board = hall(2);
  const both = install(board, ['6.all.7']);
  assert.deepEqual(simulate(board, both, false).paths.map(p => p.node), [7, 7]);
  assert.equal(edit(board, both, '6.4.2').error, 'mixed');
  const one = install(board, ['6.4.2']);
  assert.equal(edit(board, one, '6.all.7').error, 'mixed');
  assert.equal(trace(board, one, false, 1).node, 6);
  assert.equal(trace(board, one, false, 0).node, 2);
  const split = edit(board, one, '6.14.12').signs;
  assert.equal(trace(board, split, false, 1).reason, 'arrived');
  assert.equal(edit(board, split, 'clear.6').signs.length, 0);
});

test('replacing a sign neither consumes a slot nor modifies the previous layout', () => {
  const board = hall(6);
  const original = install(board, ['7.4.3', '7.9.8']);
  assert.equal(edit(board, original, '7.14.13').error, 'slots');
  const changed = edit(board, original, '7.9.13').signs;
  assert.equal(original[1].to, 8);
  assert.equal(changed[1].to, 13);
  assert.equal(changed.length, 2);
  assert.equal(edit({ ...board, budget: 2 }, original, '1.all.6').error, 'budget');
  assert.equal(edit(board, original, '7.9.8').error, 'same');
});

test('traces report loops and freeze on the first repeated node', () => {
  const board = hall(0);
  const short = trace(board, install(board, ['6.all.5']), false, 0);
  assert.equal(short.reason, 'loop');
  assert.equal(short.node, 5);
  assert.equal(short.time, 25);
  assert.equal(short.steps.length, 2);
  const long = trace(board, install(board, ['6.all.1', '7.all.8', '8.all.3']), false, 0);
  assert.equal(long.reason, 'loop');
  assert.equal(long.node, 2);
  assert.equal(long.steps.at(-1).arrive, long.time);
});

test('a gate admits someone on the exact second and rejects a later entry without moving', () => {
  const base = hall(0);
  const signs = install(base, ['6.all.1']);
  const board = { ...base, riders: [{ ...base.riders[0], offset: 18 }] };
  const exact = trace(board, signs, false, 0);
  assert.equal(exact.steps[1].depart, 30);
  assert.equal(exact.steps[1].arrive, 44);
  const held = trace(base, signs, true, 0);
  assert.equal(held.reason, 'closed');
  assert.equal(held.blocked.to, 1);
  assert.equal(held.time, 42);
  assert.equal(held.steps.length, 1);
});

test('an inaccessible staircase, late arrival and wrong exit remain distinct failures', () => {
  const board = hall(3);
  const signs = install(board, ['11.all.12']);
  const stroller = trace(board, signs, true, 1);
  assert.equal(stroller.start, 8);
  assert.equal(stroller.reason, 'stairs');
  const other = hall(2);
  assert.equal(trace(other, install(other, ['6.all.12']), false, 0).reason, 'wrong');
  const late = { ...board, riders: [{ ...board.riders[0], due: 10 }] };
  assert.equal(trace(late, [], false, 0).reason, 'late');
});

test('solver verifies elapsed seconds, legal sign supply and each complete route on both clocks', () => {
  const targets = [[100,156], [85,147], [80,109], [109,126], [106,136], [99,114], [87,119], [85,113]];
  for (let level = 0; level < hallCount; level++) {
    const board = hall(level);
    for (const hold of [false, true]) {
      const answer = solve(board, [], hold);
      assert.equal(answer.seconds, targets[level][Number(hold)]);
      const signs = install(board, answer.keys);
      const report = simulate(board, signs, hold);
      assert.ok(report.done);
      assert.equal(report.seconds, answer.seconds);
      assert.ok(signs.length <= board.budget);
      for (const path of report.paths) {
        assert.equal(path.node, path.rider.goal);
        assert.ok(path.time <= path.rider.due);
        assert.equal(path.time, path.start + path.steps.reduce((sum, s) => sum + s.edge.duration, 0));
        assert.ok(path.steps.every(s => !s.edge.stairs || !path.rider.stepFree));
      }
    }
  }
});

test('every hinted route survives save, reload, undo and replacement', () => {
  for (let level = 0; level < hallCount; level++) {
    for (const hold of [false, true]) {
      let saved = null;
      const open = () => wayfinding(level, hold, saved, d => { saved = d; });
      let game = open();
      for (let i = 0; i < game.board.budget && !game.result; i++) {
        const key = game.hint();
        assert.ok(readSign(key));
        assert.ok(game.place(key).signs);
        const restored = open();
        assert.deepEqual(restored.report, game.report);
        game = restored;
      }
      assert.ok(game.result);
      assert.equal(game.result.moves, game.signs.length);
      assert.equal(game.hint(), null);
      const key = saved.log.at(-1);
      assert.ok(game.undo());
      assert.equal(game.result, null);
      game.place(key);
      assert.equal(game.result.moves, game.signs.length + 2);
    }
  }
});

test('a bad loop can be cleared and a bounded checkpoint preserves long editing sessions', () => {
  let saved = null;
  const game = wayfinding(0, false, null, d => { saved = d; });
  for (let i = 0; i < 200; i++) assert.ok(game.place(i % 2 ? '6.all.5' : '6.all.1').signs);
  assert.equal(saved.log.length, 96);
  assert.equal(saved.base.length, 1);
  assert.ok(JSON.stringify(saved).length <= 16384);
  const next = wayfinding(0, false, saved, () => {});
  assert.equal(next.hint(), 'clear.6');
  next.place(next.hint());
  assert.equal(next.signs.length, 0);
  assert.ok(readSign(next.hint()));
});

test('malformed or future journals remain untouched during practice', () => {
  const valid = { v: 1, level: 0, hold: true, base: [], log: [], count: 2 };
  for (const patch of [
    { v: 2 }, { future: true }, { level: 3 }, { hold: false }, { count: -1 },
    { base: ['clear.1'] }, { log: ['7.all.12'] }, { log: ['7.1.8'] },
    { log: ['6.all.1', '6.all.1'] }, { log: [null] }, { log: ['06.all.1'] }
  ]) {
    const data = { ...valid, ...patch };
    assert.equal(restore(hall(0), true, data), null);
    const game = wayfinding(0, true, data, () => assert.fail('Unexpected save'));
    assert.equal(game.practice, true);
    game.place(game.hint());
    game.undo();
  }
});
