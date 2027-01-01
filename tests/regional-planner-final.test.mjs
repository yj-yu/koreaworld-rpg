import assert from 'node:assert/strict';
import test from 'node:test';
import { createPlanner } from '../public/app-ext/regional-transit/planner.js';

// The feeder improves exactly n platforms. A shared boarding bay serves
// hundreds of irrelevant lines, but only one valid last ride is required.
function hub(n, onward, { across = false, typed = false } = {}) {
  const stops = Array.from({ length: 64 }, (_, i) => ({ x: i * 500, z: 0 }));
  if (across) stops[40].x = stops[n].x + 65;
  function route(sequence, departure, offsets) {
    return { stops: typed ? Uint16Array.from(sequence) : sequence, departures: [departure], offsets };
  }
  const sequence = Array.from({ length: n + 1 }, (_, i) => i);
  const routes = [route(sequence, 600, sequence)];
  const bay = across ? 40 : n;
  for (let i = 1; i < 256; i++) routes.push(route([bay, 41], 645, [0, 1]));
  for (const [calls, time, offsets] of onward) {
    routes.push(route(calls.map(s => s === -1 ? bay : s), time, offsets));
  }
  return createPlanner({ stops, routes });
}

test('final transfer preserves first source route, repeated targets and terminal-only targets at the threshold', () => {
  for (const n of [31, 32, 33]) {
    for (const typed of [false, true]) {
      const planner = hub(n, [
        [[-1, 42], 645, [0, 5]],
        [[-1, 43, 42], 645, [0, 1, 5]],
        [[44, -1, 44, 44, 45], 640, [0, 5, 8, 10, 15]],
        [[46, -1, 47], 640, [0, 5, 10]],
      ], { typed });
      const one = { maxTransfers: 1 };
      const last = planner.plan(0, 42, 600, one);
      assert.equal(last.arrive, 650);
      assert.deepEqual(last.legs.map(l => l.route), [0, 256]);
      assert.equal(planner.plan(0, 44, 600, one).arrive, 648);
      assert.equal(planner.plan(0, 46, 600, one).status, 'unreachable');
      assert.equal(planner.plan(0, 47, 600, one).arrive, 650);
      assert.equal(planner.plan(0, 42, 601, one).status, 'ended');
      assert.equal(planner.plan(0, 42, 600, { maxTransfers: 0 }).status, 'unreachable');
      assert.equal(planner.plan(0, 42, 600, one).arrive, 650);
    }
  }
});

test('final transfer retains a walk from a feeder terminus and respects the minimum wait', () => {
  for (const n of [31, 32, 33]) {
    const planner = hub(n, [
      [[-1, 42], 602 + n, [0, 1]],
      [[-1, 42], 603 + n, [0, 3]],
    ], { across: true });
    const trip = planner.plan(0, 42, 600, { maxTransfers: 1 });
    assert.equal(trip.arrive, 606 + n);
    assert.deepEqual(trip.legs.map(l => l.type), ['bus', 'walk', 'bus']);
    assert.equal(trip.legs[2].route, 257);
    assert.equal(trip.legs[1].from, n);
    assert.equal(trip.legs[1].to, 40);
    const resumed = planner.plan(n, 42, 601 + n, { maxTransfers: 0, transferArrival: 600 + n });
    assert.equal(resumed.arrive, trip.arrive);
  }
});

test('a shared bay cannot move a transfer onto the excluded 24-hour boundary', () => {
  const stops = [0, 1500, 1540, 3000, 5000].map(x => ({ x, z: 0 }));
  const routes = [
    { stops: [0, 1, 3], departures: [1425], previousDepartures: [], offsets: [0, 10, 16] },
    { stops: [2, 3, 4], departures: [1439], previousDepartures: [], offsets: [0, 5, 10] }
  ];
  const planner = createPlanner({ stops, routes });
  const trip = minute => planner.plan(0, 4, minute, { maxTransfers: 1 });
  assert.equal(planner.board(3, 4)[0].ended, true);
  assert.deepEqual(trip(4).legs.map(l => [l.type, l.from, l.to]), [
    ['bus', 0, 1], ['walk', 1, 2], ['bus', 2, 4]
  ]);
  assert.equal(planner.board(3, 5)[0].depart, 1444);
  assert.deepEqual(trip(5).legs.map(l => [l.type, l.from, l.to]), [
    ['bus', 0, 3], ['bus', 3, 4]
  ]);
  assert.equal(trip(4).arrive, trip(5).arrive);
});
