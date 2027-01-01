import assert from 'node:assert/strict';
import test from 'node:test';
import { createPlanner } from '../public/app-ext/regional-transit/planner.js';
import { servicesFor } from '../public/app-ext/regional-transit/planner-time.js';
import { createSearch } from '../public/phone/transit/async-plan.js';

// Capture the structured clone, then fail the worker after ownership has
// changed. The fallback must still see the board's original route arrays.
async function capture(pack) {
  const original = globalThis.Worker;
  const planner = createPlanner(pack);
  const from = pack.stops.length - 1, to = 0;
  const expected = planner.plan(from, to, 360, { maxTransfers: 0 });
  assert.equal(expected.status, 'ok');
  let copy, sent, shutdown = 0;
  globalThis.Worker = class {
    postMessage(data, transfer) {
      if (!data.positions && !data.survey) return;
      sent = transfer;
      copy = structuredClone(data, { transfer });
      queueMicrotask(() => this.onerror?.());
    }
    terminate() { shutdown++; }
  };
  const search = createSearch(pack, planner);
  try {
    const result = await search.plan(from, to, 360, { maxTransfers: 0 });
    assert.deepEqual(result, expected);
    assert.ok(sent.every(buffer => buffer.byteLength === 0));
    assert.equal(shutdown, 1);
    assert.deepEqual(await search.plan(from, to, 360, { maxTransfers: 0 }), expected);
    return copy;
  } finally {
    search.dispose();
    if (original === undefined) delete globalThis.Worker;
    else globalThis.Worker = original;
  }
}

const point = { lat: 36, lon: 127 };
test('worker omits default bus fields without changing service days or travel estimates', async () => {
  const stops = [point, { lat: 36, lon: 127.01 }];
  const routes = [
    { stops: [1, 0], kind: 'bus', departures: [360], previousEstimated: false },
    { stops: [1, 0], kind: 'bus', departures: [410], departuresEstimated: true,
      previousDepartures: [1450], previousEstimated: true, nextDepartures: [10], nextEstimated: false },
    { stops: [1, 0], kind: 'bus', previousEstimated: false },
    { stops: [1, 0], kind: 'rural', previousEstimated: true },
    { stops: [1, 0], kind: 'branch' }
  ];
  const copy = await capture({ id: 'town', stops, routes });
  assert.deepEqual(Object.keys(copy.routes[0]).sort(), ['departures', 'stops']);
  assert.ok(!('previousEstimated' in copy.routes[1]));
  assert.equal(copy.routes[2].previousEstimated, false);
  assert.equal(copy.routes[3].kind, 'rural');
  assert.equal(copy.routes[4].kind, 'branch');
  assert.deepEqual(servicesFor(copy.routes, { length: 2, positions: copy.positions }),
    servicesFor(routes, stops));
});

test('worker keeps operator flags when the first line belongs to the neighbouring area', async () => {
  const routes = ['county', 'town', 'county'].map(areaId => ({ areaId, stops: [1, 0], departures: [360] }));
  const copy = await capture({ id: 'town', stops: [point, point], routes });
  assert.deepEqual(copy.routes.map(r => r.areaId), [true, false, true]);
});

test('one transferable buffer preserves call order, boundary indices and calendar flags', async () => {
  const departures = [360, 380];
  const routes = [
    { stops: [65535, 1, 65535, 0], departures, previousDepartures: departures,
      departuresEstimated: true, previousEstimated: false, offsets: [0, 1, 2, 4] },
    { stops: [0, 1], departures: [], previousDepartures: [1460], nextDepartures: [7],
      publishedOrigins: [20, 1447], nextEstimated: false, offsetsEstimated: true }
  ];
  const pack = { stops: Array(65536).fill(point), routes };
  const { routes: [a, b] } = await capture(pack);
  assert.ok(a.stops instanceof Uint16Array);
  assert.equal(a.stops.buffer, b.stops.buffer);
  assert.equal(a.stops.buffer.byteLength, 12);
  assert.deepEqual([...a.stops], routes[0].stops);
  assert.deepEqual([...b.stops], routes[1].stops);
  assert.equal(a.previousDepartures, undefined);
  assert.equal(a.previousEstimated, false);
  assert.deepEqual(b.departures, []);
  assert.deepEqual(b.previousDepartures, [1460]);
  assert.deepEqual(b.nextDepartures, [7]);
  assert.deepEqual(b.publishedOrigins, [20, 1447]);
  assert.equal(b.nextEstimated, false);
  assert.equal(b.offsetsEstimated, true);
});

test('a larger joined network keeps stop 65536 distinct from stop zero', async () => {
  const stops = Array(65537).fill(point);
  const routes = [{ stops: [65536, 0], departures: [360], offsets: [0, 10] }];
  const copy = await capture({ stops, routes });
  assert.deepEqual(copy.routes[0].stops, [65536, 0]);
});

test('boarding positions transfer as exact decimetres or keep the entire double column', async () => {
  const routes = [{ stops: [2, 0], departures: [360], offsets: [0, 10] }];
  const stops = [{ ...point, x: -12.3, z: 0 }, point, { ...point, x: 5.6, z: 214748364.7 }];
  const { shifts } = await capture({ stops, routes });
  assert.ok(shifts instanceof Int32Array);
  assert.deepEqual([...shifts], [0, -123, 0, 2, 56, 2147483647]);
  assert.equal(shifts.byteLength, 24);
  for (const z of [0.30000000000000004, 214748364.8, -214748364.9]) {
    const mixed = [stops[0], point, { ...stops[2], z }];
    const copy = await capture({ stops: mixed, routes });
    assert.ok(copy.shifts instanceof Float64Array);
    assert.deepEqual([...copy.shifts], [0, -12.3, 0, 2, 5.6, z]);
  }
});

test('worker recycles survey coordinates after estimating times and before walking', async () => {
  const original = globalThis.self;
  let journey;
  globalThis.self = { postMessage: message => { journey = message.journey; } };
  try {
    await import('../public/phone/transit/worker.js');
    const positions = Float64Array.of(36, 127, 36, 127.02, 36, 127.04, 36, 127.06);
    const shifts = Float64Array.of(1, -180, 0, 2, 0, 0);
    const stops = Array.from({ length: 4 }, (_, i) => ({
      lat: positions[2 * i], lon: positions[2 * i + 1]
    }));
    Object.assign(stops[1], { x: -180, z: 0 });
    Object.assign(stops[2], { x: 0, z: 0 });
    const routes = [
      { stops: [0, 1], departures: [360] },
      { stops: [2, 3], departures: [385] }
    ];
    const local = createPlanner({ stops, routes });
    self.onmessage({ data: { positions, shifts, routes } });
    assert.deepEqual([...positions.slice(2, 6)], [-180, 0, 0, 0]);
    self.onmessage({ data: { from: 0, to: 3, minute: 360 } });
    assert.deepEqual(journey, local.plan(0, 3, 360));
    assert.equal(journey.legs[1].meters, 180);

    // Fractional, negative positions exactly 180 m apart must still connect.
    const survey = Float64Array.of(36, 127, 36, 127.02, 36, 127.04, 36, 127.06);
    const compact = Int32Array.of(1, -1803, 21, 2, -3, 21);
    const fresh = [{ stops: [0, 1], departures: [360] }, { stops: [2, 3], departures: [385] }];
    self.onmessage({ data: { positions: survey, shifts: compact, routes: fresh } });
    assert.deepEqual([...survey.slice(2, 6)], [-180.3, 2.1, -0.3, 2.1]);
    self.onmessage({ data: { from: 0, to: 3, minute: 360 } });
    assert.deepEqual(journey, local.plan(0, 3, 360));
  } finally {
    if (original === undefined) delete globalThis.self;
    else globalThis.self = original;
  }
});

test('short turns retain shared stop ranges in the worker without detaching the board', async () => {
  const { expandShortTurns } = await import('../public/phone/transit/short-turns.js');
  const stops = Array(5).fill(point);
  const routes = expandShortTurns({
    stops,
    routes: [
      { id: 'a', stops: [1, 3], departures: [360] },
      { id: 'b', stops: [4, 3, 2, 0], departures: [360] }
    ],
    shortTurns: [['c', 1, 1, 3, {}], ['d', 1, 0, 2, {}]],
    extensions: [['e', 0, true, [0], { wd: ['07:20'] }], ['f', 1, false, [4], { wd: ['08:10'] }]]
  });
  const { routes: copy } = await capture({ stops, routes });
  assert.equal(copy[0].stops.buffer.byteLength, 12 + 6 + 10);
  assert.deepEqual([...copy[4].stops], [0, 1, 3]);
  assert.deepEqual([...copy[5].stops], [4, 3, 2, 0, 4]);
  for (let i = 0; i < routes.length; i++) {
    assert.deepEqual([...copy[i].stops], [...routes[i].stops]);
    assert.equal(copy[i].stops.buffer, copy[0].stops.buffer);
  }
  assert.equal(copy[2].stops.byteOffset, copy[1].stops.byteOffset + 2);
  assert.equal(copy[3].stops.byteOffset, copy[1].stops.byteOffset);
  assert.deepEqual([...routes[1].stops], [4, 3, 2, 0]);
});

test('unrelated gaps in a stop buffer do not cross into a worker', async () => {
  const shared = Uint16Array.of(3, 0, 65535, 1, 2);
  const routes = [
    { stops: shared.subarray(0, 2), departures: [360] },
    { stops: shared.subarray(3), departures: [420] }
  ];
  const copy = await capture({ stops: Array(4).fill(point), routes });
  assert.deepEqual([...new Uint16Array(copy.routes[0].stops.buffer)], [3, 0, 1, 2]);
  assert.deepEqual([...copy.routes[1].stops], [1, 2]);
});

test('invalid column widths are rejected before worker initialization', async () => {
  const stops = Array(5).fill(point);
  const routes = [{ stops: Uint32Array.of(2, 4, 0), departures: [360] }];
  await assert.rejects(capture({ stops, routes }), /Invalid regional route/);
});

test('busy service days transfer once, preserve provenance and leave fallback runs attached', async () => {
  const stops = [point, point];
  const departures = Array.from({ length: 80 }, (_, i) => 360 + i * 5);
  const yesterday = [360, 380, 380, 370, 400, 411, 420, 430, 440, 450, 460, 470, 480, 490, 500, 2879];
  const routes = [
    { stops: [1, 0], departures, previousDepartures: yesterday, previousEstimated: true, offsets: [0, 3] },
    { stops: [1, 0], departures: yesterday, previousDepartures: yesterday, offsets: [0, 4] }
  ];
  const { routes: [a, b] } = await capture({ stops, routes });
  assert.ok(a.departures instanceof Uint16Array);
  assert.equal(a.departures.buffer, a.previousDepartures.buffer);
  assert.equal(a.departures.buffer, b.departures.buffer);
  assert.equal(a.departures.buffer.byteLength, 2 * (80 + 16 + 16));
  assert.equal(b.previousDepartures, undefined);
  assert.deepEqual([...a.departures], departures);
  assert.deepEqual([...a.previousDepartures], yesterday);
  assert.equal(a.previousEstimated, true);
  const positions = Float64Array.of(36, 127, 36, 127);
  const remote = createPlanner({ stops: { length: 2, positions }, routes: [a, b] });
  const local = createPlanner({ stops, routes });
  for (const t of [0, 359, 360, 370, 755, 1400]) {
    assert.deepEqual(remote.board(1, t), local.board(1, t));
    assert.deepEqual(remote.plan(1, 0, t), local.plan(1, 0, t));
  }
  assert.throws(() => createPlanner({ stops, routes: [a] }), RangeError);
  a.departures[0] = 2880;
  assert.throws(() => createPlanner({ stops: { length: 2, positions }, routes: [a] }), RangeError);
  assert.equal(departures[0], 360);
});

test('repeated local runs transfer calls once without sharing departures or intersecting branches', async () => {
  const stops = Array(5).fill(point);
  const routes = [
    { stops: [4, 1, 2, 0], departures: [360], offsets: [0, 1, 2, 4] },
    { stops: [4, 1, 2, 0], departures: [400], offsets: [0, 2, 4, 6] },
    { stops: [4, 3, 2, 0], departures: [420], offsets: [0, 1, 3, 4] },
    { stops: [4, 3, 2, 0], departures: [440], offsets: [0, 4, 5, 6] }
  ];
  const copy = await capture({ stops, routes });
  const [a, b, c, d] = copy.routes;
  assert.equal(a.stops.buffer.byteLength, 16);
  assert.equal(a.stops, b.stops);
  assert.equal(c.stops, d.stops);
  assert.notEqual(a.stops.byteOffset, c.stops.byteOffset);
  for (const [i, line] of copy.routes.entries()) {
    assert.deepEqual([...line.stops], routes[i].stops);
    assert.deepEqual(line.departures, routes[i].departures);
    assert.deepEqual(line.offsets, routes[i].offsets);
  }
  const remote = createPlanner({ stops: { length: stops.length, positions: copy.positions }, routes: copy.routes });
  const local = createPlanner({ stops, routes });
  for (const time of [360, 361, 401, 421, 441]) {
    assert.deepEqual(remote.plan(4, 0, time), local.plan(4, 0, time));
  }
});

test('packed displacements preserve both signs, the last 14-bit index and fallback ownership', async () => {
  const origin = { lat: 37.5665, lon: 126.978 };
  const stops = Array(16384).fill(origin);
  stops[0] = { ...origin, x: -25.6, z: 25.5 };
  stops[16383] = { ...origin, x: 25.5, z: -25.6 };
  const routes = [{ stops: [16383, 0], departures: [360], offsets: [0, 1] }];
  const copy = await capture({ stops, routes });
  assert.equal(copy.positions, undefined);
  assert.ok(copy.shifts instanceof Uint32Array);
  assert.equal(copy.shifts.byteLength, 8);
  assert.equal(copy.shifts[1] >>> 18, 16383);
  assert.deepEqual([...copy.survey.slice(-2)], [origin.lat, origin.lon]);
  const original = globalThis.self;
  globalThis.self = {};
  try {
    await import('../public/phone/transit/worker.js?packed');
    self.onmessage({ data: copy });
    assert.deepEqual([...copy.survey.slice(0, 2)], [-25.6, 25.5]);
    assert.deepEqual([...copy.survey.slice(-2)], [25.5, -25.6]);
  } finally {
    if (original === undefined) delete globalThis.self;
    else globalThis.self = original;
  }
});

test('one oversized displacement or platform index keeps every original triple', async () => {
  const origin = { lat: 37.5665, lon: 126.978 };
  for (const [index, z] of [[1, -25.7], [1, 25.6], [16384, 0.1]]) {
    const stops = Array(index + 1).fill(origin);
    stops[0] = { ...origin, x: -1.2, z: 0 };
    stops[index] = { ...origin, x: 0, z };
    const routes = [{ stops: [index, 0], departures: [360], offsets: [0, 1] }];
    const copy = await capture({ stops, routes });
    assert.ok(copy.positions instanceof Float64Array);
    assert.ok(copy.shifts instanceof Int32Array);
    assert.deepEqual([...copy.shifts], [0, -12, 0, index, 0, Math.round(z * 10)]);
  }
});
