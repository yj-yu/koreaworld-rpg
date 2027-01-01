import test from 'node:test';
import assert from 'node:assert/strict';
import {
  possibilities, satisfies, answers, answerOf, consistent, proof, conflict, nextLead, makeClues,
} from '../public/god/rewind/deduction.js';

const day = [1, 2, 0, 2, 0, 1];

test('two independent permutations, never two people at the same hour', () => {
  for (const [n, count] of [[3, 36], [4, 576], [5, 14400]]) {
    const rows = possibilities(n);
    assert.equal(rows.length, count);
    assert.equal(new Set(rows.map(row => row.join())).size, count);
    for (const row of rows) {
      for (let slot = 0; slot < n; slot++) {
        const pair = answerOf(row, slot);
        assert.ok(pair.person >= 0 && pair.person < n);
        assert.ok(pair.place >= 0 && pair.place < n);
        assert.equal(row[pair.person], slot);
        assert.equal(row[n + pair.place], slot);
      }
    }
    assert.equal(answers(rows, 0).length, n * n);
  }
  for (const n of [-1, 2, 3.5, 6, Infinity, '4']) assert.throws(() => possibilities(n), RangeError);
});

test('repeated calls cannot mutate the cached orders', () => {
  const first = possibilities(3);
  first[0][0] = -1;
  first.splice(1);
  const second = possibilities(3);
  assert.equal(second.length, 36);
  assert.ok(second.every(row => !row.includes(-1)));
});

test('each predicate uses the correct clock, orientation and identity space', () => {
  for (const [op, a, b, expected] of [
    ['absent', 0, 1, false],
    ['absent', 4, 2, true],
    ['next', 2, 0, true],
    ['next', 0, 2, false],
    ['before', 2, 1, true],
    ['before', 1, 2, false],
    ['beside', 3, 5, true],
    ['beside', 5, 3, true],
    ['apart', 4, 3, true],
    ['apart', 3, 5, false],
    ['visit', 2, 4, true],
    ['avoid', 1, 4, true],
    ['visit', 2, 3, false],
    ['avoid', 0, 5, false],
  ]) assert.equal(satisfies(day, { op, a, b }), expected, op);
  assert.throws(() => satisfies(day, { op: 'unverified' }));
});

test('a sufficient proof may leave the rest of the day undecided', () => {
  const rows = possibilities(3);
  const clues = [
    { op: 'absent', a: 0, b: 0 },
    { op: 'absent', a: 0, b: 2 },
    { op: 'visit', a: 0, b: 5 },
    { op: 'avoid', a: 2, b: 3 },
  ];
  const core = proof(rows, 1, clues, new Set([0, 1, 2, 3]));
  assert.deepEqual(core, [0, 1, 2]);
  assert.equal(consistent(rows, core.map(i => clues[i])).length, 4);
  assert.deepEqual(answers(consistent(rows, clues), 1), [{ person: 0, place: 2 }]);
  assert.deepEqual(proof(rows, 1, clues, [0, 2]), []);
  assert.equal(nextLead(rows, 1, clues, new Set(core)), null);
});

test('the conflict explanation excludes unrelated statements', () => {
  const rows = possibilities(3);
  const facts = [
    { op: 'visit', a: 0, b: 4 },
    { op: 'absent', a: 2, b: 2 },
    { op: 'visit', a: 1, b: 4 },
  ];
  assert.deepEqual(conflict(rows, facts.slice(0, 2)), []);
  assert.deepEqual(conflict(rows, facts), [facts[0], facts[2]]);
});

test('all 36 small reconstructions can be deduced even for extreme random choices', () => {
  const rows = possibilities(3);
  for (const truth of rows) {
    for (const pick of [0, 0.5, 0.99999]) {
      const clues = makeClues(rows, truth, () => pick);
      assert.deepEqual(consistent(rows, clues), [truth]);
      for (const clue of clues) {
        assert.ok(consistent(rows, clues.filter(c => c !== clue)).length > 1);
        for (let hour = 0; hour < 3; hour++) {
          assert.ok(answers(consistent(rows, [clue]), hour).length > 1);
        }
      }
    }
  }
});
