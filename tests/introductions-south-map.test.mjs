import test from 'node:test';
import assert from 'node:assert/strict';
import { towns, roads, choices, startTrip, travel, replayTrip, day, limit } from '../public/god/introductions/south-road.js';
import { departureBoard, marks, links, nodes, fromHere } from '../public/god/introductions/south-network.js';
import { guide } from '../public/god/introductions/south-guide.js';

test('one city button per stop, one stroke per pair, and multiple choices do not disappear', () => {
  assert.deepEqual(Object.keys(nodes).sort(), Object.keys(towns).sort());
  assert.equal(links.length, new Set(roads.map(a => a.from + '/' + a.to)).size);
  assert.equal(links.flatMap(edge => edge.services).length, roads.length);
  for (const edge of links) {
    assert.deepEqual(edge.points[0], nodes[edge.from]);
    assert.deepEqual(edge.points.at(-1), nodes[edge.to]);
    for (const [x, y] of edge.points) assert.ok(x >= 0 && x <= 300 && y >= 0 && y <= 600);
    for (const a of edge.services) assert.ok(a.from === edge.from && a.to === edge.to);
  }
  const board = departureBoard(startTrip(), 'seoul');
  assert.deepEqual(board.services.filter(a => a.to === 'daejeon').map(a => a.kind), ['coach', 'rail']);
  assert.equal(departureBoard(startTrip(), 'haenam').services.length, 2);
  assert.equal(departureBoard(startTrip(), 'constructor'), null);
});

test('every departure button obeys resource, daylight, rest and deadline rules at all stops', () => {
  for (const town of Object.keys(towns)) {
    for (const time of [390, 600, 601, 1320, day + 710, 2 * day + 967, limit]) {
      for (const [money, stamina] of [[0, 9], [30000, 1], [8000, 8]]) {
        const s = { ...startTrip(), at: town, time, money, stamina };
        const view = departureBoard(s, town);
        for (const r of view.services) {
          const offer = choices(s).find(a => a.id === r.id);
          assert.equal(r.canBoard, !offer.reason);
          const next = travel(s, r.id);
          assert.equal(!!next, r.canBoard);
          if (next) {
            assert.equal(next.at, r.to);
            assert.equal(next.time, r.times[0].arrive);
            assert.equal(next.money, money - r.fare);
          }
          let previous = time - 1;
          for (const t of r.times) {
            assert.ok(t.depart > previous);
            assert.equal(t.arrive - t.depart, r.mins);
            assert.ok(t.arrive <= limit);
            assert.equal(t.tomorrow, Math.floor(time / day) !== Math.floor(t.depart / day));
            previous = t.depart;
          }
        }
      }
    }
  }
});

test('a late visitor sees tomorrow but cannot board in advance', () => {
  const late = { ...startTrip(), at: 'haenam', time: 1300 };
  for (const r of departureBoard(late, late.at).services) {
    assert.equal(r.times.length, 3);
    assert.ok(r.times.every(t => t.tomorrow));
    assert.equal(r.reason, 'overnight');
    assert.equal(r.canBoard, false);
  }
  const final = { ...late, time: limit - 1 };
  assert.ok(departureBoard(final, final.at).services.every(r => !r.times.length && !r.canBoard));
  const ended = travel(startTrip(), 'fly');
  assert.ok(departureBoard(ended, 'seoul').services.every(r => !r.canBoard));
});

test('future boards use planned arrivals while missed branches are only for reference', () => {
  const start = startTrip();
  const iterator = guide(start, 'mokpo');
  let item;
  do { item = iterator.next(); } while (!item.done);
  const plan = item.value;
  const s = travel(start, plan.log[0].id);
  const stop = departureBoard(s, 'mokpo', plan);
  assert.ok(stop.planned);
  assert.equal(stop.time, plan.log.find(a => a.to === 'mokpo').time);
  assert.ok(stop.services.every(a => !a.canBoard));
  const beyond = replayTrip(['coach-sejong', 'local-daejeon']).at(-1);
  const past = departureBoard(beyond, 'sejong');
  assert.equal(past.arrival, beyond.log[0].time);
  assert.equal(past.reachable, false);
  assert.ok(!fromHere('jeonju').has('sejong'));
  assert.ok(fromHere('seoul').has('cape'));
});

test('shared roads keep rival marks even when the player follows the same line and pauses for work', () => {
  const path = replayTrip(['coach-sejong', 'work', 'local-daejeon']);
  const rival = replayTrip(['coach-sejong', 'work', 'local-iksan']).at(-1);
  const edges = marks(path[2], rival, path[3]);
  const first = edges.find(e => e.id === 'seoul/sejong');
  assert.ok(first.passed && first.opponent && !first.next);
  const other = edges.find(e => e.id === 'sejong/iksan');
  assert.ok(!other.passed && other.opponent && !other.next);
  assert.equal(edges.filter(e => e.next).length, 1);
  assert.equal(edges.find(e => e.next).to, 'daejeon');
  assert.equal(marks(startTrip()).filter(e => e.opponent || e.passed || e.next).length, 0);
});
