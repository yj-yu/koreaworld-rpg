import * as T from 'three';
import { compactRenderer } from '../public/journey/alley/batch.js';
import { buildScene } from '../public/journey/alley/scene.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { assess, construct, limits, problem, template } from '../public/journey/alley/blueprint.js';
import { drafting } from '../public/journey/alley/drafting.js';
import { BOAT, PUMP, waterChart, tides, pumps, releases, withBehaviour } from '../public/journey/alley/flood-design.js';
import { describe, readPlan, share } from '../public/journey/alley/plan-code.js';
import { replay } from '../public/journey/alley/day.js';
import { depthAt, flooded } from '../public/journey/alley/high-water.js';
import { outing, readNotebook } from '../public/journey/alley/notebook.js';

for (const [tide, pattern] of tides.entries()) {
  test(pattern.title + ' reproduces the actual water, pump interval and pickups through a code round trip', () => {
    const plan = { ...template('flood'), tide };
    const result = share(plan);
    assert.match(result.code, /^CAT3-/);
    const restored = readPlan(result.code.toLowerCase());
    assert.deepEqual(restored.plan, plan);
    assert.deepEqual(restored.rescue, result.rescue);
    const { block, steps, rescue } = restored;
    const { events, state } = replay(block, steps);
    assert.equal(state.result, 'home');
    assert.equal(rescue.activation, steps.indexOf('drainWater') + 1);
    assert.ok(rescue.activation > 0);
    const chart = waterChart(block, rescue.activation);
    for (const { next } of events) {
      const point = chart[next.turn];
      assert.equal(point.remaining, next.pump);
      assert.equal(point.depth, depthAt(block, next.turn, next.pump));
      assert.equal(point.submerged.includes(block.byId.get(next.at).cell), false);
      const frame = rescue.timeline[next.turn - 1];
      assert.equal(frame.cell, block.byId.get(next.at).cell);
      assert.equal(frame.energy, next.energy);
    }
    for (const [i, pickup] of rescue.pickups.entries()) {
      assert.equal(steps[pickup.saved - 1], 'signal');
      assert.equal(events[pickup.saved - 1].event, 'rescued');
      assert.equal(events[pickup.saved - 1].next.at, block.flood.animals[i].at);
      if (pickup.deadline !== null) assert.ok(pickup.margin >= 0);
    }
    const game = outing(block);
    for (const action of steps) game.play(action);
    assert.equal(game.state.result, 'home');
    assert.equal(readNotebook({ workshop: { trail: steps, best: steps } }), null);
  });
}

test('a temporary low tide reopens pavement without reviving stranded animals', () => {
  const { block } = construct({ ...template('flood'), tide: 2 });
  const rows = waterChart(block);
  const [[, low], [highTurn], [ebbTurn], [returnTurn]] = block.flood.rises;
  assert.ok(low > 0);
  assert.ok(rows[highTurn].danger.includes(13));
  assert.ok(!rows[ebbTurn].danger.includes(13));
  assert.ok(rows[returnTurn].danger.includes(13));
  const stalled = replay(block, ['plot5', 'signal', 'plot1', 'plot7', 'watch', 'watch', 'watch']);
  assert.equal(stalled.state.result, 'night');
  assert.equal(stalled.events.at(-1).event, 'perchLost');
});

test('preview agrees with centimetre thresholds at activation and expiry for every duration', () => {
  for (const [limit, turns] of limits.entries()) {
    for (const [pump, { duration }] of pumps.entries()) {
      const { block } = construct({ ...template('flood'), tide: 3, limit, pump });
      const chart = waterChart(block, 1);
      assert.equal(chart.length, turns + 1);
      assert.equal(chart[0].remaining, 0);
      assert.equal(chart[1].remaining, duration);
      assert.equal(chart[duration].remaining, 1);
      assert.equal(chart[duration + 1].remaining, 0);
      for (const point of chart) {
        for (const pad of block.pads) {
          assert.equal(point.submerged.includes(pad.cell), flooded(pad, point.depth));
        }
      }
    }
  }
});

test('the preview cannot clear a course where the hidden animal floods too early', () => {
  const plan = { ...template('flood'), tide: 1, pump: 2 };
  plan.cells[13][0] = 1;
  const { block } = construct(plan);
  const before = JSON.stringify(plan);
  for (let i = 1; i <= block.turns; i++) waterChart(block, i);
  assert.equal(JSON.stringify(plan), before);
  assert.equal(assess(plan).error, 'noFinish');
  assert.equal(readPlan(describe(plan)).error, 'noFinish');
});

test('a valid plan bounds the number of passengers, briefing data and equipment', () => {
  const plan = template('flood');
  for (const bad of [{ night: true }, { search: true }, { tide: -1 }, { pump: 3 }, { release: '2' }, { tide: 4 }]) {
    assert.equal(problem({ ...plan, ...bad }), 'badBlueprint');
  }
  for (const [index, replacement, failure] of [
    [4, [1, BOAT], 'boatQuilt'], [7, [4, 0], 'needBoatPump'], [1, [2, PUMP], 'needBoatPump'],
    [2, [6, 25], 'needPassengers'], [2, [6, 10], 'badBlueprint'], [2, [6, 34], 'badBlueprint'],
  ]) {
    const invalid = structuredClone(plan);
    invalid.cells[index] = replacement;
    assert.equal(problem(invalid), failure);
  }
  const code = describe(plan);
  for (let i = 0; i < code.length; i++) {
    const broken = code.slice(0, i) + (code[i] === '0' ? '1' : '0') + code.slice(i + 1);
    assert.equal(readPlan(broken).error, 'badBlueprint');
  }
});

test('moving equipment, changing arrival times and restoring slots invalidate earlier verification', () => {
  const d = drafting();
  assert.equal(d.change('release', 1), false);
  d.reset('flood');
  const code = d.inspect().code;
  d.save(0);
  d.focus(2);
  d.mark(PUMP);
  assert.equal(d.plan.cells[7][1], 0);
  d.undo();
  d.focus(13);
  d.mark(withBehaviour(33, 0));
  assert.equal(construct(d.plan).block.flood.animals.at(-1).from, 0);
  d.undo();
  for (const [index, turn] of releases.entries()) {
    d.change('release', index);
    assert.equal(construct(d.plan).block.flood.animals.at(-1).from, turn);
  }
  d.change('tide', 2);
  assert.notEqual(d.inspect().code, code);
  d.reset('search');
  d.restore(0);
  assert.equal(d.inspect().code, code);
  d.reset('flood', true);
  assert.equal(d.inspect().error, 'needBoatPump');
  assert.equal(d.importCode(code).code, code);
});

test('a full rescue layout fits the shared scene budget with three passengers and three passers-by', () => {
  const plan = template('flood');
  const types = [8, 8, 8, 8, 7, 5, 5, 5, 5, 4, 4, 4, 6, 6, 6, 6];
  const markers = [1, 9, 9, 9, BOAT, PUMP, 25, 26, 27];
  plan.cells = plan.cells.map((_, i) => [types[i] ?? 0, markers[i] ?? 0]);
  const { block } = construct(plan);
  const packed = compactRenderer(T, { render() {}, setSize() {} });
  const scene = buildScene(T, packed, block);
  scene.resize(1280, 720);
  try {
    for (const found of [0, 1, 3, 7]) {
      scene.draw({ at: block.start, turn: 6, found, trust: 0, pump: 0 });
      assert.ok(packed.bytes < 1_700_000, String(packed.bytes));
    }
  } finally {
    scene.dispose();
    packed.dispose();
  }
});
