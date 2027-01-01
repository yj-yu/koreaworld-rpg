import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cityGraph } from '../public/god/introductions/city-chain.js';
import { calendar, dayMissions, dayBook, appointments, planDay, replayDay, startDay,
  formatClock, travel, tickets } from '../public/god/introductions/city-calendar.js';

const data = name => JSON.parse(readFileSync(new URL('../public/data/npc/' + name + '.json', import.meta.url)));
const people = data('seoul-citizens').citizens;
const routines = data('routines');
const graph = cityGraph(people, routines.rel, [], calendar(routines));

for (const day of [0, 1]) {
  test('every ' + (day ? 'rest day' : 'weekday') + ' mission replays through legal public breaks', async () => {
    const rows = await dayMissions(graph, day);
    assert.ok(rows.length);
    const seen = new Set();
    let tradeoffs = 0;
    for (const m of rows) {
      const key = m.start + '/' + m.target;
      assert.ok(!seen.has(key));
      seen.add(key);
      assert.ok(m.length >= 3 && m.length <= 6);
      assert.notEqual(m.start, m.target);
      const fastest = planDay(graph, m);
      const shortest = planDay(graph, m, undefined, 'walk');
      assert.equal(fastest.time, m.finish);
      assert.ok(shortest.time >= fastest.time && shortest.walk <= fastest.walk);
      if (shortest.walk < fastest.walk) tradeoffs++;
      const replay = replayDay(graph, m, fastest.log.map(entry => entry.key));
      assert.deepEqual(replay, fastest);
      assert.equal(replay.log.length, m.length + 1);
      assert.equal(replay.at, m.target);
      assert.equal(new Set(replay.log.map(x => x.to)).size, replay.log.length);
      assert.equal(replay.left, tickets - replay.log.filter(a => a.ride).length);
      assert.ok(replay.left >= 0);
      for (const [i, a] of replay.log.entries()) {
        assert.ok(a.begin >= a.window.start && a.end <= a.window.end);
        assert.equal(a.late, 0);
        if (!i) {
          assert.equal(a.wait, 0);
          assert.equal(a.to, m.start);
          assert.equal(a.end - a.begin, 5);
        } else {
          const prev = replay.log[i - 1];
          const link = graph.links[prev.to].find(edge => edge.to === a.to);
          assert.equal(a.end - a.begin, 5 + link.minutes);
          assert.equal(a.begin, prev.end + a.trip.minutes + a.wait);
        }
      }
    }
    assert.ok(tradeoffs > 0);
  });
}

test('activities at work or home, invalid windows and non-social trips cannot expose appointments', () => {
  const read = calendar({ plans: { x: [
    [5, 9, 'social_chat', 'home'], [12, 13, 'lunch_local', 'work'],
    [8, 8.5, 'commute_transit', 'shelter'], [13, 12, 'social_chat', 'leisure'],
    [10, 10.05, 'park_leisure', 'leisure'], [18, 21, 'park_leisure', 'leisure'],
    [6, 8.5, 'cafe_break', 'shelter'], [8, null, 'cafe_break', 'shelter'],
  ] } });
  const publicPlace = { lat: 37.5, lon: 127, label: 'omitted' };
  const [week, rest] = read({ uuid: 'x', anchors: {
    leisure: publicPlace, shelter: publicPlace, work: publicPlace, home: publicPlace,
  } });
  assert.deepEqual(rest, []);
  assert.deepEqual(week.map(w => [w.start, w.end]), [[480, 510], [1080, 1200]]);
  assert.deepEqual(week[0].place, { lat: 37.5, lon: 127 });
  assert.equal(formatClock(480), '08:00');
  assert.equal(formatClock(1199), '19:59');
});

function fixture() {
  const slot = (start, end, lat = 37.5) => ({
    start, end, place: { lat, lon: 127 }, activity: 'social_chat',
  });
  const people = [[slot(480, 500)], [slot(485, 491), slot(510, 530)],
    [slot(491, 497)], [slot(497, 503)], [slot(485, 490)]].map((windows, id) => ({ id, windows: [windows] }));
  const links = [[1, 4], [2], [3], [], []].map(ids => ids.map(to => ({ to, kind: 'friend', minutes: 1 })));
  return { people, links };
}

test('a meeting ending exactly at closing counts while a one-minute overrun does not', async () => {
  const g = fixture();
  const [m] = await dayMissions(g, 0);
  assert.equal(m.finish, 503);
  const b = dayBook(g, m);
  assert.ok(b.move('0.0.0'));
  const late = b.snapshot().choices.find(x => x.to === 4);
  assert.equal(late.late, 1);
  assert.equal(b.move(late.key), false);
  assert.equal(b.move('1.0.1'), false);
  assert.ok(b.move('1.1.0'));
  assert.equal(b.hint().rewind, 1);
  assert.ok(b.seek(1));
  assert.equal(b.snapshot().redo, 1);
  for (let i = 0; i < 3; i++) assert.ok(b.move(b.hint().leg.key));
  assert.equal(b.snapshot().redo, 0);
  assert.equal(b.snapshot().records.length, 3);
  assert.equal(b.snapshot().state.time, 503);
  assert.equal(b.move('1.1.0'), false);
  assert.ok(b.seek(0));
  assert.ok(b.recall('tickets'));
  assert.equal(b.snapshot().done, true);
  assert.equal(replayDay(g, m, ['0.0.0', '4.0.0']), null);
});

test('a faster transit leg is optional and a saved ticket can beat it at the same finish time', async () => {
  const g = fixture();
  g.people[1].windows[0].pop();
  g.people[1].windows[0][0].place.lat += 0.01;
  g.people[1].windows[0][0].end = 550;
  g.people[2].windows[0][0].start = 560;
  g.people[2].windows[0][0].end = 580;
  g.people[3].windows[0][0].start = 570;
  g.people[3].windows[0][0].end = 590;
  const [m] = await dayMissions(g, 0);
  const a = planDay(g, m, startDay(), 'time');
  const b = planDay(g, m, startDay(), 'walk');
  assert.equal(a.time, b.time);
  assert.equal(a.left, 2);
  assert.equal(b.left, 0);
  assert.equal(b.walk, 0);
  assert.ok(a.walk > 2000);
  const first = replayDay(g, m, ['0.0.0']);
  const moves = appointments(g, 0, 0, first);
  for (const move of moves.filter(m => m.ride)) {
    assert.ok(move.trip.minutes < travel(first.place, move.window.place, false).minutes);
  }
});

test('switching schedule while indexing stops before the next batch', async () => {
  const controller = new AbortController();
  const progress = [];
  await assert.rejects(dayMissions(graph, 1, {
    signal: controller.signal,
    pause(n) { progress.push(n); controller.abort(); },
  }), { name: 'AbortError' });
  assert.deepEqual(progress, [5]);
});
