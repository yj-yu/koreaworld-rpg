import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cityGraph } from '../public/god/introductions/city-chain.js';
import { calendar, dayMissions, appointments, replayDay } from '../public/god/introductions/city-calendar.js';
import { meetMissions, meetPlans, joinMeeting } from '../public/god/introductions/city-meet.js';
import { replayTeam, teamBook, priorities } from '../public/god/introductions/city-team-book.js';
import { cityCode, inspectCity } from '../public/god/introductions/city-archive.js';

const data = name => JSON.parse(readFileSync(new URL('../public/data/npc/' + name + '.json', import.meta.url)));
const cast = data('seoul-citizens').citizens;
const routines = data('routines');
const graph = cityGraph(cast, routines.rel, [], calendar(routines));
const rows = await dayMissions(graph, 0);
const pairs = await meetMissions(graph, rows);

// Independent enumeration through the single-player replay API. Compare
// the complete set, not just one fastest schedule.
function routes(mission) {
  const results = [];
  function search(keys) {
    const state = replayDay(graph, mission, keys);
    if (state.at === mission.target) {
      results.push(state);
      return;
    }
    if (keys.length > mission.length) return;
    for (const choice of appointments(graph, mission.day, mission.start, state)) {
      if (!choice.late) search([...keys, choice.key]);
    }
  }
  search([]);
  return results;
}

function reference(first, second) {
  const both = [];
  const left = routes(first);
  const right = routes(second);
  for (const a of left) {
    for (const b of right) {
      const x = a.log.at(-1);
      const y = b.log.at(-1);
      if (x.window !== y.window) continue;
      if (a.log.slice(0, -1).some(p => b.log.some(q => p.to === q.to))) continue;
      const begin = Math.max(x.window.start, x.arrive, y.arrive);
      const end = begin + Math.max(x.end - x.begin, y.end - y.begin);
      if (end > x.window.end) continue;
      const used = a.log.concat(b.log).filter(m => m.ride).length;
      if (used <= 3) both.push({
        end, used, gap: Math.abs(x.arrive - y.arrive), walk: a.walk + b.walk,
        paths: [a, b].map(s => s.log.map(m => m.key)),
      });
    }
  }
  const budget = Math.min(3, 1 + Math.min(...both.map(r => r.used)));
  return both.filter(r => r.used <= budget);
}

test('weekday catalogue has distinct origins and hosts, with legal shortest paths', () => {
  assert.ok(pairs.length > 0);
  const seen = new Set();
  for (const pair of pairs) {
    const [a, b] = pair.missions;
    assert.equal(a.target, b.target);
    assert.notEqual(a.start, b.start);
    assert.ok(pair.budget > 0 && pair.budget <= 3);
    const key = [a.target, ...[a.start, b.start].sort()].join('/');
    assert.ok(!seen.has(key));
    seen.add(key);
    assert.ok(meetPlans(graph, pair).length);
  }
});

test('route index agrees with independent enumeration including slower arrivals', () => {
  for (const i of [0, Math.floor(pairs.length / 2), pairs.length - 1]) {
    const pair = pairs[i];
    const options = reference(...pair.missions);
    const plans = meetPlans(graph, pair);
    const key = p => JSON.stringify(p.paths);
    assert.deepEqual(plans.map(key).sort(), options.map(key).sort());
    const book = teamBook(graph, pair);
    for (const [goal, order] of [
      ['time', ['end', 'gap', 'used', 'walk']],
      ['together', ['gap', 'end', 'used', 'walk']],
      ['walk', ['walk', 'end', 'gap', 'used']],
    ]) {
      const best = options.sort((a, b) => order.map(k => a[k] - b[k]).find(n => n) || 0)[0];
      const tip = book.hint(goal, 1);
      assert.equal(tip.side, 1);
      for (const metric of order) assert.equal(tip.score[metric], best[metric]);
    }
  }
});

test('changing the planning order preserves the shared result and ticket total', () => {
  const pair = pairs[0];
  const { paths, result } = meetPlans(graph, pair)[0];
  for (const order of [[0, 1], [1, 0]]) {
    const events = order.flatMap(i => paths[i].map(key => [i, key]));
    const view = replayTeam(graph, pair, events);
    assert.deepEqual(view.score, result);
    assert.equal(view.left, pair.budget - result.used);
    assert.equal(replayTeam(graph, pair, [...events, events[0]]), null);
    if (result.used) assert.equal(replayTeam(graph, { ...pair, budget: result.used - 1 }, events), null);
  }
});

test('the longer introduction must fit after the later arrival', () => {
  const path = (start, begin, duration, slot = 0) => ({
    left: 1, walk: 200,
    log: [{ to: start }, { to: 5, key: '5.' + slot + '.0', begin, end: begin + duration,
      arrive: begin, window: { end: 600 } }],
  });
  const first = path(1, 560, 11);
  assert.equal(joinMeeting(first, path(2, 590, 6)), null);
  assert.equal(joinMeeting(first, path(1, 570, 6)), null);
  assert.equal(joinMeeting(first, path(2, 570, 6, 1)), null);
  const exact = joinMeeting(first, path(2, 589, 6));
  assert.deepEqual(exact.waiting, [29, 0]);
  assert.equal(exact.end, 600);
});

test('repair a dead end with minimum rewind without losing the other team’s work', () => {
  const pair = pairs[0];
  const plans = meetPlans(graph, pair);
  const book = teamBook(graph, pair);
  for (const [i, key] of plans[0].paths[0].entries()) {
    const wrong = book.snapshot().choices[0].find(c => !c.reason &&
      !plans.some(p => p.paths[0][i] === c.move.key));
    if (wrong) {
      assert.ok(book.move(0, wrong.move.key));
      const tip = book.hint();
      assert.equal(tip.rewind, 1);
      assert.ok(book.seek(i));
      assert.ok(book.move(tip.side, tip.move.key));
      assert.equal(book.snapshot().redo, 0);
      return;
    }
    book.move(0, key);
  }
  assert.fail('expected an alternative contact');
});

test('restore team proofs from decisions and reject altered sides and truncated records', async () => {
  const pair = pairs[0];
  const book = teamBook(graph, pair);
  for (const goal of priorities) {
    book.seek(0);
    for (let i = 0; i < pair.length + 2; i++) {
      const hint = book.hint(goal, i % 2);
      assert.equal(hint.rewind, 0);
      assert.ok(book.move(hint.side, hint.move.key));
    }
    assert.ok(book.snapshot().score);
    assert.equal(book.hint(goal), null);
  }
  book.seek(2);
  const code = await cityCode(graph, [[6, 0, book.save()]]);
  const shelf = { rows: pairs, done: new Set(), books: new Map() };
  const [entry] = await inspectCity(graph, code, () => shelf);
  assert.ok(entry.install());
  assert.ok(shelf.done.has(0));
  const restored = shelf.books.get(0);
  assert.deepEqual(restored.snapshot(), book.snapshot());
  for (const goal of priorities) {
    assert.ok(restored.recall(goal));
    assert.ok(restored.snapshot().score);
  }
  const [events, cursor, proofs] = book.save();
  events[0][0] = 2;
  assert.equal(teamBook(graph, pair, [events, cursor, proofs]), null);
  assert.equal(teamBook(graph, pair, [[], 0, [proofs[0].slice(1)]]), null);
  assert.equal(book.snapshot().events.length, 2);
});

test('stop the catalogue before reading another origin when the player leaves', async () => {
  const c = new AbortController();
  let count = 0;
  await assert.rejects(meetMissions(graph, rows, {
    signal: c.signal, pause: () => { count++; c.abort(); },
  }), { name: 'AbortError' });
  assert.equal(count, 1);
});
