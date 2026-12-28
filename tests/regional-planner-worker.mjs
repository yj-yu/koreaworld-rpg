// Run the actual browser worker module on an isolated Node thread.
import assert from 'node:assert/strict';
import { Worker as Thread } from 'node:worker_threads';
import { createPlanner } from '../public/app-ext/regional-transit/planner.js';
import { createSearch } from '../public/phone/transit/async-plan.js';

const original = globalThis.Worker;
const pack = {
  stops: [0, 1, 2, 3].map(i => ({ lat: 36, lon: 127 + [0, 0.02, 0.0201, 0.04][i], name: 'Platform ' + i })),
  routes: [
    { stops: [0, 1], offsets: [0, 6], departures: [400], departuresEstimated: true, name: 'A' },
    { stops: [2, 3], kind: 'rural', shape: [1, 2, 3] }
  ]
};
// A displaced bay shares no route geometry with the worker. Keep the
// original survey coordinates as well, for estimated bus segment times.
pack.stops[2].shelter = [(pack.stops[2].lon - 126.978) * 88237.38064104556 + 17,
  (37.5665 - pack.stops[2].lat) * 110950];
const local = createPlanner(pack);
const jobs = [[0, 3, 398], [0, 1, 400], [2, 3, 401], [3, 0, 380], [0, 1, 405]];
// The simulated ride left us at platform 1, which has no outbound bus.
// Only a confirmed transfer may walk to the boarding bay at platform 2.
jobs.push([1, 3, 406], [1, 3, 406, { transferArrival: 406 }]);
const reference = jobs.map(job => local.plan(...job));
assert.equal(reference.at(-2).status, 'unreachable');
assert.deepEqual(reference.at(-1).legs.map(l => l.type), ['walk', 'bus']);
assert.equal(reference.at(-1).legs[0].meters, 26);
let starts = 0, stops = 0, initializations = 0;

class BrowserWorker {
  constructor(url, options) {
    starts++;
    assert.equal(options.type, 'module');
    const entry = `
      import { parentPort } from 'node:worker_threads';
      globalThis.self = { postMessage: data => parentPort.postMessage(data) };
      await import(${JSON.stringify(url.href)});
      parentPort.on('message', data => self.onmessage({ data }));
    `;
    this.thread = new Thread(new URL('data:text/javascript,' + encodeURIComponent(entry)));
    this.thread.on('message', data => this.onmessage?.({ data }));
    this.thread.on('error', error => this.onerror?.(error));
  }
  postMessage(data, transfer) {
    if (data.positions) {
      initializations++;
      assert.equal(data.positions.length, 8);
      assert.ok(!data.stops && !data.routes[0].name && !data.routes[1].shape);
      assert.equal(transfer[0], data.positions.buffer);
      assert.deepEqual([...data.shifts], [2, ...pack.stops[2].shelter]);
      assert.equal(transfer[1], data.shifts.buffer);
    }
    this.thread.postMessage(data, transfer);
  }
  terminate() {
    stops++;
    this.thread.terminate();
  }
}

try {
  globalThis.Worker = BrowserWorker;
  const remote = createSearch(pack, { plan() { throw new Error('unexpected fallback'); } });
  try {
    assert.equal(starts, 0, 'reading a board never starts a worker');
    const results = await Promise.all(jobs.map(values => remote.plan(...values)));
    assert.deepEqual(results, reference);
    assert.equal(starts, 1);
    assert.equal(initializations, 1);
    assert.equal(pack.stops[0].name, 'Platform 0');
    assert.deepEqual(pack.routes[1].stops, [2, 3]);
    const stale = remote.plan(...jobs[0]);
    remote.dispose();
    assert.equal(await stale, null);
    assert.equal(await remote.plan(...jobs[1]), null);
  } finally {
    remote.dispose();
  }
  assert.equal(stops, 1);

  // Variants from two operators at a shared stop would look identical if
  // the worker lost their owner or the source of the stop order.
  const joined = {
    ...pack, id: 'town',
    routes: [
      { areaId: 'town', stops: [0, 1], offsets: [0, 6], departures: [400] },
      { areaId: 'town', stops: [0, 1], offsets: [0, 5], departures: [410] },
      { areaId: 'county', stops: [0, 1], offsets: [0, 4], departures: [418] },
      { areaId: 'town', stops: [0, 1], offsets: [0, 4], departures: [419], orderEstimated: true },
      { areaId: 'county', stops: [1, 3], offsets: [0, 9], departures: [425] }
    ]
  };
  const trip = createPlanner(joined).plan(0, 3, 398);
  assert.deepEqual(trip.legs.map(l => l.depart), [410, 425]);
  const transfer = createSearch(joined, { plan() { throw new Error('unexpected fallback'); } });
  try {
    assert.deepEqual(await transfer.plan(0, 3, 398), trip);
  } finally {
    transfer.dispose();
  }

  for (const unsupported of [
    undefined,
    class { constructor() { throw new Error('blocked'); } },
    class {
      postMessage(data) { if (data.positions) queueMicrotask(() => this.onerror?.()); }
      terminate() {}
    }
  ]) {
    globalThis.Worker = unsupported;
    const search = createSearch(pack, local);
    assert.deepEqual(await Promise.all(jobs.map(job => search.plan(...job))), reference);
    assert.deepEqual(await search.plan(...jobs[0]), reference[0]);
    search.dispose();
  }
} finally {
  if (original === undefined) delete globalThis.Worker;
  else globalThis.Worker = original;
}
console.log('[PASS] isolated regional planner worker, reuse, disposal and webview fallback');
