import assert from 'node:assert/strict';
import { catalogue, halls, rounds } from '../public/journey/kiln/auction/catalogue.js';
import { opening, offering, priority, settle, threshold, valid } from '../public/journey/kiln/auction/sale.js';
import { plan, submit } from '../public/journey/kiln/auction/curators.js';
import { arrange, display, evaluate, optimum, paired } from '../public/journey/kiln/auction/exhibit.js';
import { decode, encode, finish, replay, resume, sale } from '../public/journey/kiln/auction/session.js';
import { passport, tour } from '../public/journey/kiln/auction/passport.js';

const first = catalogue(0, 1);
const second = catalogue(1, 0);
const empty = [0, 0, 0];
assert.equal(catalogue(-1, 1), null);
assert.equal(catalogue(0, -1), null);
assert.equal(catalogue(0, 10000), null);
assert.equal(catalogue(1, 0.1), null);
assert.equal(catalogue(halls.length, 1), null);
assert.equal(catalogue('0', 1), null);
assert.equal(catalogue(0, 9999).lots.length, 18);
const start = opening(first);
assert.equal(submit(start, [1, 0, 0]), null);
for (const invalid of [null, {}, [], [3], Array(3), [1, 1, 1], [42, 5, 5],
  [0.5, 0, 0], [-1, 0, 0], ['42', 0, 0], [NaN, 0, 0], [0, 0, 43]]) {
  assert.equal(valid(start, 0, invalid), false);
  assert.equal(settle(start, [empty, empty, invalid]), null);
}
assert.equal(settle(start, Array(3)), null);
assert.equal(settle(start, [empty, empty]), null);
assert.deepEqual(start, opening(first));
const booked = [8, 9, 7];
const purchase = settle(start, [booked, empty, empty]);
booked.fill(0);
assert.deepEqual(purchase.accounts[0], { stock: [0, 1, 2], balance: 18 });
assert.deepEqual(purchase.history[0].bids[0], [8, 9, 7]);
assert.deepEqual(start, opening(first));
const alone = settle(opening(second), [[10, 10, 10], empty, empty]);
assert.equal(alone.accounts[0].balance, second.rules.budget - offering(opening(second)).reduce((n, lot) => n + lot.reserve, 0));
const paid = settle(opening(second), [[12, 0, 0], [7, 0, 0], [9, 0, 0]]);
assert.equal(paid.history[0].lots[0].price, 9);
assert.equal(paid.history[0].lots[1].winner, null);
assert.equal(paid.history[0].lots[1].price, 0);

// Enumerate actual winning bids with fixed rival prices. Check reserve,
// tie rotation, and payment independently of the review calculation.
for (const book of [first, second]) {
  for (let round = 0; round < 3; round++) {
    const state = { ...opening(book), round };
    for (let col = 0; col < 3; col++) {
      const bid = n => empty.map((_, i) => i === col ? n : 0);
      for (const b of [0, 7, 9]) for (const c of [0, 7, 9]) {
        const anchor = settle(state, [empty, bid(b), bid(c)]).history[0];
        let least = null;
        for (let n = 0; n <= 12; n++) {
          const turn = settle(state, [bid(n), bid(b), bid(c)]);
          if (!turn) continue;
          const result = turn.history[0].lots[col];
          if (result.winner === 0 && least === null) least = n;
          if (n === b && n === c && n) assert.equal(result.winner, priority(state, col));
          if (result.winner !== null) {
            const amounts = [n, b, c].sort((x, y) => y - x);
            const expected = book === first ? amounts[0] : amounts[1] || offering(state)[col].reserve;
            assert.equal(result.price, expected);
          }
        }
        assert.equal(threshold(anchor, col), least);
      }
    }
  }
}

function permutationScores(book, ids) {
  if (!ids.length) return [[]];
  return ids.flatMap(id => permutationScores(book, ids.filter(i => i !== id)).map(rest => [id, ...rest]));
}

const labels = [0, 1, 2, 3, 4];
const sample = { rules: first.rules, lots: [0, 0, 4, 8, 0].map((piece, id) => ({ id, piece, value: 3 })) };
const parts = evaluate(sample, labels);
assert.equal(parts.base, 15);
assert.equal(parts.theme, 12);
assert.equal(parts.middle, 11);
assert.equal(parts.links, 0);
assert.equal(parts.frame, 7);
assert.equal(parts.total, 45);
assert.equal(paired(sample.lots[0], sample.lots[1]), false);
assert.equal(evaluate(sample, [0, 1, 0]), null);
assert.equal(evaluate(sample, Array(4)), null);
assert.equal(evaluate(sample, [0, 1, 2, 3, 4, 5]), null);
assert.equal(optimum(sample, [0, 0]), null);
assert.equal(optimum(sample, labels, [6]), null);
const exact = optimum(first, labels);
const totals = permutationScores(first, labels).map(row => evaluate(first, row).total);
assert.equal(exact.tested, totals.length);
assert.equal(exact.score.total, Math.max(...totals));
assert.equal(exact.ties, totals.filter(n => n === exact.score.total).length);
const fixed = optimum(first, labels, [3, 2]);
assert.equal(fixed.tested, 6);
assert.deepEqual(fixed.ids.slice(0, 2), [3, 2]);
assert.equal(arrange(first, labels).next().value, 100);
const desk = display(first, labels, labels);
assert.ok(desk.full);
assert.ok(desk.move(0, 4));
assert.deepEqual(desk.ids, [1, 2, 3, 4, 0]);
assert.ok(desk.undo());
assert.ok(desk.redo());
assert.ok(desk.toggle(2));
assert.equal(desk.full, false);
assert.equal(desk.toggle(9), false);
assert.ok(desk.undo());
assert.ok(desk.move(0, 2));
assert.equal(desk.redo(), false);
assert.equal(desk.move(-1, 0), false);
assert.equal(desk.change([0, 0]), false);

let stored = '';
const storage = { getItem: () => stored, setItem: (_, value) => { stored = value; } };
const tourBook = passport(storage);
assert.equal(tourBook.submit(empty), false);
assert.equal(tourBook.show([]), false);
assert.equal(tourBook.start(-1), false);
for (const [hall, seed] of tour.entries()) {
  assert.ok(tourBook.start(hall));
  const book = catalogue(hall, seed);
  for (let half = 0; half < 2; half++) {
    assert.equal(new Set(book.lots.slice(9 * half, 9 * half + 9).map(lot => lot.piece)).size, 9);
  }
  for (let round = 0; round < rounds; round++) {
    const state = tourBook.game.state;
    const suggestion = plan(state, 0, 'match');
    assert.ok(valid(state, 0, suggestion));
    const passed = submit(state, empty);
    assert.ok(tourBook.submit(suggestion));
    const next = tourBook.game.state;
    const frame = next.history.at(-1);
    assert.deepEqual(frame.bids.slice(1), passed.history.at(-1).bids.slice(1));
    for (let seat = 0; seat < 3; seat++) {
      const spent = next.history.flatMap(row => row.lots).filter(lot => lot.winner === seat)
        .reduce((sum, lot) => sum + lot.price, 0);
      assert.equal(next.accounts[seat].balance, book.rules.budget - spent);
      assert.ok(next.accounts[seat].balance >= 0);
    }
    const owned = next.accounts.flatMap(account => account.stock);
    assert.equal(new Set(owned).size, owned.length);
    assert.deepEqual(passport(storage).game.state, next);
    assert.equal(resume(tourBook.game.code).code, tourBook.game.code);
  }
  assert.equal(tourBook.submit(empty), false);
  const game = tourBook.game;
  const selected = optimum(book, game.state.accounts[0].stock);
  assert.equal(finish(game.state, []), null);
  assert.ok(tourBook.show(selected.ids));
  assert.equal(tourBook.show(selected.ids), false);
  assert.equal(game.result.stars, 3);
  assert.equal(game.result.player.rank, 1);
  assert.deepEqual(decode(game.code).result, game.result);
  assert.deepEqual(resume(game.code).result, game.result);
  assert.equal(passport(storage).stars, (hall + 1) * 3);
}
const score = tourBook.stars;
assert.equal(score, 18);
assert.ok(tourBook.start(0));
for (let i = 0; i < rounds; i++) assert.ok(tourBook.submit(empty));
assert.ok(tourBook.show([]));
assert.equal(tourBook.game.result.stars, 0);
assert.equal(tourBook.stars, score);
const code = tourBook.game.code;
assert.ok(resume(code));
for (const bad of ['KAC1/0/1/1.0.0/_', 'KAC1/0/1//0', 'KAC1/00/1//_', 'KAC1/1/001//_',
  'KAC1/0/1/42.5.0/_', code + '18', code + '/', {}, '', null, 'KAC1/0/1//_\n']) {
  assert.equal(decode(bad), null);
  assert.equal(tourBook.restore(bad), false);
  assert.equal(tourBook.game.code, code);
}
assert.equal(replay(first, [empty, null]), null);
assert.equal(finish(start, []), null);
assert.equal(encode(start), 'KAC1/0/1//_');
assert.equal(sale(first, [empty, empty, empty, empty, empty, empty, empty]), null);
stored = '{';
assert.equal(passport(storage).stars, 0);
const privateTour = passport({ getItem() { throw Error(); }, setItem() { throw Error(); } });
assert.ok(privateTour.start(2));
assert.ok(privateTour.submit(empty));
assert.equal(privateTour.saved, false);
