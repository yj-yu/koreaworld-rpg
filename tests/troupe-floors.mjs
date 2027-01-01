import assert from 'node:assert/strict';
import { invitations } from '../public/journey/troupe/gallery-calls.js';
import { floorAlbum } from '../public/journey/troupe/floor-album.js';
import { galleryPlan, guide, enterGallery, compass, retrace } from '../public/journey/troupe/exhibition.js';
import {
  blankFloor, stamp, rowsOf, resizeFloor, transformFloor, floorHistory,
  floorFault, survey, invite, readInvite, improve,
} from '../public/journey/troupe/floor-draft.js';

function inspect(plan, budget) {
  const advance = survey(plan, budget);
  let report;
  do report = advance(71); while (!report.finished);
  return report;
}
const square = blankFloor(3, 3);
const plan = galleryPlan(square);
assert.equal(floorFault(square), null);
assert.equal(floorFault(stamp(square, 4, '#')), 'colour');
assert.equal(floorFault(stamp(square, 0, '.')), 'entrance');
assert.equal(floorFault(stamp(square, 8, '.')), 'exit');
assert.equal(floorFault(stamp(square, 7, 'B')), 'switch');
assert.equal(floorFault(stamp(square, 1, '2')), 'order');
assert.equal(floorFault(['@##', '###', '#.!']), 'stranded');
assert.equal(floorFault(['@2.', '3..', '1.!']), 'blocked');
assert.deepEqual(stamp(square, 8, '@'), ['!..', '...', '..@']);
assert.deepEqual(stamp(square, 9, 'a'), square);
assert.deepEqual(resizeFloor(square, 5, 2), ['@....', '.....']);
assert.deepEqual(resizeFloor(square, 0, 4), square);
const history = floorHistory(square);
history.change(stamp(square, 1, 'a'));
history.change(stamp(history.rows, 2, 'A'));
history.undo();
assert.deepEqual(history.rows, ['@a.', '...', '..!']);
assert.ok(history.canRedo);
history.redo();
assert.equal(history.rows[0], '@aA');
history.undo();
history.change(square);
assert.ok(!history.canRedo);
history.rows[0] = '...';
assert.deepEqual(history.rows, square);
for (let i = 0; i < 120; i++) history.change(stamp(square, 4, i % 2 ? '1' : '#'));
for (let i = 0; i < 100; i++) history.undo();
assert.ok(!history.canUndo);
assert.equal(inspect(plan, 1).exact, false);
assert.equal(inspect(plan).count, 2);
assert.equal(inspect(plan).best.turns, 4);
assert.ok(inspect(plan).forks.includes(0));
const proof = invite(plan, 'SSENNESS');
assert.equal(readInvite(proof).example.turns, 4);
assert.equal(invite(plan, 'SS'), null);
assert.equal(improve(plan, 'SS'), null);
for (const fake of [null, 8, {}, proof + ':', proof + 'E', proof.slice(0, -1), proof.replace('@', '!'),
  proof.replace('1', '2'), proof.replace('N', 'n'), proof.repeat(50)]) {
  assert.equal(readInvite(fake), null);
}

// Independent enumeration without degree or colour pruning.
let layouts = 0;
for (let a = 0; a < 9; a++) for (let b = 0; b < 9; b++) {
  if (a === b) continue;
  for (let mask = 0; mask < 128; mask++) {
    let bit = 0;
    const layout = Array.from({ length: 9 }, (_, i) =>
      i === a ? '@' : i === b ? '!' : mask & (1 << bit++) ? '#' : '.').join('').match(/.../g);
    const board = galleryPlan(layout);
    const solutions = [];
    function enumerate(state) {
      if (state.complete) solutions.push(state.turns);
      for (const direction of compass) {
        const next = guide(board, state, direction);
        if (next) enumerate(next);
      }
    }
    enumerate(enterGallery(board));
    const report = inspect(board);
    assert.equal(report.count, solutions.length);
    if (solutions.length) {
      assert.equal(floorFault(layout), null);
      assert.equal(report.best.turns, Math.min(...solutions));
      assert.equal(report.longest.turns, Math.max(...solutions));
    }
    layouts++;
  }
}

const codes = new Set();
for (const call of invitations) {
  const original = rowsOf(call.plan);
  let rows = original;
  for (let i = 0; i < 4; i++) {
    const mirror = transformFloor(rows, true);
    assert.deepEqual(transformFloor(mirror, true), rows);
    for (const drawing of [rows, mirror]) {
      assert.equal(floorFault(drawing), null);
      const p = galleryPlan(drawing);
      const report = inspect(p);
      assert.equal(report.best.turns, call.par);
      const result = improve(p, report.longest.path);
      assert.ok(result.walk.turns <= report.longest.turns);
      assert.ok(retrace(p, result.walk.path).complete);
      const code = invite(p, result.walk.path);
      assert.deepEqual(readInvite(code).plan, p);
      codes.add(code);
    }
    rows = transformFloor(rows, false);
  }
  assert.deepEqual(rows, original);
}

let data = null;
const storage = {
  getItem: () => data,
  setItem(key, value) { assert.equal(key, 'koop.shadow.floorbook.v1'); data = value; },
};
const book = floorAlbum(storage);
assert.equal(book.record(proof, true), true);
assert.equal(book.record(proof, false), true);
assert.equal(book.record(proof, true), false);
assert.equal(book.record('broken', false), false);
assert.equal(floorAlbum(storage).list()[0].assisted, false);
for (const code of codes) book.record(code, false);
assert.equal(book.list().length, 16);
const loaded = floorAlbum(storage);
assert.deepEqual(loaded.list(), book.list());
book.remove(book.list()[0].id);
const prior = data;
loaded.remove(loaded.list()[1].id);
assert.equal(data, prior);
assert.ok(loaded.conflict);
assert.equal(floorAlbum(storage).list().length, 15);
for (const invalid of ['{', '{}', '[null]', 'x'.repeat(6001)]) {
  data = invalid;
  const broken = floorAlbum(storage);
  assert.ok(broken.conflict);
  assert.ok(broken.record(proof, false));
  assert.equal(data, invalid);
}
assert.ok(floorAlbum(null).sessionOnly);
console.log('Gallery editor', layouts, 'small boards,', codes.size, 'verified challenges and save conflicts passed');
