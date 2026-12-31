import assert from 'node:assert/strict';
import { startSession } from '../public/journey/local-quiz/expedition/session.js';

const stop = (key, answers) => ({
  key,
  cards: answers.map((answer, i) => ({
    question: key + i, answer, options: ['left', 'middle', 'right'],
  })),
});
const stops = [stop('first', [0, 2, 1]), stop('second', [2, 0, 1])];
const cards = stops.flatMap(s => s.cards);
const original = structuredClone(stops);
const json = data => JSON.parse(JSON.stringify(data));

assert.throws(() => startSession([]), /Empty expedition/);
const initial = startSession(stops);
assert.deepEqual(initial.snapshot(), {
  keys: ['first', 'second'], sizes: [3, 3], answers: [], pending: false,
});
for (const option of [-1, 3, 0.5, '1', true, undefined, null, NaN, Infinity, {}, []]) {
  assert.equal(initial.answer(option), false);
  assert.equal(initial.advance(), false);
  assert.equal(initial.summary().answered, 0);
}
assert.equal(initial.review(), false);
for (const change of [
  {keys: ['first']}, {keys: ['second', 'first']}, {sizes: [3, 4]},
  {answers: [1, 2, 0, 0, 1, 2, 2]}, {pending: true},
]) {
  assert.throws(() => startSession(stops, {...initial.snapshot(), ...change}), /Changed itinerary/);
}
for (const invalid of [-1, 3, '2', null, 0.7]) {
  assert.throws(() => startSession(stops, {
    ...initial.snapshot(), answers: [0, invalid], pending: true,
  }), /Invalid answer/);
}

// At each boundary, compare the live state with a reload, including the
// last explanation. No advance or answer should be counted twice.
function reload(session) {
  const record = json(session.snapshot());
  const copy = startSession(stops, record);
  assert.deepEqual(copy.current(), session.current());
  assert.deepEqual(copy.summary(), session.summary());
  assert.deepEqual(copy.snapshot(), record);
  return copy;
}

function attempt(session, card, right) {
  const option = (card.answer + (right ? 0 : 1)) % 3;
  assert.equal(session.current().card, card);
  assert.equal(session.current().selected, undefined);
  assert.equal(session.advance(), false);
  assert.equal(session.answer(option), true);
  assert.equal(session.current().selected, option);
  assert.equal(session.answer((option + 1) % 3), false);
  assert.equal(session.current().selected, option);
  assert.equal(session.review(), false);
}

// All subsets of misses across two stops exercise non-contiguous review
// indices, including a first stop with no mistakes and vice versa.
for (let mask = 0; mask < 1 << cards.length; mask++) {
  let session = reload(startSession(stops));
  const wrong = [];
  const byStop = [0, 0];
  for (const [i, card] of cards.entries()) {
    const right = !(mask & (1 << i));
    const stopIndex = Math.floor(i / 3);
    if (!right) wrong.push(i);
    else byStop[stopIndex]++;
    assert.deepEqual(session.current(), {
      stop: stops[stopIndex], stopIndex, step: i % 3, card,
      selected: undefined, index: i, total: cards.length, phase: 'trip',
    });
    attempt(session, card, right);
    assert.equal(session.snapshot().pending, true);
    session = reload(session);
    assert.equal(session.answer(0), false);
    assert.equal(session.summary().answered, i + 1);
    assert.equal(session.summary().missed, wrong.length);
    assert.deepEqual(session.summary().visits.map(v => v.correct), byStop);
    assert.equal(session.advance(), true);
    assert.equal(session.advance(), false);
    session = reload(session);
  }
  const first = session.summary();
  assert.equal(first.correct, cards.length - wrong.length);
  assert.equal(first.total, cards.length);
  assert.deepEqual(first.visits.map(v => v.answered), [3, 3]);
  assert.equal(session.current(), null);
  assert.equal(session.answer(0), false);
  const immutable = session.snapshot();
  const altered = session.snapshot();
  altered.answers.length = 0;
  altered.keys.reverse();
  altered.sizes[0]++;
  assert.deepEqual(session.snapshot(), immutable);

  // Retry three times: first repeat every mistake, then fix alternate
  // ones, then finish any that remain. Keep the original first score.
  let remaining = wrong;
  for (let pass = 0; pass < 3 && remaining.length; ++pass) {
    assert.equal(session.review(), true);
    assert.equal(session.review(), false);
    assert.equal(session.summary().missed, 0);
    const retry = [];
    for (const [j, i] of remaining.entries()) {
      const item = session.current();
      assert.equal(item.phase, 'review');
      assert.equal(item.index, j);
      assert.equal(item.total, remaining.length);
      assert.equal(item.stop, stops[Math.floor(i / 3)]);
      assert.equal(item.step, i % 3);
      const right = pass === 2 || (pass === 1 && j % 2 === 1);
      if (!right) retry.push(i);
      attempt(session, cards[i], right);
      assert.equal(session.summary().missed, retry.length);
      assert.deepEqual(session.snapshot(), immutable);
      assert.equal(session.advance(), true);
      assert.equal(session.advance(), false);
    }
    assert.equal(session.current(), null);
    assert.deepEqual(session.summary().visits, first.visits);
    assert.equal(session.summary().correct, first.correct);
    assert.equal(session.summary().answered, first.answered);
    remaining = retry;
  }
  assert.equal(session.summary().missed, 0);
  assert.equal(session.review(), false);
  assert.equal(session.answer(0), false);
}
assert.deepEqual(stops, original);
console.log('Expedition sessions: 64 answer patterns, reloads and successive missed-only reviews');
