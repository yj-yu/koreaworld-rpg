import assert from 'node:assert/strict';
import { cutCloth, makePattern, templateSolution, layout, locate, turnPiece } from '../public/journey/troupe/patchwork.js';
import { clothOrders, clothByTown } from '../public/journey/troupe/cloth-orders.js';
import { sewingHint, stitchSearch, sewingTable } from '../public/journey/troupe/seam-search.js';
import { stitchCode, unfold, curtainOf, textileBook } from '../public/journey/troupe/cloth-book.js';
import { director } from '../public/journey/troupe/edit.js';
import { opening, encode, decode, track, maxCues } from '../public/journey/troupe/score.js';
import { lookup } from '../public/journey/troupe/venues.js';

assert.equal(cutCloth(['aa','bb'], 'rx'), null);
assert.equal(cutCloth(['ab','ba'], 'rr'), null);
assert.equal(cutCloth(['ab','bc'], 'rr'), null);
assert.equal(cutCloth(['aa','bb'], 'rr', 'c'), null);
assert.equal(cutCloth(['aa','b'], 'rr'), null);
const cut = cutCloth(['aa','bb'], 'rr');
assert.equal(makePattern(cut, ['..','.#']), null);
assert.equal(makePattern(cut, ['..','..'], [[0,3]]), null);
assert.equal(makePattern(cut, ['..','..'], [[1,2]]), null);
assert.equal(makePattern(cut, ['..','..'], [[1,3]], [[3,1]]), null);
const plain = makePattern(cut, ['..','..']);
assert.equal(stitchSearch(plain, [], 100, 5).solutions.length, 4);
assert.equal(stitchSearch(plain, [], 1, 5).exhausted, false);
assert.equal(stitchSearch(plain, [], 0), null);
assert.equal(locate(plain, 0, 0, 1).error, 'bounds');
assert.equal(locate(plain, 1, 7, 0).error, 'angle');
const blocked = makePattern(cut, ['..','..'], [[0,1],[0,2]]);
assert.equal(stitchSearch(blocked, []).solutions.length, 0);
assert.equal(locate(blocked, 0, 0, 0).error, 'seam');
const joined = makePattern(cut, ['..','..'], [], [[0,2]]);
assert.equal(locate(joined, 0, 0, 0).error, 'join');
assert.equal(stitchSearch(joined, [], 100, 8).solutions.length, 2);
assert.equal(locate(makePattern(cut, ['b.','..']), 0, 0, 0).error, 'dye');

const edit = sewingTable(plain);
assert.equal(edit.place(0), null);
assert.equal(edit.place(0), 'overlap');
assert.equal(edit.place(2), null);
assert.equal(edit.state.complete, true);
edit.undo();
assert.equal(edit.state.complete, false);
edit.redo();
assert.equal(edit.state.complete, true);
edit.lift(1);
assert.equal(edit.piece.i, 1);
edit.turn();
assert.equal(edit.place(2), 'bounds');
edit.reset();
assert.equal(edit.state.rows.length, 0);
assert.equal(edit.canRedo, false);
assert.equal(layout(plain, [{ i: 0, angle: 0, at: 0 }, { i: 0, angle: 0, at: 2 }]), null);

let raw = null;
const store = {
  getItem() { return raw; },
  setItem(key, value) { assert.equal(key, 'koop.shadow.textiles.v1'); raw = value; },
};
const book = textileBook(store);
assert.equal(clothByTown.size, lookup.size);
let placements = 0, traps = 0;
for (const [index, { pattern, town }] of clothOrders.entries()) {
  assert.ok(lookup.has(town));
  assert.ok(templateSolution(pattern).complete);
  const table = sewingTable(pattern);
  for (const piece of pattern.pieces) {
    for (const form of piece.forms) {
      let angle = form.angle;
      for (let i = 0; i < 4; i++) angle = turnPiece(piece, angle, false);
      assert.equal(angle, form.angle);
      assert.equal(turnPiece(piece, turnPiece(piece, angle, true), true), angle);
      if (!piece.reversible) assert.equal(turnPiece(piece, angle, true), angle);
    }
  }
  for (const move of pattern.byPiece.flat().slice(0, 60)) {
    const search = stitchSearch(pattern, [move], 300);
    if (!search.exhausted || search.solutions.length) continue;
    const hint = sewingHint(pattern, [move]);
    assert.equal(hint.type, 'lift');
    assert.equal(hint.next.i, move.i);
    traps++;
  }
  while (!table.state.complete) {
    const result = sewingHint(pattern, table.state.rows);
    assert.equal(result.type, 'add');
    table.select(result.next.i, result.next.angle);
    assert.equal(table.place(result.next.at), null);
    placements++;
    const code = stitchCode(index, table.state.rows);
    assert.deepEqual(unfold(code).state, table.state);
    assert.equal(Boolean(curtainOf(code)), table.state.complete);
    assert.ok(book.save(code));
  }
  assert.equal(sewingHint(pattern, table.state.rows), null);
  const film = director();
  const original = film.code;
  assert.equal(film.drape(book.completed(index)), true);
  const mounted = film.code;
  assert.ok(mounted.startsWith('STD4/'));
  assert.equal(encode(decode(mounted)), mounted);
  assert.equal(track(film.score).sample(0).curtain.index, index);
  film.undo();
  assert.equal(film.code, original);
  film.redo();
  assert.equal(film.code, mounted);
  film.drape(null);
  assert.equal(film.code, original);
  assert.equal(decode(mounted.replace(book.completed(index), stitchCode(index, []))), null);
}
assert.ok(traps);
const movie = opening();
movie.cues = Array(maxCues).fill(movie.cues[0]);
movie.curtain = book.completed(15);
assert.deepEqual(decode(encode(movie)), movie);
assert.equal(book.count, clothOrders.length);
const copy = textileBook(store);
assert.equal(copy.count, book.count);
book.save(stitchCode(0, []));
assert.equal(book.draft(0).length, 0);
assert.equal(book.completed(0), copy.completed(0));
const snapshot = raw;
copy.save(stitchCode(1, []));
assert.ok(copy.conflict);
assert.equal(raw, snapshot);
for (const input of [null, 1, {}, '', 'STQ1.g.', 'STQ1.0.00000000', 'STQ1.0.0002', 'STQ1.0.071z', 'x'.repeat(200)]) {
  assert.equal(unfold(input), null);
  assert.equal(book.save(input), false);
}
for (const broken of ['[]','{"drafts":[],"finished":["STQ1.0."]}', '{', 'x'.repeat(3201)]) {
  raw = broken;
  const safe = textileBook(store);
  assert.equal(safe.conflict, true);
  safe.save(stitchCode(0, []));
  assert.equal(raw, broken);
}
assert.equal(textileBook(null).locked, true);
console.log('Patchwork', clothOrders.length, 'orders,', placements, 'placements,', traps, 'dead ends and director replay passed');
