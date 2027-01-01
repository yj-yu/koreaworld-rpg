import test from 'node:test';
import assert from 'node:assert/strict';
import { archive, check, deduce, eventNames, partNames, place } from '../../public/journey/thirty/letters/archive.js';
import { journal } from '../../public/journey/thirty/letters/session.js';
import { titles } from '../../public/journey/thirty/letters/titles.js';
import { journey } from '../../public/journey/thirty/people/journey.js';

const noop = () => {};

// Solve only the displayed constraints, independently of the stamped
// answers and hint engine. Enumerate in dependency order, stopping on a
// second solution. A cycle cannot pass the rooted chain check.
function solutions(file) {
  const first = new Map();
  let count = 0;
  function search(pending) {
    if (!pending.length) {
      count++;
      return;
    }
    const id = pending.find(i => file.cards[i].depends === null || first.has(file.cards[i].depends));
    assert.notEqual(id, undefined);
    const card = file.cards[id];
    const base = card.anchor ?? first.get(card.depends);
    const remaining = pending.filter(i => i !== id);
    for (const stamp of file.stamps) {
      if ([...first.values()].includes(stamp)) continue;
      if ((stamp - base) * card.sign !== card.distance) continue;
      first.set(id, stamp);
      search(remaining);
      first.delete(id);
      if (count > 1) return;
    }
  }
  search(file.order);
  return count;
}

for (const [level, title] of titles.entries()) {
  test('unique reconstruction from clue chains / ' + title[1], () => {
    for (const hold of [false, true]) {
      const file = archive(level, hold);
      assert.equal(solutions(file), 1);
      assert.deepEqual(new Set(file.order), new Set(file.cards.map(c => c.id)));
      assert.deepEqual(new Set(file.cards.map(c => c.who)), new Set([0, 1, 2]));
      assert.ok(file.cards.some(c => c.time !== c.opposite));
      for (const card of file.cards) {
        const outcome = journey(file.scene, card.who, hold);
        const other = journey(file.scene, card.who, !hold);
        const field = c => ['ready', 'leave'].includes(card.kind) ?
          c.connection[card.kind] : c[card.kind];
        assert.equal(card.time, field(outcome));
        assert.equal(card.opposite, field(other));
        assert.ok(eventNames[card.kind] && eventNames[card.baseKind]);
        assert.ok(card.pieces.every(item => partNames[item.kind]));
        assert.equal(card.pieces.reduce((n, step) => n + step.length, 0), card.distance);
        const hint = deduce(file, card.id);
        assert.equal(file.stamps[hint.target], card.time);
        assert.equal(hint.work[0].card.depends, null);
      }
    }
  });
}

test('hints solve every branch from a shuffled board, preserving correct records', () => {
  for (let level = 0; level < 8; level++) {
    for (const hold of [false, true]) {
      let saved;
      const game = journal(level, hold, null, state => { saved = JSON.stringify(state); });
      const file = game.file;
      file.order.forEach((id, slot) => game.place(slot, id));
      assert.ok(game.verify());
      assert.ok(game.result.seconds > 0);
      let exact = check(file, game.board).exact;
      while (exact < file.cards.length) {
        const hint = game.hint();
        assert.ok(game.place(hint.slot, hint.id));
        assert.equal(game.result, null);
        const after = check(file, game.board).exact;
        assert.ok(after > exact);
        exact = after;
      }
      assert.equal(game.hint(), null);
      assert.ok(game.verify());
      assert.equal(game.result.seconds, 0);
      assert.ok(saved.length < 16384);
      const resumed = journal(level, hold, JSON.parse(saved), noop);
      assert.deepEqual(resumed.board, game.board);
      assert.deepEqual(resumed.result, game.result);
    }
  }
});

test('a board supports exchange, removal and atomic replacement, forbidding duplicates', () => {
  const original = [null, 1, 0];
  assert.deepEqual(place(original, 0, 1), [null, 0, 1]);
  assert.deepEqual(place(original, 1, 1), [null, null, 0]);
  assert.deepEqual(place(original, 2, 1), [null, 2, 0]);
  assert.deepEqual(place(original, 0, 0), [0, 1, null]);
  for (const bad of [-1, Infinity, 3, '1', 1.4]) {
    assert.equal(place(original, bad, 1), null);
    assert.equal(place(original, 0, bad), null);
  }
  assert.deepEqual(original, [null, 1, 0]);
});

test('error is absolute seconds per receipt, even across midnight', () => {
  const file = archive(7, true);
  const board = file.stamps.map(time => file.cards.find(c => c.time === time).id);
  const swap = place(board, board[1], 0);
  const delta = file.stamps[1] - file.stamps[0];
  assert.equal(check(file, board).seconds, 0);
  assert.equal(check(file, swap).seconds, 2 * delta);
  assert.equal(check(file, swap).differences[0], -delta);
  assert.equal(check(file, swap).differences[1], delta);
  assert.equal(check(file, place(board, board[0], 0)).seconds, null);
});

test('undo and redo persist safely, with incomplete records gated against finalization', () => {
  let saved;
  const game = journal(3, true, null, data => { saved = data; });
  assert.equal(game.verify(), false);
  assert.equal(game.result, null);
  game.place(0);
  game.place(1);
  const both = game.board;
  game.undo();
  const resumed = journal(3, true, saved, noop);
  assert.equal(resumed.moves, 1);
  assert.ok(resumed.canRedo);
  resumed.redo();
  assert.deepEqual(resumed.board, both);
  resumed.undo();
  resumed.place(2);
  assert.equal(resumed.canRedo, false);
  resumed.reset();
  assert.equal(resumed.moves, 0);
  assert.equal(resumed.result, null);
});

test('invalid redo commands and mismatched branches can never overwrite an archive', () => {
  const draft = { v: 1, level: 0, hold: false, actions: [[2, 1]], cursor: 1, id: 0, checked: false };
  for (const patch of [
    { v: 2 }, { level: 7 }, { hold: true }, { unknown: true }, { checked: 4 },
    { actions: [[2, 1], [10, 1]] }, { actions: [[1]] }, { actions: null },
    { cursor: 2 }, { cursor: -1 }, { id: null }, { id: 0.5 }
  ]) {
    const game = journal(0, false, { ...draft, ...patch }, () => assert.fail('replaced a foreign draft'));
    assert.equal(game.readOnly, true);
    game.place(0);
    assert.equal(game.result, null);
  }
});
