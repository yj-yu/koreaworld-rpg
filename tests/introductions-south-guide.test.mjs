import test from 'node:test';
import assert from 'node:assert/strict';
import { day, limit, startTrip, travel, choices, retrace, roads } from '../public/god/introductions/south-road.js';
import { directions, guide, tally, preferences } from '../public/god/introductions/south-guide.js';

function solve(start, settings = {}, via = null) {
  const iterator = guide(start, via, settings);
  let step;
  do { step = iterator.next(); } while (!step.done);
  return step.value;
}

test('the coach, rail and local connections never return to a previous job site', () => {
  function visit(at, seen) {
    assert.ok(!seen.includes(at));
    const onward = roads.filter(r => r.from === at);
    if (!onward.length) assert.equal(at, 'cape');
    for (const r of onward) visit(r.to, [...seen, at]);
  }
  visit('seoul', []);
});

test('different priorities produce playable tradeoffs from the same departure', () => {
  const start = startTrip();
  const results = preferences.map(priority => solve(start, { priority }));
  for (const s of results) {
    assert.equal(s.at, 'cape');
    assert.deepEqual(retrace(s.log.map(x => x.id)), s);
    assert.ok(s.log.every(a => !a.handling));
  }
  const [early, rest, cash, friends] = results.map(tally);
  assert.ok(early.time < rest.time);
  assert.ok(rest.work < early.work);
  assert.ok(cash.money > friends.money && cash.money > early.money);
  assert.equal(friends.friends, 9);
  assert.ok(friends.friends > cash.friends);
  assert.deepEqual(start, startTrip());
});

test('a hard cutoff allows the exact arrival but rejects a minute less', () => {
  const s = startTrip();
  const best = solve(s, {}, 'mokpo');
  for (const priority of preferences) {
    assert.equal(solve(s, { priority, deadline: best.time - 1 }, 'mokpo'), null);
    const onTime = solve(s, { priority, deadline: best.time }, 'mokpo');
    assert.equal(onTime.time, best.time);
    assert.ok(onTime.log.some(a => a.to === 'mokpo'));
  }
});

test('filters apply to future actions without erasing earlier connections or paid work', () => {
  const start = startTrip();
  const avoid = ['rail', 'coach'];
  assert.equal(solve(start, { avoid }), null);
  const s = travel(travel(start, 'coach-sejong'), 'work');
  const trip = solve(s, { priority: 'work', avoid }, 'sejong');
  assert.equal(trip.log[0].kind, 'coach');
  assert.deepEqual(trip.log.slice(0, 2), s.log);
  assert.ok(trip.log.slice(2).every(a => !avoid.includes(a.kind)));
  assert.deepEqual(trip, retrace(trip.log.map(a => a.id)));
  assert.equal(solve(s, { deadline: s.time - 1 }), null);
});

// Exhaustive reference with no dominance pruning and no route ranking helpers.
function enumerate(s, avoid, deadline, results) {
  if (s.at === 'cape') {
    results.push(s);
    return;
  }
  for (const a of choices(s)) {
    if (!a.reason && a.time <= deadline && !avoid.includes(a.kind)) {
      enumerate(travel(s, a.id), avoid, deadline, results);
    }
  }
}

test('on the last day all four decisions match exhaustive play from southern towns', () => {
  const shifts = s => s.log.filter(x => x.kind === 'work').length;
  const compare = {
    time: (a, b) => a.time - b.time,
    work: (a, b) => shifts(a) - shifts(b) || a.time - b.time,
    money: (a, b) => b.money - a.money || a.time - b.time,
    friends: (a, b) => b.met.length - a.met.length || a.time - b.time,
  };
  for (const at of ['gwangju', 'naju', 'mokpo', 'haenam']) {
    for (const [money, stamina, avoid, offset] of [[7000, 6, [], 420], [12000, 10, ['rail'], 510],
      [200, 3, ['hike'], 620], [2800, 9, ['local'], 340]]) {
      const s = { ...startTrip(), at, time: 2 * day + offset, money, stamina };
      const all = [];
      enumerate(s, avoid, limit, all);
      for (const priority of preferences) {
        const best = solve(s, { avoid, priority });
        if (!all.length) assert.equal(best, null);
        else {
          assert.ok(best);
          const expected = all.sort(compare[priority])[0];
          assert.equal(compare[priority](best, expected), 0, at + '/' + priority);
        }
      }
    }
  }
});

test('comparison stops promptly on navigation, even after alternatives have been found', async () => {
  const controller = new AbortController();
  let count = 0;
  const answer = await directions(startTrip(), null, controller.signal, () => {
    if (++count === 7) controller.abort();
  }, { priority: 'friends' });
  assert.equal(answer, null);
  assert.equal(count, 7);
});
