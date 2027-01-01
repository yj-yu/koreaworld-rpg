import assert from 'node:assert/strict';
import test from 'node:test';
import { serviceFor } from '../public/app-ext/regional-transit/planner-time.js';
import { createPlanner } from '../public/app-ext/regional-transit/planner.js';

const stops = [0, 500, 500, 1000, 1500, 2000].map(x => ({ x, z: 0 }));
const route = (stops, departures, offsets) => ({ stops, departures, offsets });

test('boarding columns widen independently without losing repeated platform positions', () => {
  for (const position of [254, 255, 256, 65534, 65535, 65536]) {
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

test('short rural schedules retain minute limits and a private sorted schedule', () => {
  for (const [input, expected] of [
    [[0], [0]], [[2879], [2879]], [[0, 2879], [0, 2879]],
    [[1441, 1439], [1439, 1441]], [[540, 540], [540]],
    [[0, 1439, 2879], [0, 1439, 2879]], [[0, 1439, 1440, 2879], [0, 1439, 1440, 2879]],
    [[720, 540, 540, 600], [540, 600, 720]]
  ]) {
    const service = serviceFor(route([0, 1], input, [0, 5]), stops);
    input.fill(600);
    assert.deepEqual([...service.times], expected);
    assert.equal(service.previous, service.times);
  }
  for (const input of [[-1], [0, 2880], [1.5, 2], Array(1), [10, 0, 3000], [0, 600, 1440, 2880]]) {
    assert.throws(() => serviceFor(route([0, 1], input, [0, 5]), stops), RangeError);
  }
});

test('calendar departures are private while worker clocks keep their owned buffer', () => {
  const row = route([0, 1], [300, 480, 600, 900], [0, 5]);
  row.previousDepartures = [1439, 1440, 1500];
  row.nextDepartures = [0, 320, 400, 660];
  const service = serviceFor(row, stops);
  row.previousDepartures.fill(0);
  row.nextDepartures.fill(0);
  assert.deepEqual([...service.previous], [1439, 1440, 1500]);
  assert.deepEqual([...service.next], [0, 320, 400, 660]);
  const worker = Uint16Array.from(row.departures);
  const owned = route([0, 1], worker, [0, 5]);
  assert.equal(serviceFor(owned, { positions: true }).times, worker);
  assert.throws(() => serviceFor(owned, stops), RangeError);
});

test('busy platforms recalculate times, preserve loop positions and isolate returned rows', () => {
  const routes = Array.from({ length: 25 }, (_, i) => ({
    ...route([0, 1, 0, 2, 3], [480 + i, 1080 - i], [0, 3, 7, 9, 14]),
    departuresEstimated: i % 2 === 0, publishedOrigins: [480],
    previousDepartures: i % 3 ? [1441] : [1439], nextDepartures: [i]
  }));
  const planner = createPlanner({ stops, routes });
  for (const stop of [0, 1, 0, 2, 0]) {
    for (const time of [0, 479, 480, 480.1, 482, 482, 1060, 1259, 1260, 1439, 1440, 480]) {
      // The filtered path reads every call in the original route order.
      const expected = planner.board(stop, time, () => true);
      const rows = planner.board(stop, time);
      assert.deepEqual(rows, expected);
      rows.reverse();
      rows[0].depart = -1;
      rows.length = 1;
      assert.deepEqual(planner.board(stop, time), expected);
      const calls = [];
      const only = planner.board(stop, time, (r, i) => {
        calls.push([routes.indexOf(r), i]);
        return r === routes[3];
      });
      assert.deepEqual(only, expected.filter(row => row.route === 3));
      assert.deepEqual(calls, routes.flatMap((_, i) =>
        stop === 0 ? [[i, 0], [i, 2]] : [[i, stop === 1 ? 1 : 3]]));
    }
  }
});

test('the last call remains visible for ended, overnight and explicitly closed services', () => {
  const planner = createPlanner({ stops, routes: [
    route([0, 1], [0, 1439], [0, 1]),
    route([0, 1], [20], [0, 1]),
    route([0, 1], [], [0, 1]),
    route([0, 1], [1441], [0, 1])
  ] });
  const view = t => planner.board(0, t).map(r => [r.route, r.depart, r.last]);
  assert.deepEqual(view(0), [[0, 0, 1439], [3, 1, 1], [1, 20, 20], [2, null, null]]);
  assert.deepEqual(view(21), [[0, 1439, 1439], [3, 1441, 1441], [1, null, 20], [2, null, null]]);
  assert.deepEqual(view(1440), [[3, 1441, 1441], [0, null, 1439], [1, null, 20], [2, null, null]]);
});

test('transfers span adjacent platform words and the final partial word after midnight', () => {
  const platforms = Array.from({ length: 33 }, (_, i) => ({ x: i * 500, z: 0 }));
  const planner = createPlanner({ stops: platforms, routes: [
    route([0, 15, 16], [], [0, 3, 4]),
    route([0, 15, 16], [1439], [0, 3, 4]),
    route([15, 31], [1444], [0, 5]),
    route([16, 32], [1445], [0, 2]),
    route([31, 32, 1], [1448], [0, 1, 5])
  ] });
  const trip = planner.plan(0, 1, 1439);
  assert.equal(trip.arrive, 1453);
  assert.deepEqual(trip.legs.map(leg => leg.route), [1, 3, 4]);
  assert.equal(planner.plan(0, 1, 1440).status, 'ended');
  assert.equal(planner.plan(0, 1, 1439, { maxTransfers: 1 }).status, 'unreachable');
  assert.equal(planner.plan(0, 31, 1439).arrive, 1449);
  assert.deepEqual(planner.plan(0, 1, 1439), trip);
});

test('identical platform runs share estimates but retain independent timetables on phone and worker', () => {
  const points = [127, 127.08, 127.01, 127.03].map(lon => ({ lat: 36, lon }));
  const positions = Float64Array.from(points.flatMap(p => [p.lat, p.lon]));
  const routes = [
    route([0, 1, 3], [], undefined),
    route(Uint16Array.of(0, 1, 3), [560]),
    route([0, 1, 3], [720], [0, 2, 5]),
    route([0, 1, 3], [640]),
    route([0, 2, 3], [700]),
    { ...route([0, 2, 3], [710]), kind: 'rural' }
  ];
  for (const stops of [points, { length: points.length, positions }]) {
    const planner = createPlanner({ stops, routes });
    assert.equal(planner.offsets(0), planner.offsets(1));
    assert.equal(planner.offsets(1), planner.offsets(3));
    assert.deepEqual([...planner.offsets(2)], [0, 2, 5]);
    for (const i of [1, 4, 5]) {
      assert.deepEqual(planner.offsets(i), serviceFor(routes[i], stops).elapsed);
    }
    assert.deepEqual(planner.board(0, 550).map(row => row.depart), [560, 640, 700, 710, 720, null]);
    assert.equal(planner.plan(0, 3, 550, { maxTransfers: 0 }).legs[0].route, 1);
    const bad = route([0, 1, 3], [2880]);
    assert.throws(() => createPlanner({ stops, routes: [routes[0], bad] }), /departures/);
  }
});

test('invalid and excessively long segments cannot enter the estimated offset table', () => {
  for (const lon of [NaN, Infinity, 150]) {
    const stops = [{ lat: 36, lon: 127 }, { lat: 36, lon }];
    assert.throws(() => createPlanner({ stops, routes: [route([0, 1], [600])] }), /exceeds one day/);
  }
});
