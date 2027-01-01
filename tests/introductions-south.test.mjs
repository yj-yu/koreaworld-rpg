import test from 'node:test';
import assert from 'node:assert/strict';
import {
  startTrip, travel, retrace, towns, roads, encounters, choices, nextDeparture, day, limit,
} from '../public/god/introductions/south-road.js';
import { guide, directions } from '../public/god/introductions/south-guide.js';
import { stops, clock } from '../public/god/introductions/south-card.js';

function solve(s, via) {
  const search = guide(s, via);
  let item;
  do { item = search.next(); } while (!item.done);
  return item.value;
}
const option = (s, id) => choices(s).find(a => a.id === id);

test('first shift pays again with a bonus but a third job must wait', () => {
  const start = startTrip();
  assert.equal(start.money, 10000);
  assert.equal(travel(start, 'coach-gwangju'), null);
  const first = travel(start, 'work');
  const second = travel(first, 'work');
  assert.deepEqual(second.met, ['seoul']);
  assert.equal(first.money, 14200);
  assert.equal(second.money, 18820);
  assert.equal(option(second, 'work').reason, 'quota');
  assert.equal(travel(second, 'work'), null);
  const nextDay = travel(second, 'room');
  assert.equal(nextDay.shifts, 0);
  assert.equal(nextDay.streak, 0);
  assert.equal(nextDay.stamina, 10);
  assert.equal(nextDay.money, 15920);
  assert.equal(option(nextDay, 'work').cost, -4200);
  assert.equal(travel(second, 'bench').money, second.money);
  assert.deepEqual(start, startTrip());
});

test('every line can be boarded on time, including the final departure, never after it', () => {
  for (const r of roads) {
    assert.ok(towns[r.from] && towns[r.to] && encounters[r.from]);
    let dep = nextDeparture(r, 0);
    assert.equal(dep, r.first);
    while (dep < day) {
      assert.equal(nextDeparture(r, dep), dep);
      const later = nextDeparture(r, dep + 1);
      assert.ok(later > dep);
      if (later >= day) {
        assert.equal(later, day + r.first);
        const state = { ...startTrip(), at: r.from, time: dep + 1, money: 20000 };
        assert.equal(option(state, r.kind + '-' + r.to).reason, 'overnight');
      }
      dep = later;
    }
  }
});

test('late arrivals cannot buy time by starting a meal over midnight, and hikes need daylight', () => {
  const here = { ...startTrip(), at: 'haenam', stamina: 8, time: 600, money: 0 };
  assert.equal(option(here, 'hike-cape').reason, 'tired');
  const last = travel({ ...here, stamina: 9 }, 'hike-cape');
  assert.equal(last.at, 'cape');
  assert.equal(last.stamina, 0);
  assert.equal(last.money, 0);
  assert.equal(travel({ ...here, stamina: 9, time: 601 }, 'hike-cape'), null);
  assert.equal(travel({ ...here, time: day - 35 }, 'meal'), null);
  assert.equal(option({ ...here, time: limit - 1 }, 'bench').reason, 'late');
});

test('replay each recommended journey as ordinary actions with the requested stop', () => {
  for (const via of Object.keys(towns)) {
    const result = solve(startTrip(), via);
    const ids = result.log.map(x => x.id);
    assert.equal(result.at, 'cape');
    assert.ok(stops(result).some(x => x.to === via));
    assert.ok(result.met.length > 0);
    assert.ok(result.time <= limit && result.money >= 0 && result.stamina >= 0);
    assert.equal(result.money, result.log.reduce((n, a) => n - a.cost, 10000));
    assert.deepEqual(retrace(ids), result);
    assert.equal(retrace([...ids, 'work']), null);
    assert.equal(travel(result, 'jump'), null);
    assert.equal(choices(result).length, 0);
  }
});

test('a missed fork stays missed, but a visited waypoint remains satisfied', () => {
  const s = travel(startTrip(), 'coach-daejeon');
  assert.equal(solve(s, 'sejong'), null);
  const future = solve(s, 'seoul');
  assert.equal(future.at, 'cape');
  assert.deepEqual(future.log[0], s.log[0]);
  assert.equal(clock(day + 9, (_, en) => en), 'Day 2 00:09');
});

test('end the board trip on shortcuts, insufficient resources and invalid replays', () => {
  for (const key of ['jump', 'fly']) {
    const end = travel(startTrip(), key);
    assert.equal(end.end, key);
    assert.equal(travel(end, 'meal'), null);
    assert.equal(solve(end), null);
  }
  const state = { ...startTrip(), at: 'haenam', time: limit - 60, money: 1400, stamina: 0 };
  assert.equal(travel(state, 'meal').end, 'stranded');
  for (const bad of [null, 'work', [{}], ['constructor'], ['local-cape'], Array(61).fill('work')]) {
    assert.equal(retrace(bad), null);
  }
});

test('opening another notebook activity cancels a route calculation before rendering', async () => {
  const controller = new AbortController();
  let yields = 0;
  const result = await directions(startTrip(), 'mokpo', controller.signal, () => {
    controller.abort();
    yields++;
  });
  assert.equal(result, null);
  assert.equal(yields, 1);
});
