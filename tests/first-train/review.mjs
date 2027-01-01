import test from 'node:test';
import assert from 'node:assert/strict';
import { journal } from '../../public/journey/first-train/journal.js';
import { step, start, outcome, options } from '../../public/journey/first-train/engine.js';
import { nights } from '../../public/journey/first-train/nights.js';
import { letters } from '../../public/journey/first-train/letters.js';
import { receipt, alternatives, milestones, objectives } from '../../public/journey/first-train/debrief.js';
import { mailbox, review } from '../../public/journey/first-train/trip-cards.js';

function bookFor(id, moves) {
  const book = journal(id, undefined);
  for (const move of moves) book.act(move);
  return book;
}

test('trip receipt adds up across waiting, riding, walking, errands and transfers', () => {
  const book = bookFor('clear', ['take/bread', 'wait', 'wait', 'owl/hapjeong', 'give',
    'eat', 'river/station', 'walk/home']);
  const report = receipt(book.states, book.moves);
  assert.equal(report.walking + report.waiting + report.riding + report.other, report.elapsed);
  assert.equal(report.walking, book.state.walked);
  assert.equal(report.waiting, book.state.waited);
  assert.equal(report.total, book.state.spent);
  assert.equal(report.discounts, 0); // 31 minutes between arrival and departure.
  const transfer = bookFor('transfer', ['press/hapjeong', 'river/station']);
  assert.equal(receipt(transfer.states, transfer.moves).discounts, 1000);
  assert.equal(report.other, 9);
  assert.equal(report.legs[1].minutes, 10);
  assert.equal(report.legs[1].at, 1);
  assert.equal(report.legs[2].at, 3);
  assert.equal(report.low, Math.min(...book.states.map(s => s.energy)));
  assert.deepEqual(report.stops, ['hongdae', 'hapjeong', 'station', 'home']);
  assert.throws(() => receipt(book.states, []));
  const wrong = book.moves;
  wrong[1] = 'rest';
  assert.throws(() => receipt(book.states, wrong));
});

test('a retrospective option can be played from the indicated checkpoint', () => {
  const book = bookFor('clear', ['walk/hapjeong', 'taxi']);
  const routes = alternatives(book.states, book.moves);
  assert.ok(routes.some(r => r.type === 'fare'));
  assert.ok(routes.some(r => r.type === 'speed'));
  for (const { type, saved, i, action } of routes) {
    const before = book.states[i], after = book.states[i + 1];
    const other = step(before, action.key);
    assert.equal(other.at, after.at);
    if (type === 'fare') assert.equal(other.cash - after.cash, saved);
    if (type === 'speed') assert.equal(after.minute - other.minute, saved);
    if (type === 'rested') assert.equal(other.energy - after.energy, saved);
  }
  const missed = bookFor('clear', ['take/bread', 'walk/hapjeong', 'return']);
  const handoff = alternatives(missed.states, missed.moves).find(r => r.type === 'parcel');
  assert.equal(handoff.action.kind, 'give');
  assert.equal(handoff.i, 2);
});

test('the result checklist matches the real goal for each night', () => {
  for (const id of Object.keys(nights)) {
    const initial = start(id);
    const states = [initial];
    for (const action of options(initial)) {
      if (!action.blocked) states.push(step(initial, action.key));
    }
    for (const state of states) {
      assert.equal(objectives(state).every(o => o.met), outcome(state) === 'won');
    }
    const letter = letters[id];
    for (const [ko, en] of [letter.subject, letter.sender, ...letter.body]) {
      assert.match(ko, /[가-힣]/);
      assert.doesNotMatch(en, /[가-힣]/);
    }
  }
});

test('mail counts only successful nights and deduplicates repeated deliveries', () => {
  const books = new Map([
    ['clear', bookFor('clear', ['take/bread', 'walk/hapjeong', 'give', 'taxi'])],
    ['crossing', bookFor('crossing', ['take/bread', 'walk/hapjeong', 'give', 'eat',
      'walk/dangsan', 'walk/home'])],
    ['rain', bookFor('rain', ['taxi', 'walk/home'])]
  ]);
  const page = milestones(books);
  assert.deepEqual(page.wins, ['clear', 'crossing']);
  assert.deepEqual(page.helped, ['bread']);
  assert.deepEqual(page.bridges, ['yanghwa']);
  assert.equal(page.saved, 30800);
  books.get('clear').rewind(0);
  assert.deepEqual(milestones(books), page);
});

test('a saved letter opens after rewind, and the receipt returns to the chosen leg', () => {
  const book = bookFor('clear', ['wait', 'wait', 'press/home']);
  let rows, index;
  const draw = render => {
    rows = [];
    render((done, heading, description, buttons = []) => {
      assert.doesNotMatch(heading + description, /[가-힣]|undefined|NaN/);
      rows.push({ done, heading, buttons });
    });
  };
  review({ draw, book, english: true, board() {}, confirm(i) { index = i; } });
  rows[0].buttons[1][1]();
  rows[2].buttons[0][1]();
  assert.equal(index, 2);
  book.rewind(0);
  const books = new Map([['clear', book]]);
  mailbox({ draw, books, english: true, menu() {} });
  rows[2].buttons[0][1]();
  assert.equal(rows[0].heading, letters.clear.subject[1]);
});
