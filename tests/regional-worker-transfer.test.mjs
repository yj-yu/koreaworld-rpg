import assert from 'node:assert/strict';
import test from 'node:test';
import { createPlanner } from '../public/app-ext/regional-transit/planner.js';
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
      if (!data.positions) return;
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
    shortTurns: [['c', 1, 1, 3, {}], ['d', 1, 0, 2, {}]]
  });
  const { routes: copy } = await capture({ stops, routes });
  assert.equal(copy[0].stops.buffer.byteLength, 12);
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
