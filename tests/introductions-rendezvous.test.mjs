import test from 'node:test';
import assert from 'node:assert/strict';
import { begin, options, status } from '../public/god/introductions/encounter.js';
import { duets } from '../public/god/introductions/duets.js';
import { task, solve, assess, duetBook } from '../public/god/introductions/rendezvous.js';

const pathOf = state => state.path.map(l => l.key);
const toPaths = plan => plan.states.map(pathOf);

// Independent search: do not collapse arrival times, prefixes or guests.
// Use a direct product rather than the solver's minute index.
function all(stage, i) {
  const request = task(stage, i);
  const routes = [];
  function visit(state) {
    if (status(request, state) === 'done') {
      routes.push({
        guests: state.path.slice(0, -1).map(l => l.to),
        passes: state.path.filter(l => l.ride).length,
        walk: state.path.reduce((n, l) => n + (l.ride ? 0 : l.metres), 0),
        time: state.time, keys: pathOf(state),
      });
    }
    for (const next of options(request, state)) visit(next.after);
  }
  visit(begin(request));
  return routes;
}

const costs = {
  repair: p => [p.changes, p.gap, p.time, p.walk],
  sync: p => [p.gap, p.time, p.changes, p.walk],
  walk: p => [p.walk, p.changes, p.gap, p.time],
  passes: p => [p.passes, p.changes, p.gap, p.time],
};

function less(a, b) {
  if (!b) return true;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return a[i] < b[i];
  }
  return false;
}

function brute(stage, paths, locks) {
  function changes(route, original) {
    const first = original.findIndex((k, i) => route.keys[i] !== k);
    return first === -1 ? 0 : original.length - first;
  }
  const first = all(stage, 0);
  const second = all(stage, 1);
  const answer = {};
  for (const a of first) {
    for (const b of second) {
      const time = Math.max(a.time, b.time);
      if (time < stage.open || time > stage.close) continue;
      const gap = Math.abs(a.time - b.time);
      if (gap > stage.tolerance) continue;
      if (a.passes + b.passes > stage.passes) continue;
      if (a.guests.some(g => b.guests.includes(g))) continue;
      const left = changes(a, paths[0]);
      const right = changes(b, paths[1]);
      if ((locks[0] && left) || (locks[1] && right)) continue;
      const plan = { time, gap, changes: left + right, passes: a.passes + b.passes, walk: a.walk + b.walk };
      for (const [name, cost] of Object.entries(costs)) {
        const rank = cost(plan);
        if (less(rank, answer[name])) answer[name] = rank;
      }
    }
  }
  return answer;
}

function verify(stage, paths = [[], []], locks = [false, false]) {
  const expected = brute(stage, paths, locks);
  const result = solve(stage, paths, locks);
  if (!expected.repair) return assert.equal(result, null);
  for (const [name, cost] of Object.entries(costs)) {
    const plan = result[name];
    assert.deepEqual(cost(plan), expected[name]);
    const chosen = toPaths(plan);
    const outcome = assess(stage, chosen);
    assert.equal(outcome.ok, true);
    assert.equal(outcome.passes, plan.passes);
    assert.equal(outcome.gap, plan.gap);
    for (const i of [0, 1]) {
      assert.deepEqual(chosen[i].slice(0, plan.keep[i]), paths[i].slice(0, plan.keep[i]));
      if (locks[i]) assert.equal(plan.keep[i], paths[i].length);
    }
  }
}

for (const stage of duets) {
  test(stage.title[1] + ' matches all feasible pairs for four objectives', () => {
    verify(stage);
    const winning = solve(stage).repair;
    const paths = toPaths(winning);
    const book = duetBook(stage);
    for (const i of [0, 1]) {
      for (const key of paths[i]) assert.ok(book.advance(i, key));
    }
    const done = book.snapshot();
    assert.ok(done.ok);
    assert.ok(done.medals.includes('meet'));
    assert.equal(done.medals.includes('sync'), !winning.gap);
    assert.equal(done.medals.includes('walk'), !winning.passes);
    assert.ok(book.undo());
    assert.equal(book.snapshot().ok, false);
    assert.deepEqual(book.snapshot().medals, done.medals);
    assert.ok(book.redo());
    assert.equal(book.snapshot().ok, true);
    assert.ok(book.reset());
    assert.deepEqual(book.snapshot().states.map(pathOf), [[], []]);
    assert.deepEqual(book.snapshot().medals, done.medals);
  });
}

test('only the bookshop and the end contact can be shared', () => {
  const stage = duets[0];
  const book = duetBook(stage);
  assert.equal(book.advance(0, '1.0.0'), true);
  const before = book.snapshot();
  assert.equal(book.advance(1, '1.2.0'), false);
  assert.deepEqual(book.snapshot(), before);
  const bad = assess(stage, [['1.0.0'], ['1.2.0']]);
  assert.deepEqual(bad.conflicts, [1]);
  assert.equal(bad.ok, false);
  assert.equal(assess(stage, [['1.0.0']]), null);
  assert.equal(assess(stage, [['1.0.0'], ['999.0.1']]), null);
  assert.equal(solve(stage, [[], ['bad']]), null);
});

test('shared fare is reserved, refunded on undo and cannot be spent twice', () => {
  const stage = duets[1];
  const book = duetBook(stage);
  assert.ok(book.advance(0, '3.1.1'));
  assert.equal(book.advance(1, '1.0.1'), false);
  assert.ok(book.undo());
  assert.ok(book.advance(1, '1.0.1'));
  assert.equal(book.redo(), false);
  assert.equal(book.snapshot().passes, 1);
  assert.ok(book.trim(1, 0));
  assert.equal(book.snapshot().passes, 0);
});

test('locked dead ends have no solution and suggestions cannot change newer choices', () => {
  const stage = duets[0];
  const book = duetBook(stage);
  assert.equal(book.lock(0), false);
  assert.ok(book.advance(0, '2.1.0'));
  assert.ok(book.lock(0));
  assert.equal(book.advance(0, '5.2.0'), false);
  assert.equal(book.trim(0, 0), false);
  assert.equal(book.hint('repair'), null);
  verify(stage, [['2.1.0'], []], [true, false]);
  assert.ok(book.lock(0));
  const hint = book.hint('repair');
  assert.deepEqual(hint.changed, [1, 0]);
  assert.ok(book.advance(1, '1.0.0'));
  assert.equal(hint.rewind(), false);
  const now = book.hint('repair');
  assert.deepEqual(now.changed, [1, 1]);
  const before = book.snapshot();
  now.keep.fill(99);
  now.states[0].path.length = 0;
  assert.ok(now.rewind());
  assert.deepEqual(book.snapshot().states.map(pathOf), [[], []]);
  assert.equal(now.rewind(), false);
  assert.ok(book.undo());
  assert.deepEqual(book.snapshot().states, before.states);
});

test('prefix repair respects a pinned partner while finding a compatible slower arrival', () => {
  const stage = duets[3];
  const [left] = toPaths(solve(stage).repair);
  const paths = [left.slice(0, 2), ['2.1.0', '5.0.0']];
  verify(stage, paths, [true, false]);
  verify(stage, paths, [false, false]);
  verify(stage, [left, []], [true, false]);
});

test('the later arrival sets the meeting minute and both edges are inclusive', () => {
  const stage = duets[0];
  const plan = solve(stage).repair;
  const paths = toPaths(plan);
  const exact = { ...stage, open: plan.time, close: plan.time, tolerance: plan.gap };
  assert.equal(assess(exact, paths).ok, true);
  assert.equal(assess({ ...exact, tolerance: plan.gap - 1 }, paths).ok, false);
  assert.equal(assess({ ...stage, open: plan.time + 1 }, paths).ok, false);
  assert.equal(assess({ ...stage, close: plan.time - 1 }, paths).ok, false);
});

test('bad commands do not create history and snapshots cannot modify a session', () => {
  const book = duetBook(duets[1]);
  for (const side of [-1, 2, 1.5, null, '1']) {
    assert.equal(book.lock(side), false);
    assert.equal(book.advance(side, '1.0.0'), false);
    assert.equal(book.trim(side, 0), false);
  }
  assert.equal(book.hint('__proto__'), null);
  assert.equal(book.advance(1, '99.0.0'), false);
  assert.equal(book.undo(), false);
  assert.ok(book.advance(1, '1.0.0'));
  const copy = book.snapshot();
  copy.locks[1] = true;
  copy.states[1].path.pop();
  assert.equal(book.snapshot().locks[1], false);
  assert.equal(book.snapshot().states[1].path.length, 1);
  for (let i = 0; i < 110; i++) assert.ok(book.lock(1));
  let count = 0;
  while (book.undo()) count++;
  assert.equal(count, 100);
});
