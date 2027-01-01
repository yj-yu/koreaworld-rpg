import test from 'node:test';
import assert from 'node:assert/strict';
import { columns, pitch, opaque, displacement, cast, build, hang, suggest } from '../../public/journey/light/night/terrace/curtain.js';
import { session } from '../../public/journey/light/night/terrace/session.js';
import { sun } from '../../public/journey/light/sun/solar.js';

test('terrace west light moves cutouts left and down, with displacement proportional to distance', () => {
  for (const hour of [14, 14.5, 15, 15.5, 16]) {
    const near = displacement(.5, hour);
    const far = displacement(2, hour);
    assert.equal(far.x, 4 * near.x);
    assert.equal(far.y, 4 * near.y);
    assert.ok(far.dx < 0 && far.dy < 0);
  }
  assert.throws(() => displacement(-1, 15));
  assert.throws(() => displacement(1, 12));
  assert.throws(() => displacement(1, 9));
});

test('cutout cell reflection occurs around the hook and respects both screen boundaries', () => {
  const row = ['#....'];
  const hook = [3, 1, .5];
  assert.equal(cast(row, false, hook, 14, 7), 1n);
  assert.equal(cast(row, true, hook, 14, 7), 16n);
  assert.equal(cast(row, false, [0, 1, .5], 14, 7), 0n);
  assert.equal(cast(row, true, [16, 1, .5], 14, 7), 0n);
  assert.equal(cast(row, false, [3, 0, .5], 14, 7), 0n);
  assert.equal(cast(row, false, [3, 8, .5], 14, 7), 0n);
});

test('every sampled projection matches an independent ray traced back through the paper', () => {
  for (let l = 0; l < 4; l++) {
    const { scene, rack, height, projections, options } = build(l);
    scene.hours.forEach((hour, moment) => {
      const sky = sun(hour, 1);
      scene.hooks.forEach(([x, y, distance], hook) => {
        const path = distance / -sky.east;
        for (const id of options) {
          const mask = projections[hook].get(id)[moment];
          const rows = rack[Math.abs(id) - 1].rows;
          for (let index = 0; index < columns * height; index++) {
            const horizontal = index % columns + path * sky.south / pitch - x;
            const vertical = Math.floor(index / columns) + path * sky.up / pitch - y;
            const u = Math.floor(2.5 + (id < 0 ? -horizontal : horizontal));
            const v = rows.length - 1 - Math.floor(vertical + .5);
            assert.equal(opaque(mask, index), rows[v]?.[u] === '#');
          }
        }
      });
    });
  }
});

test('placing a physical cutout swaps or replaces exactly one other, never duplicating paper', () => {
  const board = [1, -2, 0, 4];
  assert.deepEqual(hang(board, 0, 2), [2, 1, 0, 4]);
  assert.deepEqual(hang(board, 2, 2), [1, 0, 2, 4]);
  assert.deepEqual(hang(board, 1, 0), [1, 0, 0, 4]);
  assert.deepEqual(hang(board, 0, -1), [-1, -2, 0, 4]);
  assert.deepEqual(hang(board, 3, -3), [1, -2, 0, -3]);
  assert.deepEqual(board, [1, -2, 0, 4]);
  assert.throws(() => hang(board, -1, 1));
});

test('both early terrace scenes have exactly the solutions found by brute force', () => {
  for (let level = 0; level < 2; level++) {
    const model = build(level);
    const solutions = [];
    function visit(board) {
      if (board.length === model.start.length) {
        if (model.read(board).solved) solutions.push(board);
        return;
      }
      for (const id of model.options) {
        if (!board.some(other => Math.abs(other) === Math.abs(id))) visit([...board, id]);
      }
    }
    visit([]);
    assert.deepEqual(solutions, model.solutions);
  }
});

test('all four postcards have one complete casting and guidance recovers from arbitrary placements', () => {
  for (let level = 0; level < 4; level++) {
    const model = build(level);
    const solution = model.scene.casting;
    assert.deepEqual(model.solutions, [solution]);
    for (const hook of model.start.keys()) {
      assert.ok(!model.read(hang(solution, hook, 0)).solved);
      for (const id of model.options) {
        let board = hang(solution, hook, id);
        assert.ok(model.valid(board));
        for (let moves = 0; moves < board.length && !model.read(board).solved; moves++) {
          const hint = suggest(model, board);
          const fixed = board.map((n, i) => n === solution[i]);
          board = hang(board, hint.hook, hint.id);
          assert.ok(fixed.every((f, i) => !f || board[i] === solution[i]));
          assert.equal(hint.errors, model.read(board).errors);
        }
        assert.deepEqual(board, solution);
      }
    }
  }
});

test('terrace interruption, undo, redo and persistent completion for each scene', () => {
  for (let level = 0; level < 4; level++) {
    const model = build(level);
    let draft = null;
    const results = [];
    const play = () => session(model, level, draft,
      data => { draft = JSON.parse(JSON.stringify(data)); }, value => results.push(value));
    let game = play();
    assert.ok(!game.commit(0, 0) && !game.commit(0, 100) && !game.commit(100, 1));
    const moves = model.start.length;
    for (let i = 0; i < moves; i++) {
      const plan = game.hint();
      assert.ok(game.commit(plan.hook, plan.id));
      if (draft) {
        assert.ok(game.undo() && game.redo());
        game.close();
        assert.ok(!game.restart());
        game = play();
        assert.ok(!game.readOnly);
        assert.equal(game.moves, i + 1);
      }
    }
    assert.deepEqual(results, [{ moves }]);
    assert.ok(game.finished);
    assert.equal(draft, null);
    assert.equal(game.hint(), null);
    assert.ok(!game.undo() && !game.commit(0, 0));
  }
});

test('terrace preserves foreign, corrupt, solved and unreachable snapshots', () => {
  const model = build(0);
  const base = { version: 1, level: 0, cursor: 0, offset: 0, boards: [model.start] };
  for (const change of [{ version: 3 }, { level: 1 }, { later: 1 }, { boards: [] }, { boards: [[1, 1, 0]] },
    { boards: [[1, 0, 0]] }, { boards: [model.start, [1, 2, 0]] }, { boards: [model.start, [-1, 0, 0]] },
    { boards: [model.scene.casting], offset: 3 }, { offset: -1 }, { cursor: 1 }]) {
    const game = session(model, 0, { ...base, ...change }, assert.fail, assert.fail);
    assert.ok(game.readOnly);
    model.scene.casting.forEach((id, i) => game.commit(i, id));
    assert.ok(game.finished);
  }
});

test('bounded terrace history retains the move count and drops redo after a divergent edit', () => {
  const model = build(3);
  let draft;
  const play = () => session(model, 3, draft, value => { draft = value; }, assert.fail);
  const game = play();
  for (let i = 0; i < 143; i++) assert.ok(game.commit(0, i % 2 ? 1 : -1));
  assert.ok(JSON.stringify(draft).length < 16384);
  const loaded = play();
  assert.equal(loaded.moves, 143);
  assert.ok(loaded.undo() && loaded.redoable);
  assert.ok(loaded.commit(1, 2));
  assert.ok(!loaded.redoable);
  assert.ok(loaded.restart());
  assert.equal(draft, null);
});
