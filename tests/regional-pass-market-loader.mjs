import { setGameDay } from '../public/lib/game-day.js';
import { createPlanner } from '../public/journey/regional-pass/browse.js';
import { marketDate } from '../public/journey/regional-pass/delivery.js';
import { serviceDate } from '../public/journey/regional-pass/market-calendar.js';
import { planDeliveries } from '../public/journey/regional-pass/market-itinerary.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createMarketLoader } from '../public/journey/regional-pass/market-extra.js';
import { indexMarkets } from '../public/journey/regional-pass/market-records.js';
import { connect } from '../public/journey/regional-pass/index.js';

const path = new URL('../public/data/regional-pass/market-circuits.json', import.meta.url);
const fixture = JSON.parse(readFileSync(path));
const small = { ...fixture, routes: fixture.routes.slice(0, 2) };
const when = Date.UTC(2027, 1, 25);
const sample = 'cargo-extra-' + small.routes[0][0];
let reads = 0;
const load = createMarketLoader(async url => {
  assert.equal(url.href, path.href);
  reads++;
  return small;
});

const aborted = new AbortController();
aborted.abort();
for (const category of ['bus', 'tourism', 'unknown', null]) {
  assert.deepEqual(await load(category), []);
}
for (const options of [{ signal: aborted.signal }, { id: 'cargo-goesan' }, { limit: 0 }]) {
  assert.deepEqual(await load('delivery', options), []);
}
assert.equal(reads, 0);
const [a, b] = await Promise.all([
  load('delivery', { now: () => when }),
  load('delivery', { now: when }),
]);
assert.equal(reads, 1);
assert.deepEqual(a, b);
assert.notEqual(a[0].stops[0], b[0].stops[0]);
a[0].stops[0][0] = 'changed';
assert.notEqual(a[0].stops[0][0], b[0].stops[0][0]);
const saved = await load('delivery', { id: sample, now: () => assert.fail('resume consulted market calendar') });
assert.equal(saved[0].id, sample);
assert.equal(reads, 2, 'completed responses must not keep a discarded catalogue alive');

// A game restore has its own cancellation signal. Validate the whole pack
// but only expand the saved route, even for the final district in the file.
{
  const signal = new AbortController().signal;
  const read = createMarketLoader(async () => fixture);
  const all = await read('delivery', { now: when });
  for (const route of all) {
    const result = await read('delivery', { signal, id: route.id });
    assert.deepEqual(result, [route]);
    assert.notEqual(result[0].stops[0], route.stops[0]);
  }
  const last = 'cargo-extra-' + fixture.routes.at(-1)[0];
  const single = indexMarkets(fixture, last);
  assert.equal(single.rows.length, 1);
  assert.equal(single.rows[0].id, last);
  assert.equal(single.byId.size, fixture.routes.length);
  assert.equal(single.byRegion.size, 1);
  assert.deepEqual(await load('delivery', { signal, id: sample }), saved);
  // A cached pack from before the two new county starts cannot retire
  // a parcel picked up in the newer version.
  const previous = createMarketLoader(async () => ({ ...fixture, routes: fixture.routes.slice(0, 125) }));
  for (const id of ['cargo-extra-hoein', 'cargo-extra-majeon']) {
    await assert.rejects(previous('delivery', { signal, id }), /Incomplete market catalogue/);
  }
}

// A client can receive an old catalogue after picking up a new parcel.
// The old routes still resolve, but an unknown new stop must stay retryable.
{
  const old = { ...fixture, routes: fixture.routes.slice(0, 127) };
  const read = createMarketLoader(async () => old);
  for (const signal of [undefined, new AbortController().signal]) {
    const [route] = await read('delivery', { id: 'cargo-extra-majeon', signal });
    assert.equal(route.stops[1][0], '연무안심시장');
    for (const [slug] of fixture.routes.slice(127, 133)) {
      const id = 'cargo-extra-' + slug;
      await assert.rejects(read('delivery', { signal, id }), /Incomplete market catalogue/);
    }
  }
}

// Exercise the browser reader through boot restoration. Losing the second
// stop would discard a parcel the player has already picked up.
{
  const checkpoint = { category: 'delivery', id: sample, index: 1 };
  const state = { passTrip: checkpoint };
  const map = { dest: null };
  let writes = 0, requests = 0;
  const ctx = { saved: state, map: () => map, toXZ: (lat, lon) => [lon, lat],
    signal: new AbortController().signal,
    english: () => false, save: () => writes++ };
  const original = globalThis.fetch, builtin = process.getBuiltinModule;
  try {
    process.getBuiltinModule = undefined;
    for (const [status, data] of [
      [200, { ...fixture, routes: fixture.routes.slice(1) }],
      [206, fixture],
      [200, fixture],
    ]) {
      globalThis.fetch = async url => {
        requests++;
        assert.equal(url.href, path.href);
        return Response.json(data, { status });
      };
      const game = await connect(ctx);
      assert.equal(writes, 0, 'failed or successful restore must not erase progress');
      assert.deepEqual(state.passTrip, checkpoint);
      if (data !== fixture || status === 206) {
        assert.equal(game.active, null);
        assert.equal(map.dest, null);
      } else {
        assert.equal(game.active.route.id, sample);
        assert.equal(game.active.index, 1);
        assert.equal(map.dest.label, fixture.routes[0][6][0]);
        assert.equal(game.step(map.dest.x, map.dest.z), true);
        assert.deepEqual(state.passStamps, [sample]);
        assert.equal(writes, 1);
      }
      game.dispose();
    }
    assert.equal(requests, 3);

    // A removed ID in a complete catalogue still clears the stale save.
    state.passTrip = { ...checkpoint, id: 'cargo-extra-retired' };
    const game = await connect(ctx);
    assert.equal(game.active, null);
    assert.equal(state.passTrip, undefined);
    assert.equal(writes, 2);
    game.dispose();
  } finally {
    process.getBuiltinModule = builtin;
    globalThis.fetch = original;
  }
}

let attempts = 0;
const retry = createMarketLoader(async () => {
  attempts++;
  if (attempts === 1) throw Error('Temporary network error');
  if (attempts === 2) return { ...small, version: 2 };
  return small;
});
await assert.rejects(retry('delivery'), /network/);
await assert.rejects(retry('delivery'), /Unsupported/);
assert.equal((await retry('delivery')).length, 2);
assert.equal(attempts, 3);

const pending = [];
const deferred = createMarketLoader((url, signal) => new Promise((resolve, reject) => {
  pending.push({ resolve, reject, signal });
}));
const cancel = new AbortController();
const abandoned = deferred('delivery', { signal: cancel.signal });
const other = deferred('delivery', { id: sample });
await Promise.resolve();
assert.equal(pending.length, 2);
assert.equal(pending[0].signal, cancel.signal);
cancel.abort();
pending[0].resolve(small);
pending[1].resolve(small);
assert.deepEqual(await abandoned, []);
assert.equal((await other)[0].id, sample);

const closed = new AbortController();
const interrupted = deferred('delivery', { signal: closed.signal });
await Promise.resolve();
closed.abort();
pending[2].reject(new Error('Fetch interrupted'));
assert.deepEqual(await interrupted, []);

for (const mutate of [
  data => { data.dataset = 'unrelated'; },
  data => { data.routes = []; },
  data => { data.routes[1][0] = data.routes[0][0]; },
  data => { data.routes[0][0] = '../invalid'; },
  data => { data.routes[0][1] = 'unknown'; },
  data => { data.routes[0][3] = ''; },
  data => { data.routes[0][4] = 10; },
  data => { data.routes[0][5][4] = 0; },
  data => { data.routes[0][5][2] = '37.3'; },
  data => { data.routes[0][5][2] = NaN; },
  data => { data.routes[0][6][3] = 135; },
  data => { data.routes[0][6] = data.routes[0][5]; },
  data => { data.routes[0][6].pop(); },
  data => { data.routes[0].push('unknown'); },
]) {
  const data = structuredClone(small);
  mutate(data);
  assert.throws(() => indexMarkets(data), /Unsupported/);
  assert.throws(() => indexMarkets(data, 'cargo-extra-' + small.routes[1][0]), /Unsupported/);
}

// Keep a sheet open while the saved Korean day changes. The market stalls
// use the game clock too. Online play follows the real day instead.
{
  const clock = Date.now, previous = globalThis.__game;
  Date.now = () => Date.UTC(2028, 1, 27, 15); // 28 February in Korea
  globalThis.__game = {};
  const all = createMarketLoader(async () => fixture);
  const jobs = await all('delivery');
  const planner = createPlanner(jobs, { position: null, favorites: new Set(), done: new Set() });
  try {
    for (const [date, online] of [['2028-02-29', false], ['2028-03-01', false],
      ['2028-02-28', true], ['2028-03-01', false]]) {
      if (!online) setGameDay(date, true);
      globalThis.__game.online = online ? { hour: 0 } : null;
      const instant = Date.parse(date);
      const expected = await all('delivery', { todayOnly: true, now: instant });
      const actual = await all('delivery', { todayOnly: true });
      assert(expected.length > 0);
      assert.deepEqual(actual, expected);
      const page = planner.select({ filter: 'today' });
      assert(page.items.length);
      const ids = new Set(expected.map(j => j.id));
      for (const { route } of page.items) assert(ids.has(route.id));
      for (const job of jobs) {
        const digit = job.stops[0][4];
        assert.equal(marketDate(digit), serviceDate(digit, instant));
        assert.equal(marketDate(digit) === date, ids.has(job.id));
      }
      const route = actual[0];
      const plan = planDeliveries([route], { trips: 1 });
      assert.equal(plan.legs[0].pickupDate, date);
      assert.equal(plan.legs[0].deliveryDate, marketDate(route.stops[1][4]));
    }
  } finally {
    setGameDay(null, true);
    Date.now = clock;
    if (previous === undefined) delete globalThis.__game;
    else globalThis.__game = previous;
  }
}

console.log('Market pack validation, deduplication, cancellation and retries passed');
