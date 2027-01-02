import test from 'node:test';
import assert from 'node:assert/strict';
import { alternativesFor, formatClock, options, outcome, start, step, timetable } from '../public/journey/bongyang-late-night/engine.js';
import { journal, memory } from '../public/journey/bongyang-late-night/journal.js';
import { openBongyangLateNight } from '../public/journey/bongyang-late-night/index.js';

const choose = (state, prefix) => options(state).find(row => row.key.startsWith(prefix)).key;
const ride = (state, id) => {
  let s = step(state, 'select/' + id);
  s = step(s, 'walk/' + id);
  return step(s, 'board/' + id);
};

test('weekday direct choice walks to a platform and arrives through the real input flow', () => {
  const s = ride(start(5, 23 * 60 + 20), 'direct-weekday');
  assert.equal(s.at, 'cheongnyangni');
  assert.equal(outcome(s), 'arrived');
  assert.equal(formatClock(s.minute), '00:54 (+1일)');
});

test('missing the selected train creates alternatives across midnight and recovers by first train plus transfer', () => {
  let s = start(5, 23 * 60 + 44);
  s = step(s, choose(s, 'select/direct-weekday'));
  s = step(s, choose(s, 'walk/direct-weekday'));
  s = step(s, 'missed');
  assert.equal(s.status, 'replanning');
  assert.ok(alternativesFor(s).some(row => row.id === 'first-train'));
  s = step(s, 'replan');
  s = ride(s, 'first-train');
  assert.equal(s.at, 'jecheon');
  assert.equal(s.status, 'planning');
  s = step(s, choose(s, 'select/jecheon-connection'));
  s = step(s, choose(s, 'walk/jecheon-connection'));
  s = step(s, choose(s, 'board/jecheon-connection'));
  assert.equal(s.at, 'home');
  assert.equal(s.status, 'arrived');
  assert.equal(s.minute, 1874);
});

test('cancel is a terminal recovery and cannot be double-applied', () => {
  const s = step(start(), 'cancel');
  assert.equal(outcome(s), 'cancelled');
  assert.deepEqual(options(s), []);
  assert.throws(() => step(s, 'cancel'), /허용되지 않은/);
});

test('weekday and weekend boards expose different operating days', () => {
  assert.ok(timetable(5).some(row => row.id === 'direct-weekday'));
  assert.ok(!timetable(0).some(row => row.id === 'direct-weekday'));
  assert.ok(timetable(0).some(row => row.id === 'direct-weekend'));
});

test('journal saves, re-enters, rewinds and ignores corrupt storage', () => {
  const store = memory();
  const first = journal({ store, day: 5, minute: 23 * 60 + 20 });
  first.act('select/direct-weekday');
  first.act('walk/direct-weekday');
  const second = journal({ store, day: 5, minute: 23 * 60 + 20 });
  assert.deepEqual(second.state, first.state);
  assert.equal(second.rewind(1), true);
  assert.equal(journal({ store, day: 5, minute: 23 * 60 + 20 }).state.at, 'bongyang');
  store.setItem('koreaworld:bongyang-late-night:v1', '{broken');
  const recovered = journal({ store, day: 5, minute: 23 * 60 + 20 });
  assert.equal(recovered.warning, 'unreadable');
  assert.equal(recovered.moves.length, 0);
});

test('double click cannot duplicate a fare or a move', () => {
  const store = memory();
  const book = journal({ store, day: 5, minute: 23 * 60 + 20 });
  book.act('select/direct-weekday');
  book.act('walk/direct-weekday');
  book.act('board/direct-weekday');
  assert.equal(book.state.fare, 8400);
  assert.throws(() => book.act('board/direct-weekday'));
  assert.equal(journal({ store, day: 5, minute: 23 * 60 + 20 }).state.fare, 8400);
});

test('regional card entry renders choices, persists a click, and resumes after re-entry', () => {
  const store = memory();
  let cards = [];
  const draw = (done, heading, text, buttons) => cards.push({ done, heading, text, buttons });
  const first = openBongyangLateNight({ storage: store, day: 5, minute: 1400, addCard: draw });
  assert.match(cards[0].heading, /봉양역/);
  const select = cards[0].buttons.find(([label]) => label.includes('직통'));
  assert.ok(select);
  select[1]();
  assert.equal(first.state.selected, 'direct-weekday');
  cards = [];
  const resumed = openBongyangLateNight({ storage: store, day: 5, minute: 1400, addCard: draw });
  assert.equal(resumed.state.selected, 'direct-weekday');
  assert.ok(cards[0].buttons.some(([label]) => label.includes('플랫폼')));
  cards[0].buttons.find(([label]) => label.includes('취소'))[1]();
  assert.equal(resumed.state.status, 'cancelled');
});
