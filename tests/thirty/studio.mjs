import test from 'node:test';
import assert from 'node:assert/strict';
import { studio, solve, conflict, evaluate, suggestion } from '../../public/journey/thirty/studio/planner.js';
import { production } from '../../public/journey/thirty/studio/session.js';
import { titles } from '../../public/journey/thirty/studio/titles.js';
import { journey, walking } from '../../public/journey/thirty/people/journey.js';
const noop = () => {};

// Small, independent exhaustive oracle. It uses no production conflict or
// pruning code. Three hosts with a handful of eligible starting times each.
function enumerate(station) {
  let minimum = Infinity, count = 0;
  const [a, b] = station.show.blackout;
  const lists = station.riders.map(r => r.slots.filter(s =>
    s.start >= r.trip.arrival + s.extraWalk && (s.end <= a || s.start >= b)));
  for (const x of lists[0]) {
    for (const y of lists[1]) {
      for (const z of lists[2]) {
        const order = [x, y, z].sort((u, v) => u.start - v.start);
        if (order.filter(item => item.mode === 2).length > 1) continue;
        if (order[1].start - order[0].end < station.show.changeover) continue;
        if (order[2].start - order[1].end < station.show.changeover) continue;
        const cost = order.reduce((sum, item) => {
          const { trip, person } = station.riders[item.who];
          const before = Math.max(person.open, trip.arrival);
          return sum + item.start - before + Math.max(0, item.start - person.close);
        }, 0);
        count++;
        minimum = Math.min(cost, minimum);
      }
    }
  }
  return { minimum, count };
}

for (const [level, title] of titles.entries()) {
  test('full schedules on both departures / ' + title[1], () => {
    for (const hold of [false, true]) {
      const station = studio(level, hold);
      const optimum = solve(station, [null, null, null]);
      const actual = evaluate(station, optimum.ids);
      const { count, minimum } = enumerate(station);
      assert.ok(count > 1);
      assert.ok(actual.complete);
      assert.equal(actual.seconds, optimum.seconds);
      assert.equal(actual.seconds, minimum);
      assert.equal(suggestion(station, optimum.ids, 0), null);
      for (const [i, rider] of station.riders.entries()) {
        assert.equal(rider.trip.arrival, journey(station.scene, i, hold).arrival);
        const slot = actual.items[i];
        assert.equal(slot.start % 30, 0);
        assert.ok(slot.ready <= slot.start);
        assert.ok(slot.start >= rider.windows[slot.mode][0]);
        assert.ok(slot.start <= rider.windows[slot.mode][1]);
        assert.equal(slot.extraWalk, slot.mode === 2 ? walking(rider.host.meters, rider.person.speed) : 0);
        assert.ok(slot.start >= station.start && slot.end <= station.end);
        assert.equal(solve(station, optimum.ids, slot).seconds, minimum);
      }
    }
  });
}

test('time conflicts, equipment and changeovers have independent hard boundaries', () => {
  const a = { mode: 0, start: 30, end: 120 };
  assert.equal(conflict(a, { mode: 1, start: 119, end: 200 }, 30), 'overlap');
  assert.equal(conflict(a, { mode: 1, start: 120, end: 200 }, 30), 'setup');
  assert.equal(conflict(a, { mode: 1, start: 149, end: 200 }, 30), 'setup');
  assert.equal(conflict(a, { mode: 1, start: 150, end: 200 }, 30), null);
  assert.equal(conflict({ ...a, mode: 2 }, { mode: 2, start: 900, end: 960 }, 30), 'kit');
});

test('the original clock and the adjusted clock produce different real proposals', () => {
  const now = studio(7, false), held = studio(7, true);
  assert.ok(now.riders[0].slots.filter(s => s.mode === 0).every(s => s.issue === 'early'));
  const blocked = held.riders[0].slots.find(slot => slot.issue === 'bulletin');
  assert.ok(blocked);
  assert.equal(solve(held, [null, null, null], blocked), null);
  const edge = held.riders[0].slots.find(slot => slot.start === held.show.blackout[1] && slot.mode === 0);
  assert.equal(edge.issue, null);
  assert.ok(edge.start >= edge.ready);
  assert.equal(edge.delay, 0);
});

test('preview leaves the actual schedule untouched and booking an impossible solo slot is rejected', () => {
  const game = production(0, false, null, noop);
  assert.deepEqual(game.schedule, [null, null, null]);
  assert.equal(game.current.placed, 0);
  assert.equal(game.preview.placed, 1);
  assert.equal(game.canBook, false);
  assert.equal(game.book(), false);
  assert.equal(game.moves, 0);
  game.mode(1);
  assert.equal(game.preview.placed, 1);
  assert.ok(game.canBook);
  game.book();
  assert.equal(game.current.placed, 1);
  assert.equal(game.who, 1);
  assert.equal(game.result, null);
  assert.equal(game.mode(-1), false);
  assert.equal(game.time(99), false);
  assert.equal(game.focus(1.2), false);
});

test('overlapping teams can be revised and cannot produce a completed record', () => {
  const game = production(0, false, null, noop);
  game.mode(1);
  game.book();
  game.book();
  assert.ok(game.current.issues.some(issue => issue.reason === 'overlap'));
  assert.equal(game.result, null);
  for (let n = 0; n < 3; n++) {
    if (!game.hint()) break;
    assert.ok(game.book());
  }
  assert.ok(game.result);
  assert.equal(game.result.seconds, game.optimal);
});

test('all guided runs recover after saving and replaying the first booking', () => {
  for (let level = 0; level < 8; level++) {
    for (const hold of [false, true]) {
      let saved;
      const store = data => { saved = JSON.stringify(data); };
      let game = production(level, hold, null, store);
      for (let i = 0; i < 3; i++) {
        game.focus((i + 1) % 3);
        const next = game.hint();
        assert.equal(next.seconds, game.optimal);
        assert.equal(next.id, game.item.id);
        assert.equal(game.item.issue, null);
        assert.ok(game.book());
        if (!i) game = production(level, hold, JSON.parse(saved), store);
      }
      assert.equal(game.hint(), null);
      assert.deepEqual(game.result, { moves: 3, seconds: game.optimal });
      game.undo();
      assert.equal(game.result, null);
      const replay = production(level, hold, JSON.parse(saved), store);
      assert.ok(replay.canRedo);
      replay.redo();
      assert.equal(replay.result.seconds, game.optimal);
      replay.reset();
      assert.equal(replay.moves, 0);
      assert.ok(saved.length < 16384);
    }
  }
});

test('ill-formed drafts and other departures cannot write over a valid record', () => {
  const base = { level: 0, v: 1, hold: true, cursor: 0, who: 0, id: 0, log: [] };
  for (const patch of [
    { level: 1 }, { hold: false }, { unknown: 1 }, { who: -1 }, { who: null },
    { id: 500 }, { cursor: .5 }, { log: [[-1, 0]] }, { log: [[1, -1]] },
    { log: [null] }, { log: Array(97).fill([1, 1]) }, { v: 3 }
  ]) {
    const game = production(0, true, { ...base, ...patch }, () => assert.fail('unsupported save replaced'));
    assert.ok(game.readOnly);
    game.hint();
    game.book();
    assert.equal(game.result, null);
  }
});
