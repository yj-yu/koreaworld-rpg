import test from 'node:test';
import assert from 'node:assert/strict';
import { assess, construct, problem, template } from '../public/journey/alley/blueprint.js';
import { drafting } from '../public/journey/alley/drafting.js';
import { describe, share, readPlan } from '../public/journey/alley/plan-code.js';
import { morning, replay, choice } from '../public/journey/alley/day.js';
import { observations, suspects } from '../public/journey/alley/tracking.js';
import { periodOf, readings, setPeriod } from '../public/journey/alley/case-design.js';

for (let weather = 0; weather < 4; weather++) {
  test('share a playable mystery across devices in weather ' + weather, () => {
    const plan = template('search');
    plan.weather = weather;
    const { code, steps } = share(plan);
    assert.match(code, /^CAT2-/);
    const copy = readPlan(' ' + code.toLowerCase() + '\n');
    assert.deepEqual(copy.plan, plan);
    assert.deepEqual(copy.steps, steps);
    const { state } = replay(copy.block, steps);
    assert.equal(state.result, 'home');
    assert.equal(state.at, copy.block.search.hidden);
    assert.equal(copy.block.custom, true);
    assert.equal(copy.block.kitten, undefined);
    assert.equal(suspects(copy.block, state.found).length, 1);
    assert.equal(observations(copy.block, 0).some(row => row.value !== undefined), false);
    assert.ok(copy.block.search.stations.every(s => s.note));
  });
}

test('each minimal solution is sufficient and removing any one clue breaks it', () => {
  const { block, evidence } = assess(template('search'));
  const { stations, hidden } = block.search;
  assert.equal(evidence.total, 9);
  assert.equal(evidence.alternatives.length, 2);
  for (const combination of evidence.alternatives) {
    const bits = combination.map(at => 1 << stations.findIndex(s => s.at === at));
    const mask = bits.reduce((a, b) => a | b);
    assert.deepEqual(suspects(block, mask), [hidden]);
    for (const bit of bits) assert.ok(suspects(block, mask ^ bit).length > 1);
  }
  for (const clue of evidence.readings) {
    assert.equal(clue.needed, evidence.alternatives.every(list => list.includes(clue.at)));
  }
});

test('an answer exposed by a single observation cannot be shared by constructing a code by hand', () => {
  const plan = template('search');
  plan.cells[16] = [1, 0];
  const result = share(plan);
  assert.equal(result.error, 'caseSpoiler');
  assert.deepEqual(result.cells, [7]);
  assert.equal(result.code, undefined);
  assert.equal(readPlan(describe(plan)).error, 'caseSpoiler');
});

test('suggested repairs preserve clue windows, placements and undo history', () => {
  const draft = drafting();
  draft.reset('search');
  draft.focus(7);
  draft.mark(11);
  const ambiguous = draft.plan;
  const result = draft.inspect();
  assert.equal(result.error, 'caseAmbiguous');
  assert.ok(result.suggestions.length);
  assert.equal(draft.revise(15, 'bell'), false);
  assert.equal(draft.revise(7, 'not-a-kind'), false);
  for (const { cell, kind } of result.suggestions) {
    assert.ok(draft.inspect().suggestions.some(s => s.cell === cell && s.kind === kind));
    assert.ok(draft.revise(cell, kind));
    assert.equal(periodOf(draft.plan.cells[cell][1]), periodOf(ambiguous.cells[cell][1]));
    assert.deepEqual(draft.plan.cells.map(c => c[0]), ambiguous.cells.map(c => c[0]));
    assert.ok(draft.inspect().code);
    assert.ok(draft.undo());
    assert.deepEqual(draft.plan, ambiguous);
  }
  draft.inspect();
  draft.change('limit', 0);
  const stale = result.suggestions[0];
  assert.equal(draft.revise(stale.cell, stale.kind), false);
});

test('distinct halves have no overlapping turn and are replayed at the selected length', () => {
  for (const limit of [0, 1, 2, 3]) {
    const plan = template('search');
    plan.limit = limit;
    const { block } = construct(plan);
    const split = block.turns / 2;
    const state = at => ({ ...morning(block), at });
    for (const turn of [split - 1, split]) {
      const early = choice(block, { ...state('plot5'), turn }, 'investigate');
      const late = choice(block, { ...state('plot11'), turn }, 'investigate');
      assert.equal(early.error, turn < split ? undefined : 'wrongLight');
      assert.equal(late.error, turn < split ? 'wrongLight' : undefined);
    }
  }
});

test('case markers cannot leak into other modes or create an unbounded search', () => {
  for (const night of [false, true]) {
    const plan = template(night);
    assert.equal(readPlan(describe(plan).replace('CAT1-', 'CAT2-')).error, 'badBlueprint');
    plan.cells[1][1] = 11;
    assert.equal(problem(plan), 'badBlueprint');
  }
  const p = template('search');
  assert.equal(readPlan(describe(p).replace('CAT2-', 'CAT1-')).error, 'badBlueprint');
  assert.equal(problem({ ...p, night: true }), 'badBlueprint');
  for (const marker of [2, 6, 8, 23, -1, 12.5, '13', null]) {
    const bad = structuredClone(p);
    bad.cells[7][1] = marker;
    assert.equal(problem(bad), 'badBlueprint');
  }
  p.cells[1][1] = 12;
  p.cells[2][1] = 14;
  assert.equal(problem(p), 'caseStationCount');
  for (const i of [1, 2, 5, 7, 11]) p.cells[i][1] = 0;
  assert.equal(problem(p), 'caseStationCount');
});

test('slot restore, mirror, erase and reassignment do not duplicate the hidden friend', () => {
  const d = drafting();
  d.reset('search');
  const sample = d.plan;
  d.save(0);
  d.mirror(true);
  assert.equal(d.plan.cells[11][1], 10);
  d.focus(0);
  d.mark(10);
  assert.equal(d.plan.cells[11][1], 0);
  d.paint(0);
  assert.equal(d.inspect().error, 'caseEndpoints');
  d.reset('search', true);
  assert.equal(d.plan.search, true);
  d.reset(true);
  d.restore(0);
  assert.deepEqual(d.plan, sample);
  assert.equal(d.importCode('CAT2-broken').error, 'badBlueprint');
  assert.deepEqual(d.plan, sample);
  for (const [i, kind] of readings.entries()) {
    for (let p = 0; p < 3; p++) {
      const plan = template('search');
      plan.cells[5][1] = setPeriod(11 + i, p);
      const station = construct(plan).block.search.stations[0];
      assert.equal(station.kind, kind);
      assert.equal(!!station.window, p !== 0);
    }
  }
});
