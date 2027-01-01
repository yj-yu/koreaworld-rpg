import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cityGraph } from '../public/god/introductions/city-chain.js';
import { calendar, dayMissions, dayBook, appointments, replayDay, tickets } from '../public/god/introductions/city-calendar.js';
import { matchWeek, weekChallenge, timeline, compareDays, combinedRecords } from '../public/god/introductions/city-week.js';

const data = name => JSON.parse(readFileSync(new URL('../public/data/npc/' + name + '.json', import.meta.url)));
const people = data('seoul-citizens').citizens;
const routines = data('routines');
const graph = cityGraph(people, routines.rel, [], calendar(routines));
const decks = await Promise.all([0, 1].map(day => dayMissions(graph, day)));
const pairs = matchWeek(...decks);

// Exhaustive reference. Do not use planDay, its objective functions,
// ticket cutoffs or its time pruning.
function enumerate(mission) {
  const results = [];
  function visit(keys) {
    const state = replayDay(graph, mission, keys);
    if (state.at === mission.target) {
      results.push({ used: tickets - state.left, time: state.time, walk: state.walk, keys });
      return;
    }
    if (keys.length > mission.length) return;
    const moves = appointments(graph, mission.day, mission.start, state);
    for (const move of moves) {
      if (!move.late) visit([...keys, move.key]);
    }
  }
  visit([]);
  return results;
}
function reference(weekday, rest, budget) {
  const options = [];
  for (const a of weekday) for (const b of rest) {
    if (a.used + b.used > budget) continue;
    options.push({ last: Math.max(a.time, b.time), sum: a.time + b.time, used: a.used + b.used, walk: a.walk + b.walk });
  }
  return options.sort((a, b) => a.last - b.last || a.sum - b.sum || a.used - b.used || a.walk - b.walk)[0];
}

test('paired schedules preserve direction and support chains of different lengths', () => {
  assert.ok(pairs.length > 0);
  assert.ok(pairs.some(p => p.missions[0].length !== p.missions[1].length));
  for (const pair of pairs) {
    for (const [day, i] of pair.indices.entries()) {
      const m = decks[day][i];
      assert.equal(m.start, pair.start);
      assert.equal(m.target, pair.target);
      assert.equal(m.day, day);
    }
  }
  assert.deepEqual(matchWeek([{ start: 0, target: 2 }], [{ start: 2, target: 0 }]), []);
});

test('two-day recommendations agree with every feasible pair of runs and allow stepwise play', () => {
  for (const pair of pairs) {
    const challenge = weekChallenge(graph, pair);
    const [a, b] = pair.missions.map(enumerate);
    const minimum = Math.min(...a.map(r => r.used)) + Math.min(...b.map(r => r.used));
    assert.equal(challenge.minimum, minimum);
    assert.equal(challenge.budget, Math.min(minimum + 1, 4));
    assert.deepEqual(challenge.best.result, reference(a, b, challenge.budget));
    const books = pair.missions.map(m => dayBook(graph, m));
    for (const [day, book] of books.entries()) {
      const limit = challenge.best.split[day];
      for (let i = 0; i <= pair.missions[day].length; i++) {
        const tip = book.hint('time', limit);
        assert.equal(tip.rewind, 0);
        assert.ok(tickets - tip.left <= limit);
        assert.ok(book.move(tip.leg.key));
      }
      assert.ok(book.snapshot().done);
      assert.ok(book.seek(0));
      assert.ok(book.recallBudget(limit));
    }
    const [result] = combinedRecords(books, challenge.budget);
    assert.deepEqual(result.result, challenge.best.result);
    const [first, second] = result.runs.map(run => run.state);
    const comparison = compareDays(first, second);
    assert.equal(comparison.delta.finish, second.time - first.time);
    assert.equal(comparison.delta.tickets, first.left - second.left);
    assert.equal(comparison.common[0].contact, pair.start);
    assert.equal(comparison.common.at(-1).contact, pair.target);
    assert.ok(comparison.at(comparison.times.at(-1)).every(p => p.kind === 'finished'));
    for (const track of comparison.tracks) {
      assert.equal(track.elapsed, Object.values(track.totals).reduce((a, b) => a + b));
      assert.ok(track.pieces.every((p, i) => p.to > p.from && (!i || track.pieces[i - 1].to === p.from)));
    }
  }
});

test('alternative ticket totals survive cursor edits and do not mutate an earlier score', () => {
  const pair = pairs.find(p => weekChallenge(graph, p).options.length > 1);
  const books = pair.missions.map(m => dayBook(graph, m));
  assert.deepEqual(combinedRecords(books, 4), []);
  const all = pair.missions.map(enumerate);
  for (const [day, book] of books.entries()) {
    for (const run of all[day]) {
      book.seek(0);
      for (const key of run.keys) assert.ok(book.move(key));
    }
    assert.equal(book.hint('time', -1), null);
    assert.equal(book.hint('time', 3), null);
    assert.equal(book.recallBudget(3), false);
    const copy = book.weekRecords();
    copy[0].state.log.length = 0;
    assert.ok(book.weekRecords()[0].state.log.length);
  }
  for (let i = 0; i <= 4; i++) {
    assert.deepEqual(combinedRecords(books, i)[0]?.result, reference(...all, i));
  }
});

test('shared clock handles different starts, consecutive events and exact end boundaries', () => {
  const visit = (to, begin, end, arrive = begin, ride = false) => ({ to, begin, end, arrive, ride });
  const a = { at: 4, time: 600, walk: 70, left: 2, wait: 14, log: [visit(0, 570, 575), visit(4, 590, 600, 576)] };
  const b = { at: 4, time: 625, walk: 0, left: 1, wait: 0, log: [visit(0, 600, 605), visit(4, 615, 625, 615, true)] };
  const view = compareDays(a, b);
  assert.equal(view.at(569), null);
  assert.equal(view.at(575)[0].kind, 'walk');
  assert.equal(view.at(576)[0].kind, 'wait');
  assert.equal(view.at(590)[0].kind, 'meet');
  assert.equal(view.at(599)[1].kind, 'before');
  assert.deepEqual(view.at(600).map(p => p.kind), ['finished', 'meet']);
  assert.equal(view.at(605)[1].kind, 'ride');
  assert.equal(view.at(626), null);
  assert.equal(timeline({ log: [] }), null);
  assert.equal(compareDays(a, { ...b, at: 3 }), null);
});
