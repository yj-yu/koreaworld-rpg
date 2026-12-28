import assert from 'node:assert/strict';
import test from 'node:test';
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
