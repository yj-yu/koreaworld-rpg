import test from 'node:test';
import assert from 'node:assert/strict';
import { conflict, inspect, planner, assignmentBoard } from '../public/god/introductions/allocation.js';

const visit = (id, start, end = start + 10) => ({ id, start, end });
const trip = (id, start, tickets = 0, metres = 100, finish = start + 10) =>
  ({ visits: [visit(id, start)], finish, tickets, metres });
const stage = {
  deadline: 60, budget: 2,
  jobs: [
    { menu: [trip('a', 0), trip('b', 10, 1), trip('c', 30, 0)] },
    { menu: [trip('a', 5), trip('b', 19, 2), trip('a', 45, 0)] },
    { menu: [trip('c', 23), trip('a', 20), trip('d', 51)] },
  ],
};

test('a guest can leave on the same minute another visitor arrives', () => {
  assert.equal(conflict(trip('x', 5), trip('x', 15)), null);
  assert.equal(conflict(trip('x', 5), trip('y', 6)), null);
  assert.deepEqual(conflict(trip('x', 5), trip('x', 14)), { id: 'x', start: 14, end: 15 });
  assert.deepEqual(inspect(stage, [0, 0, 0]).clashes,
    [{ left: 0, right: 1, id: 'a', start: 5, end: 10 }]);
  const bad = inspect(stage, [1, 1, 2]);
  assert.equal(bad.short, 1);
  assert.equal(bad.late, 1);
  assert.equal(bad.clashes.length, 1);
  assert.equal(bad.ok, false);
});

test('a slower choice can be the only one keeping a later appointment free', () => {
  const s = { deadline: 40, budget: 0, jobs: [
    { menu: [trip('x', 0), trip('y', 15)] },
    { menu: [trip('x', 0)] },
  ] };
  assert.deepEqual(planner(s).alternatives([0, 0])[0].picks, [1, 0]);
  assert.deepEqual(planner(s).alternatives([0, 0], [0]), []);
});

function brute(s, current, locks) {
  const points = [];
  function enumerate(picks) {
    const i = picks.length;
    if (i < s.jobs.length) {
      s.jobs[i].menu.forEach((_, j) => {
        if (!locks.includes(i) || j === current[i]) enumerate([...picks, j]);
      });
      return;
    }
    const result = inspect(s, picks);
    if (result.ok) points.push([picks.filter((p, j) => p !== current[j]).length,
      result.finish, result.tickets, result.metres]);
  }
  enumerate([]);
  const kept = points.filter(a => !points.some(b =>
    b.every((v, i) => v <= a[i]) && b.some((v, i) => v < a[i])));
  return [...new Set(kept.map(p => p.join(',')))].sort();
}

test('compare every Pareto trade-off to independent cartesian search', () => {
  let seed = 77;
  function draw(n) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return Math.floor((seed / 2 ** 32) * n);
  }
  for (let trial = 0; trial < 150; trial++) {
    const jobs = Array.from({ length: 2 + draw(5) }, () => ({
      menu: Array.from({ length: 2 + draw(3) }, () => ({
        visits: [visit(draw(4), draw(30)), visit(draw(4), 40 + draw(15))],
        tickets: draw(3), finish: 65 + draw(16), metres: 100 + draw(30),
      })),
    }));
    const s = { jobs, budget: 1 + draw(9), deadline: 70 + draw(11) };
    const current = jobs.map(job => draw(job.menu.length));
    const locks = jobs.map((_, i) => i).filter(() => draw(4) === 0);
    const plans = planner(s).alternatives(current, locks);
    for (const plan of plans) {
      assert.equal(inspect(s, plan.picks).ok, true);
      for (const i of locks) assert.equal(plan.picks[i], current[i]);
    }
    assert.deepEqual(plans.map(p => [p.edits, p.finish, p.tickets, p.metres].join(',')).sort(),
      brute(s, current, locks), 'trial ' + trial);
  }
});

test('releasing locks requires an explicit choice, then one undo restores all locks', () => {
  const board = assignmentBoard(stage);
  board.pin(0);
  board.pin(1);
  board.pin(2);
  const before = board.snapshot();
  const offers = board.preview();
  assert.deepEqual(offers.map(o => o.removed), [[0], [1]]);
  assert.deepEqual(board.snapshot(), before);
  assert.ok(offers[0].apply());
  assert.ok(board.snapshot().ok);
  assert.deepEqual(board.snapshot().fixed, [1, 2]);
  assert.equal(offers[1].apply(), false);
  assert.ok(board.undo());
  assert.deepEqual(board.snapshot(), { ...before, redo: true });
  assert.ok(board.redo());
  assert.equal(board.snapshot().ok, true);
});

test('two independent clashes require releasing at least two pins', () => {
  const jobs = ['a', 'a', 'b', 'b'].map(id => ({ menu: [trip(id, 0), trip(id, 15)] }));
  const plans = planner({ ...stage, jobs }).release([0, 0, 0, 0], [0, 1, 2, 3]);
  assert.deepEqual(plans.map(p => p.removed), [[0, 2], [0, 3], [1, 2], [1, 3]]);
});

test('reject broken picks and stale or edited suggestions', () => {
  const board = assignmentBoard(stage);
  assert.throws(() => assignmentBoard(stage, Array(3)), RangeError);
  assert.equal(board.select(0, 9), false);
  assert.equal(board.select(-1, 0), false);
  assert.equal(board.pin('1'), false);
  const [first] = board.preview();
  first.picks.fill(-1);
  assert.ok(first.apply());
  assert.ok(board.snapshot().ok);
  assert.ok(board.undo());
  assert.ok(board.pin(1));
  assert.equal(board.select(1, 1), false);
  assert.equal(board.redo(), false);
  assert.equal(first.apply(), false);
  assert.ok(board.reset());
  assert.deepEqual(board.snapshot().fixed, []);
});

test('even a long session has a bounded undo history', () => {
  const board = assignmentBoard(stage);
  for (let i = 0; i < 130; ++i) board.pin(i % 3);
  let n = 0;
  while (board.undo()) n++;
  assert.equal(n, 100);
  assert.equal(board.snapshot().undo, false);
});
