import assert from 'node:assert/strict';
import test from 'node:test';
import { models } from '../../public/journey/light/shadow/index.js';
import { project } from '../../public/journey/light/shadow/theatre.js';
import { punch, open } from '../../public/journey/light/shadow/stencil.js';
import { passes, shadow, beam, sensors, sample } from '../../public/journey/light/shadow/penumbra.js';
import { experiment, initial, move, nearest, valid } from '../../public/journey/light/shadow/mechanism.js';

for (const [mode, build] of models.entries()) {
  test('shadow ' + mode + ' all authored starts, alternatives, restore, and shortest guidance', () => {
    for (let level = 0; level < 8; level++) {
      const model = build(level);
      const { controls, solutions } = model;
      assert.ok(solutions.length);
      for (const state of solutions) {
        assert.ok(valid(controls, state));
        const view = model.read(state);
        assert.ok(view.solved);
        assert.equal(view.total, view.count);
      }
      let saved = null;
      const results = [];
      const play = () => experiment(model, mode, level, saved,
        data => { saved = JSON.parse(JSON.stringify(data)); }, result => results.push(result));
      let game = play();
      const turns = game.hint().distance;
      assert.ok(turns > 0 && turns <= 80);
      for (let i = 0; i < turns; i++) {
        assert.ok(!game.view.solved);
        const { distance, index, direction } = game.hint();
        assert.equal(distance, turns - i);
        assert.ok(game.turn(index, direction));
        if (saved) {
          game.close();
          assert.ok(!game.turn(index, -direction));
          game = play();
          assert.ok(!game.readOnly);
          assert.equal(game.moves, i + 1);
        }
      }
      assert.equal(saved, null);
      assert.deepEqual(results, [{ moves: turns }]);
      assert.ok(game.finished && game.view.solved);
      assert.ok(!game.undo() && !game.restart() && !game.turn(0, 1));
    }
  });

  test('shadow ' + mode + ' physical solver agrees with exhaustive search on small boards', () => {
    for (const level of [0, 1, 2, 3]) {
      const { controls, solutions, read } = build(level);
      const state = initial(controls);
      const found = [];
      function visit(index) {
        if (index === controls.length) {
          if (read(state).solved) found.push(state.join());
          return;
        }
        for (let i = 0; i < controls[index].length; i++) {
          state[index] = i;
          visit(index + 1);
        }
      }
      visit(0);
      assert.deepEqual(solutions.map(a => a.join()).sort(), found.sort());
    }
  });
}

test('lamp displacement inverts, puppet displacement magnifies, all distances checked', () => {
  assert.deepEqual(project(5, 40, 0), { height: 60, scale: 3, center: -10 });
  assert.equal(project(5, 40, 5).center, 5);
  assert.equal(project(5, 120, -3).center, -3);
  for (const d of [NaN, 0, 121, Infinity]) assert.throws(() => project(0, d, 0), RangeError);
});

test('mask flip precedes clockwise rotation, and the high corner survives 49-bit operations', () => {
  const sheet = ['.xx', 'xxx', 'xxx'];
  assert.equal(punch(sheet, 1, true), 256n);
  assert.equal(punch(sheet, 1, false), 4n);
  assert.ok(open(punch(['.xxxxxx', ...Array(6).fill('xxxxxxx')], 2, false), 48));
  assert.throws(() => punch(['.x'], 1, true));
  assert.throws(() => punch(['?'], 0, false));
});

test('two-source silhouettes match continuous boundaries including grazing hits', () => {
  for (const lamp of [-5, -1, 0, 2, 4]) for (let depth = 1; depth < 12; depth++) {
    const blade = { x: 2, width: 5, depth };
    const [lo, hi] = shadow(lamp, blade);
    for (const sensor of sensors) {
      assert.equal(passes(lamp, sensor, blade), sensor < lo - 1e-9 || sensor > hi + 1e-9);
    }
  }
  const near = { x: 0, depth: 4, width: 4 };
  const far = { ...near, depth: 6 };
  assert.equal(beam(0, 1, [far, near]).stopped, near);
  assert.equal(beam(0, 3, [near]).stopped, near);
  assert.equal(beam(0, 4, [near]).stopped, null);
  assert.deepEqual(sample([-2, 2], [far]).slice(6, 11), [1, 1, 0, 2, 2]);
  assert.throws(() => shadow(1, { ...near, depth: 12 }));
});

test('ring wrap, invalid detents, truncated history and divergent undo branches', () => {
  const model = models[1](2);
  const start = initial(model.controls);
  assert.equal(move(model.controls, [0], 0, -1)[0], 3);
  assert.equal(move(model.controls, start, 0, 2), null);
  assert.equal(move(model.controls, start, -1, 1), null);
  assert.equal(nearest(model.controls, start, [start]).distance, 0);
  let saved;
  const load = () => experiment(model, 1, 2, saved, value => { saved = value; }, assert.fail);
  let game = load();
  for (let i = 0; i < 145; i++) game.turn(0, 1);
  assert.equal(saved.frames.length, 100);
  assert.ok(JSON.stringify(saved).length < 16384);
  game = load();
  assert.equal(game.moves, 145);
  assert.ok(game.undo() && game.redo() && game.undo() && game.turn(1, 1));
  assert.ok(!game.redoable);
  assert.ok(game.restart());
  assert.equal(saved, null);
});

test('unknown versions, impossible history and cross-room drafts are never overwritten', () => {
  const model = models[1](0);
  const good = { v: 1, mode: 1, level: 0, frames: [[0]], cursor: 0, offset: 0 };
  for (const change of [{ v: 2 }, { mode: 2 }, { level: 1 }, { extra: true }, { cursor: -1 },
    { frames: [[0], [2]] }, { frames: [[0], [1]] }, { frames: [[NaN]] }, { frames: [[3]] }]) {
    const game = experiment(model, 1, 0, { ...good, ...change }, assert.fail, assert.fail);
    assert.ok(game.readOnly);
    game.turn(0, 1);
    assert.ok(game.finished);
  }
});
