import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { toWorld } from '../scripts/heritage-kr/ground.mjs';
import { CITY_DATA } from '../public/journey/city-data.js';
import { createTourCore } from '../public/journey/tour-core.js';
import { tourCatalog } from '../public/journey/tour-catalog.js';
import { provinces } from '../public/journey/heritage-directory-core.js';
import { resolveDistrict } from '../public/journey/district-tour-core.js';
import { districtRows } from '../public/journey/district-tour-data.js';
import { walkRows } from '../public/journey/district-walk-data.js';
import { loadWalks, resolveWalk, walkLoader, walkState, nextWalkStop } from '../public/journey/district-walk-core.js';
import { walkId } from '../public/journey/district-walk-sites.js';
import { encode, decode, merge, applyInPlace } from '../public/journey/save-code.js';

const rows = walkRows(), cities = CITY_DATA.cities;
const district = new Set(districtRows().map(r => r[0]));
let requests = 0;
globalThis.fetch = async url => {
  requests++;
  return { ok: true, json: async () => JSON.parse(readFileSync(url)) };
};
const resolve = id => resolveDistrict(id, cities, toWorld);
assert.ok(resolve('district:' + [...district][0]));
assert.equal(await resolve('district:walk:missing'), null);
assert.equal(requests, 0, 'ordinary circuits never fetch walk packs');
const visit = (tour, p) => tour.step(p.x, p.z, 999);
const cases = [
  rows.find(([id]) => !district.has(id)),
  rows.find(([id]) => district.has(id)),
  rows.find(r => r.length === 4),
  rows.find(r => r.length === 5),
];
for (const row of cases) {
  const city = row[0], id = walkId(city), parent = district.has(city) ? 'district:' + city : city;
  const before = requests, route = await resolve(id);
  assert.equal(requests - before, Number(row.slice(2).some(n => n % 3 !== 2)));
  assert.equal(route.id, id);
  const save = {};
  const game = createTourCore([], save, resolve);
  assert.equal(walkState(city, game.saved), 'locked');
  assert.equal(game.startIfIdle(id, route), null);
  assert.equal(game.active, null);
  game.saved.done[parent] = 123;
  assert.equal(walkState(city, game.saved), 'ready');
  assert.equal(game.startIfIdle(id, route), route);
  assert.equal(walkState(city, game.saved), 'active');
  const first = route.stops[0];
  assert.equal(visit(game, first).n, 1);
  assert.equal(visit(game, first), null);
  assert.equal(nextWalkStop(route, game.progress(id)), route.stops[1]);
  game.stop();
  assert.equal(walkState(city, game.saved), 'paused');
  const copy = (await decode(await encode(save))).data;
  const pausedRequests = requests;
  const restored = createTourCore([], copy, resolve);
  assert.deepEqual(restored.progress(id), [first.name]);
  assert.equal(requests, pausedRequests);
  restored.startIfIdle(id, route);
  assert.equal(visit(restored, first), null);
  const activeCopy = structuredClone(copy);
  const pending = createTourCore([], activeCopy, resolve);
  assert.equal(pending.active, null);
  assert.ok(pending.pending);
  assert.equal(pending.startIfIdle(id, route), null);
  await pending.restore();
  assert.equal(pending.next().stop.name, route.stops[1].name);
  assert.equal(visit(pending, first), null);
  for (const site of route.stops.slice(1)) assert.ok(visit(pending, site));
  assert.equal(pending.saved.done[id], 999);
  assert.equal(pending.saved.done[parent], 123);
  assert.equal(walkState(city, pending.saved), 'done');
  assert.equal(pending.startIfIdle(id, route), null);
  assert.deepEqual(pending.progress(id), []);
  // Merge a device that was mid-walk with another that already completed it.
  const combined = merge(copy, activeCopy, []);
  applyInPlace(copy, combined);
  await restored.restore();
  assert.equal(restored.active, null);
  assert.equal(restored.pending, null);
  assert.equal(visit(restored, route.stops.at(-1)), null);
  assert.equal(restored.start(id, route), null);
  assert.equal(restored.saved.done[id], 999);
}

// One device is still on a walk that the other finished before starting
// another tour. The finished walk must not displace that new destination.
const catalog = tourCatalog(cities, toWorld);
let checked = 0;
for (const [province] of provinces) {
  const area = rows.filter(([city]) => city.startsWith(province + ' '));
  for (const walk of await loadWalks(area, cities, toWorld)) {
    const city = walk.district;
    const current = { tour: { done: { [city]: 123 } } };
    const live = createTourCore(catalog, current);
    live.start(walk.id, walk);
    visit(live, walk.stops[0]);
    const remote = structuredClone(current);
    const other = createTourCore(catalog, remote);
    other.start(walk.id, walk);
    for (const site of walk.stops.slice(1)) visit(other, site);
    assert.equal(other.saved.done[walk.id], 999);
    // Ordinary tours remain replayable even with a previous completion.
    const replay = other.start(city);
    const before = requests;
    for (const n of [0, 1]) {
      if (n) visit(other, replay.stops[0]);
      for (const pair of [[current, remote], [remote, current]]) {
        const combined = merge(...pair, catalog);
        assert.equal(combined.tour.active?.id, city, walk.id);
        assert.equal(combined.tour.paused, undefined);
        const restored = createTourCore(catalog, combined, resolve);
        assert.equal(restored.next().stop.name, replay.stops[n].name);
        assert.equal(restored.start(walk.id, walk), null);
      }
    }
    assert.equal(requests, before, 'a completed walk needs no pack on merge');
    checked++;
  }
}
assert.equal(checked, rows.length);

// Publishing is never allowed after a region switch or close, even when the
// network ignores cancellation. Stale row numbers must not navigate elsewhere.
const parent = new AbortController(), outstanding = [], displayed = [];
const load = walkLoader(parent.signal, (rows, cities, project, { signal }) =>
  new Promise(resolve => outstanding.push({ resolve, signal })));
const change = () => load([], [], toWorld, value => displayed.push(value), assert.fail);
const one = change(), two = change();
assert.ok(outstanding[0].signal.aborted);
outstanding[1].resolve('new');
outstanding[0].resolve('old');
await Promise.all([one, two]);
const third = change();
parent.abort();
assert.ok(outstanding[2].signal.aborted);
outstanding[2].resolve('closed');
await third;
assert.deepEqual(displayed, ['new']);
const damaged = rows[0].slice();
damaged[1]++;
await assert.rejects(loadWalks([damaged], cities, toWorld), /catalogue/);
const badFetch = async () => ({ ok: false, status: 503 });
const withPack = rows.find(r => r.slice(2).some(n => n % 3 !== 2));
await assert.rejects(resolveWalk(walkId(withPack[0]), cities, toWorld, { fetchData: badFetch }), /503/);

// A late response may outlive a tab switch even if fetch ignores abort.
// Do not decode obsolete province data or raise a version warning for it.
{
  const region = rows.filter(([id]) => id.split(' ')[0] === withPack[0].split(' ')[0]);
  const obsolete = new AbortController();
  let fetched = 0, decoded = 0;
  const fetchData = async () => {
    fetched++;
    return { ok: true, json() { decoded++; return null; } };
  };
  const options = { signal: obsolete.signal, fetchData };
  const late = loadWalks(region, cities, toWorld, options);
  obsolete.abort();
  assert.deepEqual(await late, []);
  assert.ok(fetched > 0);
  assert.equal(decoded, 0);
  const before = fetched;
  assert.deepEqual(await loadWalks(region, cities, toWorld, options), []);
  assert.equal(fetched, before);

  const parsing = new AbortController();
  const cancelDuringDecode = async () => ({
    ok: true,
    async json() { parsing.abort(); return null; },
  });
  assert.deepEqual(await loadWalks(region, cities, toWorld, {
    signal: parsing.signal, fetchData: cancelDuringDecode,
  }), []);
}

// A province request can hang before headers or while reading the body.
// Use a virtual clock and a transport that ignores abort, then let its
// malformed response arrive after a successful retry.
{
  const { mock } = await import('node:test');
  mock.timers.enable({ apis: ['setTimeout'] });
  try {
    const city = withPack[0], id = walkId(city);
    const original = await resolveWalk(id, cities, toWorld);
    const controller = new AbortController();
    const events = [];
    let release, signal;
    const stalled = (rows, cities, project, options) => {
      signal = options.signal;
      const fetchData = () => new Promise(resolve => { release = resolve; });
      return loadWalks(rows, cities, project, { ...options, fetchData });
    };
    let offline = true;
    const load = walkLoader(controller.signal, (...args) =>
      (offline ? stalled : loadWalks)(...args));
    const open = () => load([withPack], cities, toWorld,
      ([walk]) => events.push(walk.id), error => events.push(error.message));
    const pending = open();
    mock.timers.tick(14999);
    assert.equal(signal.aborted, false);
    mock.timers.tick(1);
    assert.ok(signal.aborted);
    await pending;
    assert.deepEqual(events, ['Walk data timeout']);
    offline = false;
    await open();
    let decoded = false;
    release({ ok: true, json() { decoded = true; return null; } });
    await Promise.resolve();
    assert.equal(decoded, false);
    assert.deepEqual(events, ['Walk data timeout', id]);

    // Closing a stalled view releases the waiter without displaying an error.
    offline = true;
    const closed = open();
    controller.abort();
    await closed;
    assert.ok(signal.aborted);
    mock.timers.tick(20000);
    assert.deepEqual(events, ['Walk data timeout', id]);

    const save = { tour: { done: { [city]: 123 } } };
    const game = createTourCore([], save);
    game.start(id, original);
    visit(game, original.stops[0]);
    const entry = structuredClone(save.tour.active);
    let body, bodySignal;
    const fetchData = async (url, options) => {
      bodySignal = options.signal;
      return { ok: true, json: () => new Promise(resolve => { body = resolve; }) };
    };
    const restored = createTourCore([], save, key =>
      resolveWalk(key, cities, toWorld, offline ? { fetchData } : {}));
    await Promise.resolve();
    assert.equal(typeof body, 'function');
    mock.timers.tick(15000);
    assert.ok(bodySignal.aborted);
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(save.tour.active, entry);
    assert.ok(restored.pending);
    offline = false;
    await restored.restore();
    body(null);
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(restored.next().stop.name, original.stops[1].name);
    assert.deepEqual(restored.progress(id), [original.stops[0].name]);
  } finally {
    mock.timers.reset();
  }
}
console.log('[PASS] hidden walk unlock, pause, import, single completion and cancellation');
