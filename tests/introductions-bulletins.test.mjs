import test from 'node:test';
import assert from 'node:assert/strict';
import { bulletins } from '../public/god/introductions/bulletins.js';
import { forecast, dispatch } from '../public/god/introductions/contingency.js';
import { journeys } from '../public/god/introductions/evidence.js';

// Join independently completed journeys by their entire common prefix.
// This reference does not discard dominated visits or cache subproblems.
function oracle(event) {
  const maps = event.outcomes.map(outcome => {
    const table = new Map();
    for (const state of journeys({ ...outcome, passes: event.passes })) {
      const prefix = state.path.slice(0, event.fork);
      assert.ok(prefix.every(l => !l.errand && !l.wait && !outcome.noBike?.includes(l.to)));
      const id = prefix.map(l => l.key).join('/');
      const slack = outcome.deadline - state.time;
      table.set(id, Math.max(slack, table.get(id) ?? -1));
    }
    return table;
  });
  const results = [];
  for (const [prefix, a] of maps[0]) {
    const b = maps[1].get(prefix);
    if (b !== undefined) results.push([Math.min(a, b), a + b]);
  }
  return results.sort(([a, x], [b, y]) => b - a || y - x)[0];
}

for (const event of bulletins) {
  test(event.title[1] + ' maximizes the smaller time reserve, then their sum', () => {
    const solver = forecast(event);
    const { trunk, tails, margin, total } = solver.optimum();
    assert.deepEqual([margin, total], oracle(event));
    const view = solver.inspect(trunk, tails);
    assert.equal(view.margin, margin);
    assert.ok(margin >= 0);
    assert.equal(view.branches[0].slack + view.branches[1].slack, total);
    assert.ok(view.branches.every(b => b.result === 'done'));
    for (const { state } of view.branches) {
      assert.deepEqual(state.path.slice(0, event.fork), view.start.path);
      assert.equal(state.passes, event.passes - state.path.filter(l => l.ride).length);
    }
  });
  test(event.title[1] + ' can be solved by following one hint at a time', () => {
    const desk = dispatch(event);
    for (const side of [1, 0]) {
      for (let i = 0; i < 6; i++) {
        const tip = desk.guide(side);
        assert.equal(tip.undo, 0);
        if (!tip.leg) break;
        assert.ok(desk.move(tip.side, tip.leg.key));
      }
      assert.equal(desk.snapshot().branches[side].result, 'done');
    }
    const full = desk.snapshot();
    assert.equal(full.high, full.optimum);
    assert.ok(desk.back(1));
    assert.deepEqual(desk.snapshot().branches[0], full.branches[0]);
    assert.equal(desk.snapshot().margin, null);
    assert.ok(desk.undo());
    assert.ok(desk.back(null));
    assert.equal(desk.snapshot().branches.length, 0);
    assert.ok(desk.undo());
    assert.deepEqual(desk.snapshot().branches, full.branches);
    assert.ok(desk.redo());
    assert.ok(desk.recall());
    assert.deepEqual(desk.snapshot(), full);
  });
}

test('reject mismatched phases, malformed visits and impossible rewinds without discarding redo', () => {
  const event = bulletins[0];
  const solver = forecast(event);
  const desk = dispatch(event);
  const plan = solver.optimum();
  assert.equal(solver.inspect([], plan.tails), null);
  assert.equal(solver.inspect(plan.trunk, [[], ['invalid']]), null);
  assert.equal(solver.inspect(plan.trunk, [[]]), null);
  assert.equal(solver.inspect([...plan.trunk, '4.0.0'], [[], []]), null);
  assert.equal(desk.move(0, plan.trunk[0]), false);
  assert.ok(desk.move(null, plan.trunk[0]));
  assert.equal(desk.move(null, '4.0.0'), false);
  assert.equal(desk.move(2, '4.0.0'), false);
  assert.ok(desk.undo());
  assert.equal(desk.back(null), false);
  assert.equal(desk.move(null, '1.0.1'), false);
  assert.ok(desk.redo());
  assert.equal(desk.recall(), false);
  assert.equal(desk.back(0, -1), false);
});

test('distinguish a doomed common start from a repairable local mistake', () => {
  const desk = dispatch(bulletins[0]);
  assert.ok(desk.move(null, '3.1.0'));
  const tip = desk.guide(0);
  assert.equal(tip.side, null);
  assert.equal(tip.undo, 1);
  assert.ok(desk.back(null, tip.undo));
  assert.ok(desk.move(null, tip.leg.key));
  assert.ok(desk.move(0, '5.2.0'));
  assert.equal(desk.guide(0).side, 0);
  assert.equal(desk.guide(0).undo, 1);
  assert.equal(desk.guide(1).undo, 0);
  assert.ok(desk.undo());
  assert.ok(desk.move(0, '4.0.0'));
  assert.equal(desk.redo(), false);
});
