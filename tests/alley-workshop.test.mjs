import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { assess, blank, construct, legalFlag, problem, template, CELL_COUNT } from '../public/journey/alley/blueprint.js';
import { describe, readPlan, share } from '../public/journey/alley/plan-code.js';
import { drafting, studioFor } from '../public/journey/alley/drafting.js';
import { outing, readNotebook } from '../public/journey/alley/notebook.js';
import { replay } from '../public/journey/alley/day.js';
import { buildScene } from '../public/journey/alley/scene.js';
import { compactRenderer } from '../public/journey/alley/batch.js';

for (const night of [false, true]) {
  for (let weather = 0; weather < 4; weather++) {
    test((night ? 'escort' : 'daylight') + ' template survives code exchange, weather ' + weather, () => {
      const plan = template(night);
      plan.weather = weather;
      const sent = share(plan);
      assert.ok(sent.code);
      const received = readPlan(' ' + sent.code.toLowerCase() + '\n');
      assert.deepEqual(received.plan, plan);
      assert.deepEqual(received.steps, sent.steps);
      const result = replay(received.block, sent.steps);
      assert.equal(result.state.result, 'home');
      const game = outing(received.block);
      for (const step of sent.steps) assert.ok(game.play(step).next);
      assert.deepEqual(game.record, sent.steps);
      game.restart();
      assert.deepEqual(game.record, sent.steps);
      assert.equal(readNotebook({ workshop: { trail: [], best: sent.steps } }), null);
    });
  }

  test('detect any single-character typo before importing ' + (night ? 'night' : 'day') + ' plan', () => {
    const valid = describe(template(night));
    for (let i = 0; i < valid.length; i++) {
      for (const symbol of '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ') {
        if (symbol === valid[i]) continue;
        const damaged = valid.slice(0, i) + symbol + valid.slice(i + 1);
        assert.equal(readPlan(damaged).error, 'badBlueprint');
      }
    }
  });
}

test('codes reject arbitrary inputs and completed-looking but impossible challenges', () => {
  for (const text of [null, 2, {}, [], 'CAT1-', 'CAT1-' + '0'.repeat(42), '0'.repeat(10000)]) {
    assert.equal(readPlan(text).error, 'badBlueprint');
  }
  const impossible = template(false);
  impossible.limit = 0;
  assert.equal(share(impossible).error, 'noFinish');
  assert.equal(readPlan(describe(impossible)).error, 'noFinish');
  const lost = blank(true);
  lost.cells[0] = [1, 1];
  lost.cells[1] = [1, 6];
  lost.cells[19] = [1, 2];
  assert.deepEqual(assess(lost), { error: 'noLanding', cells: [19] });
  lost.cells[0] = [1, 0];
  lost.cells[18] = [1, 1];
  assert.equal(assess(lost).error, 'shortLegs');
});

test('draft changes are reversible, distinct and cannot mutate the selected snapshot', () => {
  const a = drafting();
  const initial = a.plan;
  const result = a.inspect();
  assert.equal(a.inspect(), result);
  assert.ok(a.save(0));
  a.focus(12);
  a.paint(0);
  assert.equal(a.inspect().error, 'needSun');
  assert.ok(a.undo());
  assert.deepEqual(a.plan, initial);
  assert.equal(a.selected, 12);
  assert.ok(a.redo());
  assert.ok(a.restore(0));
  assert.deepEqual(a.plan, initial);
  assert.equal(a.canRedo, false);
  a.slots[0].cells[0][0] = 0;
  assert.deepEqual(a.slots[0], initial);
  a.plan.cells.length = 0;
  assert.deepEqual(a.plan, initial);
  assert.equal(a.restore(1), false);
  assert.equal(a.save(-1), false);
  assert.equal(a.focus(CELL_COUNT), false);
  assert.equal(a.paint(99), false);
  assert.equal(a.change('night', 1), false);
  assert.equal(a.change('limit', .5), false);
  assert.deepEqual(a.plan, initial);
});

test('moving the start is atomic and a reversal restores both endpoints', () => {
  const a = drafting();
  const initial = a.plan;
  a.focus(1);
  a.mark(1);
  assert.deepEqual(a.plan.cells[1], [6, 1]);
  assert.deepEqual(a.plan.cells[10], [1, 0]);
  assert.equal(problem(a.plan), null);
  a.undo();
  assert.deepEqual(a.plan, initial);
  a.mark(2);
  assert.equal(a.inspect().error, 'flatFinish');
  a.paint(8);
  assert.equal(problem(a.plan), null);
  a.swap(0);
  assert.equal(a.selected, 0);
  assert.deepEqual(a.plan.cells[0], [8, 2]);
  const saved = a.plan;
  a.mirror(true);
  assert.equal(a.selected, 4);
  a.mirror(true);
  a.mirror(false);
  a.mirror(false);
  assert.deepEqual(a.plan, saved);
});

test('weather and turn changes invalidate verification without losing the previous code', () => {
  const a = drafting();
  const first = a.inspect();
  assert.equal(first.steps.length, 16);
  a.change('limit', 0);
  assert.equal(a.inspect().error, 'noFinish');
  a.change('limit', 1);
  assert.equal(a.inspect().steps.length, 14);
  a.change('weather', 1);
  assert.notEqual(a.inspect().code, first.code);
  assert.equal(a.importCode(first.code).code, first.code);
  assert.equal(a.inspect().block.turns, 20);
  assert.ok(a.undo());
  assert.equal(a.plan.limit, 1);
});

test('draft failure and import are isolated across players and city saves', () => {
  const city = { core: { saved: { cities: { 부산: 123 } } } };
  const a = studioFor(city), b = studioFor({});
  const before = a.plan;
  assert.equal(a.importCode('CAT1-').error, 'badBlueprint');
  assert.deepEqual(a.plan, before);
  assert.equal(a.canUndo, false);
  a.reset(true);
  assert.equal(studioFor(city), a);
  assert.deepEqual(b.plan, before);
  assert.deepEqual(city.core.saved, { cities: { 부산: 123 } });
  for (let n = 0; n < 100; n++) a.change('weather', n % 4);
  let count = 0;
  while (a.undo()) count++;
  assert.equal(count, 64);
});

test('reject illegal combinations and overly crowded sets before compiling geometry', () => {
  assert.equal(legalFlag(true, 4), false);
  assert.equal(legalFlag(false, 8), false);
  for (const cell of [[0, 2], [0, -1], [1, 10], [9, 0], [1, 1, 2], null, '12']) {
    const plan = template(false);
    plan.cells[3] = cell;
    assert.equal(construct(plan).error, 'badBlueprint');
  }
  const plan = template(true);
  for (const i of [1, 2, 5, 7, 8]) plan.cells[i] = [1, 7];
  assert.equal(problem(plan), 'signalLimit');
  plan.cells.fill([4, 0]);
  assert.equal(problem(plan), 'placeLimit');
});

test('densest wall, porch and car combinations fit the WebGL buffers', () => {
  const plan = blank(true);
  const types = [8, 8, 8, 8, 1, 5, 5, 5, 5, 4, 4, 4, 6, 6, 6, 6];
  const markers = [1, 2, 6, 0, 0, 7, 8, 7, 8, 9, 9, 9, 0, 0, 0, 0];
  plan.cells = plan.cells.map((_, i) => [types[i] ?? 0, markers[i] ?? 0]);
  const { block } = construct(plan);
  const packed = compactRenderer(T, { render() {}, setSize() {} });
  const view = buildScene(T, packed, block);
  view.resize(770, 555);
  for (let turn = 0; turn < 4; turn++) {
    view.draw({ at: block.start, kitten: block.kitten, turn, trust: 0 });
    assert.ok(packed.bytes < 1_700_000, String(packed.bytes));
  }
  view.dispose();
  packed.dispose();
});
