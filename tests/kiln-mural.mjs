import assert from 'node:assert/strict';
import { describe, examine, placements, propagate, puzzle, readLine, runs } from '../public/journey/kiln/mural/lines.js';
import { editor, encode, decode, imported } from '../public/journey/kiln/mural/folio.js';
import { motifs, sketch, collection } from '../public/journey/kiln/mural/tiles.js';
import { work } from '../public/journey/kiln/mural/work.js';

// Enumerate all binary lines without using the run placement routine.
// Then filter with a completely independent ternary observation.
let filters = 0;
for (const width of [5, 7, 9]) {
  const samples = new Map();
  for (let bits = 0; bits < 1 << width; bits++) {
    const digits = bits.toString(2).padStart(width, '0').split('').reverse();
    const groups = digits.join('').split(/0+/).filter(Boolean).map(s => s.length);
    assert.deepEqual(runs(digits.map(Number)), groups);
    const key = String(groups);
    if (!samples.has(key)) samples.set(key, { groups, values: [] });
    samples.get(key).values.push({ digits, bits });
  }
  for (const { groups, values } of samples.values()) {
    const masks = placements(width, groups);
    assert.deepEqual([...masks].sort((a,b) => a-b), values.map(row => row.bits));
    const ids = Array.from({ length: width }, (_, i) => i);
    for (let v = 0; v < 3 ** width; v += width === 9 ? 113 : 1) {
      const cells = ids.map(i => Math.floor(v / 3 ** i) % 3 - 1);
      const result = readLine({ ids, masks }, cells);
      const possible = values.filter(row => cells.every((cell, i) =>
        !cell || cell === (row.digits[i] === '1' ? 1 : -1)));
      assert.equal(result.count, possible.length);
      const expected = [];
      ids.forEach(i => {
        if (cells[i] || !possible.length) return;
        const marks = new Set(possible.map(row => row.digits[i]));
        if (marks.size === 1) expected.push([i, marks.has('1') ? 1 : -1]);
      });
      assert.deepEqual(result.forced, expected);
      filters++;
    }
  }
}

let solved = 0, hints = 0;
function check(pattern) {
  const plan = puzzle(pattern);
  assert.deepEqual(propagate(plan.lines, plan.start), pattern);
  for (const [i, fixed] of plan.start.entries()) {
    if (!fixed) continue;
    const partial = plan.start.slice();
    partial[i] = 0;
    assert.ok(propagate(plan.lines, partial).includes(0));
  }
  const session = work(plan);
  assert.equal(session.undo(), false);
  assert.equal(session.mark([-1], 1), false);
  assert.equal(session.mark([0], 2), false);
  const id = plan.start.indexOf(0);
  const previous = session.explain();
  assert.ok(session.mark([id], -pattern[id]));
  assert.equal(session.apply(previous), false);
  const bad = session.explain();
  assert.equal(bad.type, 'erase');
  assert.ok(session.apply(bad));
  assert.deepEqual(session.cells, plan.start);
  assert.ok(session.undo());
  assert.ok(session.redo());
  for (let i = 0; i < pattern.length; i++) {
    const step = session.explain();
    if (step.type === 'done') break;
    assert.equal(step.type, 'line');
    assert.ok(session.apply(step));
    assert.equal(session.apply(step), false);
    hints++;
  }
  assert.equal(examine(plan, session.cells).complete, true);
  assert.deepEqual(session.cells.map(v => v || -1), pattern);
  assert.deepEqual(decode(encode(pattern)), pattern);
  assert.ok(imported(encode(pattern)));
  solved++;
}
for (const motif of motifs) {
  const pattern = sketch(motif);
  check(pattern);
  const code = encode(pattern);
  for (let i = 0; i < code.length; i++) {
    const changed = code.slice(0, i) + (code[i] === '1' ? '0' : '1') + code.slice(i + 1);
    assert.equal(decode(changed), null);
  }
}
for (let seed = 0; seed < 64; seed++) {
  const orders = [{ seed }, {}, {}];
  assert.equal(new Set(collection({ orders }).map(row => row.motif)).size, 12);
}
let n = 12107;
for (const width of [5, 7, 9]) {
  for (let i = 0; i < 45; i++) {
    const pattern = Array.from({ length: width * width }, () => {
      n = (n * 48271) % 2147483647;
      return n % 2 === 0 ? 1 : -1;
    });
    check(pattern);
  }
}
assert.throws(() => puzzle([1, 0, 1]));
assert.ok(describe(sketch(motifs[0])).length === 10);
for (const code of [null, 7, {}, '', 'KT-111-11', 'KT-5-00', 'KT-' + '0'.repeat(1000)]) {
  assert.equal(imported(code), null);
}
const art = editor();
assert.equal(encode(art.cells), null);
assert.equal(art.open(6), false);
assert.ok(art.edit('flip', 0));
const original = art.cells;
assert.ok(art.edit('spin'));
assert.equal(art.cells[6], 1);
assert.ok(art.edit('mirror'));
assert.deepEqual(art.cells, original);
assert.ok(art.undo());
assert.ok(art.redo());
assert.ok(art.open(9));
assert.ok(!art.canUndo);
assert.ok(art.open(7));
assert.deepEqual(art.cells, original);
assert.ok(art.edit('clear'));
assert.ok(art.undo());
assert.ok(art.edit('invert'));
assert.equal(art.redo(), false);
console.log('Mural', filters, 'line cases,', solved, 'panels,', hints, 'deductions');
