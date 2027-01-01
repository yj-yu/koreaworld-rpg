import test from 'node:test';
import assert from 'node:assert/strict';
import { reconstruction, review, assumptions, implication } from '../public/god/rewind/reconstruction.js';
import { possibilities, consistent, makeClues, satisfies } from '../public/god/rewind/deduction.js';
import { openCase } from '../public/god/rewind/investigation.js';
import { files } from '../public/god/rewind/cases.js';

test('moving a card swaps two occupied slots or vacates the original', () => {
  const b = reconstruction(4);
  assert.equal(b.locate(0, 0), null);
  b.assign(0, 0, 2);
  b.assign(1, 0, 2);
  b.assign(0, 1, 3);
  b.assign(0, 0, 3);
  assert.equal(b.locate(0, 0), 3);
  assert.equal(b.locate(0, 1), 2);
  assert.equal(b.locate(1, 0), 2);
  b.assign(0, 2, 3);
  assert.equal(b.locate(0, 0), null);
  b.assign(0, 2, null);
  assert.equal(b.locate(0, 2), null);
  assert.equal(b.assign(0, 2, null), false);
  assert.equal(b.undo(), true);
  assert.equal(b.locate(0, 2), 3);
});

test('pinning, restoring and clearing a theory are safe across undo branches', () => {
  const b = reconstruction(3);
  assert.equal(b.recall(), false);
  b.assign(1, 0, 0);
  b.save();
  const saved = b.read();
  b.assign(0, 0, 2);
  const next = b.read();
  b.clear();
  b.undo();
  assert.deepEqual(b.read(), next);
  b.redo();
  assert.deepEqual(b.read(), Array(6).fill(null));
  b.undo();
  b.saved().fill(null);
  b.recall();
  assert.equal(b.canRedo(), false);
  assert.deepEqual(b.read(), saved);
  b.undo();
  assert.deepEqual(b.read(), next);
  b.read().fill(null);
  assert.deepEqual(b.read(), next);
});

test('out-of-range actions never consume history', () => {
  assert.throws(() => reconstruction(6), RangeError);
  const b = reconstruction(3);
  for (const value of [-1, 3, '1', NaN, undefined, 0.3]) {
    assert.equal(b.assign(value, 1, 1), false);
    assert.equal(b.assign(0, value, 1), false);
    assert.equal(b.assign(1, 1, value), false);
  }
  assert.equal(b.canUndo(), false);
  for (let i = 0; i < 100; i++) b.assign(0, i % 3, 0);
  for (let i = 0; i < 64; i++) assert.equal(b.undo(), true);
  assert.equal(b.undo(), false);
});

test('every unproven full theory receives a distinct, consistent counterexample', () => {
  const rows = possibilities(3);
  const facts = [{ op: 'visit', a: 1, b: 4 }];
  for (const row of rows) {
    const result = review(rows, facts, row);
    if (!satisfies(row, facts[0])) {
      assert.equal(result.status, 'clash');
      assert.equal(consistent(rows, result.core).length, 0);
      for (const c of result.core) {
        assert.ok(consistent(rows, result.core.filter(x => x !== c)).length);
      }
      continue;
    }
    assert.equal(result.status, 'alternative');
    const path = [];
    result.example.forEach(({ person, place }, t) => {
      path[person] = t;
      path[3 + place] = t;
    });
    assert.ok(satisfies(path, facts[0]));
    assert.notDeepEqual(path, row);
  }
});

test('slot explanations always follow from cited evidence, even with false player claims', () => {
  for (const n of [3, 4, 5]) {
    const rows = possibilities(n);
    const truth = rows.at(-1);
    const facts = makeClues(rows, truth, () => 0.6);
    const slots = Array(n * 2).fill(null);
    slots[0] = 0;
    assert.equal(implication(rows, [], slots), null);
    for (let i = 0; i < slots.length; i++) {
      const { point, reasons } = implication(rows, facts, slots);
      assert.ok(reasons.every(c => facts.includes(c)));
      assert.ok(consistent(rows, reasons).every(r => satisfies(r, point)));
      for (const c of reasons) {
        assert.ok(consistent(rows, reasons.filter(x => x !== c)).some(r => !satisfies(r, point)));
      }
      slots[point.a] = point.b;
    }
    assert.equal(implication(rows, facts, slots), null);
    assert.deepEqual(slots, truth);
    assert.equal(review(rows, facts, slots).status, 'verified');
  }
});

test('a verified timeline is optional and cannot bypass filing a report', () => {
  const g = openCase(files[1], { day: 'day', area: '', cast: [] }, 4);
  const b = g.board;
  assert.deepEqual(assumptions(b.read()), []);
  assert.deepEqual(g.checkBoard(), { status: 'unfinished', count: 576 });
  assert.equal(g.explainBoard(), null);
  for (const { slot, person } of g.state.sources) {
    g.seek(slot);
    g.inspect(person);
  }
  for (let i = 0; i < 8; i++) {
    const { point } = g.explainBoard();
    b.assign(Math.floor(point.a / 4), point.b, point.a % 4);
  }
  assert.equal(g.checkBoard().status, 'verified');
  assert.equal(g.state.assisted.size, 8);
  assert.equal(g.state.reconstructed, true);
  assert.equal(g.state.solved, false);
  const t = g.state.slot;
  assert.equal(g.report(b.locate(0, t), b.locate(1, t)).status, 'solved');
});
