import test from 'node:test';
import assert from 'node:assert/strict';
import { files } from '../public/god/introductions/casebook.js';
import { caseIndex, investigation } from '../public/god/introductions/deduction.js';
import { matches, contradictions } from '../public/god/introductions/evidence.js';

function scan(file, rows, { marks, legs }) {
  const candidates = [];
  rows.forEach((row, i) => {
    if (marks.some((m, j) => m && matches(row, file.claims[j]) !== (m === 1))) return;
    if (legs.some((key, j) => key && key !== row.path[j].from + '/' + row.path[j].key)) return;
    candidates.push(i);
  });
  return candidates;
}

test('filters and conditional leg counts agree with rescanning each complete trip', () => {
  let seed = 921;
  function pick(n) {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return Math.floor(seed * n / 2 ** 32);
  }
  for (const file of files) {
    const index = caseIndex(file);
    const game = investigation().attach(index);
    for (let n = 0; n < 12; n++) {
      const j = pick(index.menus.length);
      const menu = index.menus[j];
      const key = menu[pick(menu.length)].key;
      if (pick(2)) game.choose(j, key);
      else game.mark(pick(file.claims.length), pick(3) - 1);
      const board = game.snapshot();
      assert.deepEqual(board.candidates, scan(file, index.rows, board));
      assert.equal(board.choices[j].get(key) || 0, scan(file, index.rows,
        { marks: board.marks, legs: board.legs.with(j, key) }).length);
      assert.deepEqual(board.tally, file.claims.map(c => board.candidates.filter(i => matches(index.rows[i], c)).length));
      if (board.pivot != null) {
        const smaller = board.tally.map(count => Math.min(count, board.candidates.length - count));
        assert.equal(smaller[board.pivot], Math.max(...smaller));
        assert.equal(board.marks[board.pivot], 0);
      }
    }
  }
});

test('repairs list every smallest set of assumptions that can be withdrawn', () => {
  const file = files[0];
  const index = caseIndex(file);
  const game = investigation().attach(index);
  file.claims.forEach((_, j) => game.mark(j, 1));
  index.menus.forEach((menu, i) => game.choose(i, menu.at(-1).key));
  const before = game.snapshot();
  assert.equal(game.submit(), 'conflict');
  const length = before.marks.length + before.legs.length;
  const candidates = [];
  for (let mask = 1; mask < 2 ** length; mask++) {
    const claims = [], legs = [];
    before.marks.forEach((_, j) => { if (mask & (1 << j)) claims.push(j); });
    before.legs.forEach((_, j) => { if (mask & (1 << (before.marks.length + j))) legs.push(j); });
    const count = scan(file, index.rows, {
      marks: before.marks.map((m, j) => claims.includes(j) ? 0 : m),
      legs: before.legs.map((key, j) => legs.includes(j) ? null : key),
    }).length;
    if (count) candidates.push({ count, claims, legs });
  }
  const cost = f => f.claims.length + f.legs.length;
  const min = Math.min(...candidates.map(cost));
  assert.ok(min >= 2);
  assert.deepEqual(new Set(before.fixes), new Set(candidates.filter(f => cost(f) === min)));
  for (const [i, fix] of before.fixes.entries()) {
    assert.ok(game.repair(i));
    assert.equal(game.snapshot().candidates.length, fix.count);
    assert.ok(game.undo());
    assert.deepEqual(game.snapshot().marks, before.marks);
    assert.deepEqual(game.snapshot().legs, before.legs);
  }
});

test('a disputed report replaces the previous dispute but keeps unrelated trusted reports', () => {
  const index = caseIndex(files[0]);
  const game = investigation().attach(index);
  game.mark(0, -1);
  game.mark(1, 1);
  game.mark(2, -1);
  assert.deepEqual(game.snapshot().marks, [0, 1, -1, 0]);
  assert.ok(game.undo());
  assert.deepEqual(game.snapshot().marks, [-1, 1, 0, 0]);
  assert.ok(game.redo());
  game.mark(1, -1);
  assert.deepEqual(game.snapshot().marks, [0, -1, 0, 0]);
  game.undo();
  game.mark(3, 1);
  assert.equal(game.redo(), false);
});

test('selecting one itinerary must still explain every report except the accused one', () => {
  const file = files[0];
  const index = caseIndex(file);
  const game = investigation().attach(index);
  const trip = index.rows.find(row => contradictions(row, file.claims).length > 1);
  trip.path.forEach((leg, j) => game.choose(j, leg.from + '/' + leg.key));
  assert.equal(game.submit(), 'accuse');
  game.mark(contradictions(trip, file.claims)[0], -1);
  assert.equal(game.submit(), 'contradiction');
  assert.equal(game.snapshot().solved, false);
  assert.equal(index.counterexample(game.snapshot(), 0), null);
});

test('invalid edits and tampered snapshots leave the original history untouched', () => {
  const game = investigation().attach(caseIndex(files[0]));
  const before = game.snapshot();
  for (const bad of [-1, 1000, 1.5, '0', null]) {
    assert.equal(game.mark(bad, 1), false);
    assert.equal(game.choose(bad, null), false);
    assert.equal(game.repair(bad), false);
  }
  assert.equal(game.mark(0, '1'), false);
  assert.equal(game.mark(0, 2), false);
  assert.equal(game.choose(0, '0/999.0.0'), false);
  const copy = game.snapshot();
  copy.marks[0] = -1;
  copy.legs[0] = 'bad';
  copy.candidates.length = 0;
  assert.deepEqual(game.snapshot(), before);
  for (let i = 0; i < 110; i++) game.mark(0, i % 2 ? 1 : -1);
  let n = 0;
  while (game.undo()) n++;
  assert.equal(n, 80);
});
