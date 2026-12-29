import assert from 'node:assert/strict';
import test from 'node:test';
import { serviceFor } from '../public/app-ext/regional-transit/planner-time.js';
import { createPlanner } from '../public/app-ext/regional-transit/planner.js';

const stops = [0, 500, 500, 1000, 1500, 2000].map(x => ({ x, z: 0 }));
const route = (stops, departures, offsets) => ({ stops, departures, offsets });

test('boarding columns widen independently without losing repeated platform positions', () => {
  for (const position of [255, 256, 65535, 65536]) {
    // All earlier visits are at a different platform. The penultimate
    // stop is the only boarding for stop 1 and the maximum stored index.
    const line = route([...Array(position).fill(0), 1, 2], [600], [...Array(position).fill(0), 1, 3]);
    const planner = createPlanner({ stops, routes: [line] });
    assert.deepEqual(planner.board(1, 600).map(row => [row.route, row.index, row.depart]), [[0, position, 601]]);
    assert.equal(planner.plan(1, 2, 600, { maxTransfers: 0 }).legs[0].start, position);
    assert.deepEqual(planner.board(2, 600), []);
  }
});

test('route 256, an empty platform and equal-time alternatives retain source order', () => {
  const lines = Array.from({ length: 256 }, () => route([0, 1], [0], [0, 0]));
  lines.push(route([3, 4], [0], [0, 0]));
  const planner = createPlanner({ stops, routes: lines });
  assert.equal(planner.plan(0, 1, 0).legs[0].route, 0);
  assert.equal(planner.plan(3, 4, 0).legs[0].route, 256);
  assert.deepEqual(planner.board(2, 0), []);
  assert.equal(planner.plan(0, 5, 0).status, 'unreachable');
});

test('updated arrivals preserve their own predecessors, including a zero-metre crossing', () => {
  const routes = [
    route([0, 1], [], [0, 1]),
    route([0, 1], [1], [0, 10]),
    route([0, 1], [0], [0, 0]),
    route([2, 3], [3], [0, 8]),
    route([2, 3], [3], [0, 1]),
    route([3, 4], [6], [0, 3])
  ];
  const planner = createPlanner({ stops, routes });
  const trip = planner.plan(0, 4, 0);
  assert.deepEqual(trip.legs.map(leg => leg.route ?? leg.type), [2, 'walk', 4, 5]);
  assert.deepEqual(trip.legs[1], { type: 'walk', from: 1, to: 2, meters: 0, depart: 0, arrive: 1, estimated: true });
  assert.equal(trip.arrive, 9);
  assert.equal(planner.plan(0, 4, 1).status, 'ended');
  assert.equal(planner.plan(0, 4, 0, { maxTransfers: 1 }).status, 'unreachable');
  assert.deepEqual(planner.plan(0, 4, 0), trip);
});

test('worker stop views respect boundaries, return visits and timetable changes', () => {
  const routes = [
    route([0, 3, 0, 4], [612], [0, 2, 5, 8]),
    route([0, 4], [619], [0, 2]),
    route([4, 5], [623], [0, 3])
  ];
  const buffer = Uint16Array.from(routes.flatMap(line => line.stops));
  let cursor = 0;
  const views = routes.map(line => {
    const start = cursor;
    cursor += line.stops.length;
    return { ...line, stops: buffer.subarray(start, cursor) };
  });
  const expected = createPlanner({ stops, routes });
  const worker = createPlanner({ stops, routes: views });
  for (const minute of [610, 613, 618, 620]) {
    assert.deepEqual(worker.board(0, minute), expected.board(0, minute));
    assert.deepEqual(worker.plan(0, 5, minute), expected.plan(0, 5, minute));
  }
  assert.throws(() => createPlanner({ stops, routes: [{ stops: Uint16Array.of(0, 6) }] }), /Missing regional platform/);
  assert.throws(() => createPlanner({ stops, routes: [{ stops: Uint16Array.of(1) }] }), /Invalid regional route/);
});

test('large last interchanges preserve route order, terminal walks and circular returns', () => {
  const platforms = Array.from({ length: 40 }, (_, i) => ({ x: i * 500, z: 0 }));
  const chain = Array.from({ length: 34 }, (_, i) => i);
  const feeder = route(chain, [600], chain);
  const lines = [
    feeder,
    route([2, 35], [650], [0, 5]),
    // Stop 1 marks this route first even though boarding there is too late.
    route([3, 35, 1, 37], [650], [0, 5, 8, 10]),
    route([38, 34, 38], [650], [0, 3, 7])
  ];
  platforms[34].x = platforms[33].x + 70;
  const planner = createPlanner({ stops: platforms, routes: lines });
  const search = to => planner.plan(0, to, 600, { maxTransfers: 1 });
  assert.equal(search(35).legs.at(-1).route, 2);
  assert.deepEqual(search(38).legs.map(l => [l.type, l.from, l.to]), [
    ['bus', 0, 33], ['walk', 33, 34], ['bus', 34, 38]
  ]);
  assert.equal(search(38).arrive, 657);
  assert.equal(search(39).status, 'unreachable');
});

test('published minute offsets use the smallest safe width without narrowing departure times', () => {
  for (const last of [255, 256, 2879]) {
    const offsets = [0, 7, 7, last];
    const { elapsed, times } = serviceFor(route([0, 1, 2, 3], [1439], offsets), stops);
    assert.equal(elapsed.BYTES_PER_ELEMENT, last === 255 ? 1 : 2);
    assert.deepEqual([...elapsed], offsets);
    assert.equal(times[0], 1439);
  }
  assert.throws(() => serviceFor(route([0, 1, 2], [0], [0, 256, 1]), stops), RangeError);
});

test('estimated loop trips preserve all earlier visits when widening mid-route', () => {
  const platforms = [{ lat: 35, lon: 128 }];
  for (const count of [256, 258]) {
    const { elapsed } = serviceFor(route(Array(count).fill(0), [600]), platforms);
    assert.equal(elapsed.BYTES_PER_ELEMENT, count === 256 ? 1 : 2);
    assert.deepEqual([...elapsed], Array.from({ length: count }, (_, i) => i));
  }
});

test('prefix offsets include the last boarding across byte and word boundaries', () => {
  for (const count of [255, 256, 65535, 65536]) {
    // Repeated visits to the first platform fill the prefix. The last
    // platform with service has a single call, followed by empty bays.
    const loop = route([...Array(count - 1).fill(0), 1], [600], Array(count).fill(0));
    const feeder = route([3, 4], [615], [0, 4]);
    const planner = createPlanner({ stops, routes: [loop, feeder] });
    assert.deepEqual(planner.board(3, 610).map(row => [row.route, row.index, row.depart]), [[1, 0, 615]]);
    assert.deepEqual(planner.board(2, 610), []);
    assert.deepEqual(planner.board(5, 610), []);
    assert.equal(planner.plan(3, 4, 610, { maxTransfers: 0 }).arrive, 619);
  }
});
