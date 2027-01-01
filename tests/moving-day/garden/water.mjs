import test from 'node:test';
import assert from 'node:assert/strict';
import { flow, glyph, nearest, pipes, rotate, routings, terrace, turnCount }
  from '../../../public/journey/moving-day/garden/water.js';

test('pipe rotation is clockwise, reversible on a full turn and preserves port counts', () => {
  for (const [name, start] of Object.entries(pipes)) {
    assert.equal(glyph[start], name);
    let mask = start;
    for (let turn = 0; turn < 4; turn++) {
      mask = rotate(mask);
      assert.ok(glyph[mask]);
      assert.equal(mask.toString(2).split('1').length, start.toString(2).split('1').length);
    }
    assert.equal(mask, start);
  }
  assert.equal(rotate(pipes['┌']), pipes['┐']);
  assert.equal(rotate(pipes['┼']), pipes['┼']);
});

test('terraces require a unique water source, valid pots and rectangular rows', () => {
  for (const rows of [[], ['*..'], ['*.B'], ['*AA'], ['**A'], ['A??'], ['*A', '...']]) {
    assert.throws(() => terrace(rows));
  }
});

test('a pot consumes flow and cannot relay it down the line', () => {
  const layout = terrace(['*─A─B']);
  const water = flow(layout, layout.initial);
  assert.equal(water.wet, 1);
  assert.deepEqual([...water.distance], [0, 1, 2, -1, -1]);
});

test('neighbors match both ports with no right-edge wrapping or diagonal jumps', () => {
  const layout = terrace(['..*', 'A│─', '.B.']);
  const water = flow(layout, layout.initial);
  assert.equal(water.wet, 0);
  assert.equal(water.distance[3], -1);
  assert.equal(water.distance[5], -1);
  const changed = layout.initial.slice();
  changed[5] = pipes['┘'];
  assert.equal(flow(layout, changed).wet, 0);
  changed[4] = pipes['┬'];
  assert.equal(flow(layout, changed).wet, 3);
});

test('cycles and overlapping feeds visit a crop only once via its shortest connection', () => {
  const layout = terrace(['*┬┐', '├┼┤', '└┴A']);
  const water = flow(layout, layout.initial);
  assert.equal(water.wet, 1);
  assert.equal(water.distance.at(-1), 4);
  assert.equal(water.distance[4], 2);
});

test('orientation costs reflect click counts, accounting for straight pipe symmetry', () => {
  const layout = terrace(['*┌─A']);
  const after = layout.initial.slice();
  after[1] = pipes['└'];
  after[2] = pipes['│'];
  assert.equal(turnCount(layout, layout.initial, after), 4);
  assert.equal(turnCount(layout, after, layout.initial), 2);
});

test('frontier routing agrees with exhaustive enumeration on branching and cyclic plans', () => {
  for (const rows of [
    ['..A..', '..─..', 'B│*│C'],
    ['*┬A', '├┼┤', 'B┴C'],
    ['..A..', 'B┬┤┐C', '..*..'],
    ['*─A', '│..', '└─B']
  ]) {
    const plan = terrace(rows);
    const cases = routings(plan);
    const before = plan.initial.map((n, i) => plan.editable.includes(i) ? rotate(n) : n);
    const board = plan.initial.slice();
    const optimum = new Map();
    function explore(index) {
      if (index === plan.editable.length) {
        const mask = flow(plan, board).wet;
        const cost = turnCount(plan, before, board);
        optimum.set(mask, Math.min(optimum.get(mask) ?? Infinity, cost));
        return;
      }
      const tile = plan.editable[index];
      for (const angle of plan.options[tile]) {
        board[tile] = angle;
        explore(index + 1);
      }
    }
    explore(0);
    assert.deepEqual(new Set(cases.keys()), new Set(optimum.keys()));
    for (const [mask, choices] of cases) {
      const route = nearest(plan, before, choices);
      assert.equal(flow(plan, route.board).wet, mask);
      assert.equal(route.cost, optimum.get(mask));
    }
  }
});
