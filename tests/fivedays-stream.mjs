import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import * as theme from '../public/fivedays/theme.js';
import { createMarkets, WIDE } from '../public/fivedays/markets.js';

// Travel between two distant towns while the national pitch file is still in flight.
const index = { markets: [
  ['단양장', '충북|단양군|단양읍', [1, 6], 122688, 64865, 6, 1, []],
  ['구례 오일장', '전남|구례군|구례읍', [3, 8], 43010, 261539, 6, 1, []],
] };
const rows = { pitches: [
  [[10, 20, 0], []],
  [[30, 40, 0], [50, 60, 0]],
] };
let loads = 0;
let resolve;
const markets = createMarkets(index, () => {
  loads++;
  return new Promise(r => { resolve = r; });
});
const [north, south] = markets.list;
const enter = m => markets.near(m.x, m.z, 120);
assert.deepEqual(markets.near(0, 0, 120), []);
assert.equal(markets.onDate(north.x, north.z, 1, 100), north);
assert.equal(markets.onDate(north.x, north.z, 2, 100), null);
assert.equal(loads, 0, 'the travel list uses the index alone');
enter(north);
enter(south);
resolve(rows);
await Promise.resolve();
assert.equal(north.pitches, null);
assert.equal(south.pitches[0].x, south.x + 3);
assert.equal(south.lorries[0].z, south.z + 6);
const seen = south.pitches;
enter(south);
assert.equal(south.pitches, seen, 'no repeat decode inside a town');
south.sites = [{ market: south }];
south.traders.push({ no: 0 });
south.stamp = 'previous quarter';
for (let i = 0; i < 10; i++) {
  enter(north);
  assert.equal(south.pitches, null);
  assert.equal(south.lorries, null);
  assert.equal(south.sites, null);
  assert.equal(south.traders.length, 0);
  assert.equal(south.stamp, '');
  assert.equal(north.pitches[0].x, north.x + 1);
  enter(south);
  assert.equal(north.pitches, null);
}
markets.away();
assert.equal(south.pitches, null);
assert.equal(loads, 1);
const late = createMarkets(index, async () => rows);
late.near(north.x, north.z, 100);
late.away();
await Promise.resolve();
assert(late.list.every(m => !m.pitches));
let attempts = 0;
const retry = createMarkets(index, async () => {
  attempts++;
  if (attempts === 1) throw new Error('offline');
  return attempts === 2 ? { pitches: [] } : rows;
});
for (let i = 1; i <= 3; i++) {
  retry.near(south.x, south.z, 100);
  await Promise.resolve();
  assert.equal(attempts, i);
  assert.equal(Boolean(retry.list[1].pitches), i === 3);
}

// An older game can finish unloading after its replacement has loaded.
const visit = new AbortController();
const env = { signal: visit.signal, json: async f => f.endsWith('-pitches.json') ? rows : index };
const first = await theme.load(env);
const next = await theme.load(env);
for (const owner of [first, next]) owner.markets.near(north.x, north.z, 120);
await Promise.resolve();
let closed = 0;
first.live = { dispose() { closed++; } };
theme.away(first);
theme.away(first);
assert.equal(closed, 1);
assert.equal(first.markets.list[0].pitches, null);
assert(next.markets.list[0].pitches);

const scene = { userData: {} };
globalThis.__game = { scene, hour: 10 };
// No pitch download on an off day, after packing or during a storm.
let files = 0;
const timed = await theme.load({ json: async f => {
  if (!f.endsWith('-pitches.json')) return index;
  files++;
  return rows;
} });
const visitNorth = () => theme.sites(timed, north.x, north.z, 190, {});
const realNow = Date.now;
delete globalThis.__game.scene;
Date.now = () => Date.UTC(2026, 9, 22, 1);
visitNorth();
Date.now = () => Date.UTC(2026, 9, 21, 1);
globalThis.__game.hour = 18;
visitNorth();
globalThis.__game.hour = 10;
globalThis.__game.weather = { mode: 'storm' };
visitNorth();
assert.equal(files, 0);
delete globalThis.__game.weather;
visitNorth();
await Promise.resolve();
assert(visitNorth().length > 0);
globalThis.__game.hour = 18;
assert.equal(visitNorth().length, 0);
assert.equal(timed.markets.list[0].pitches, null);
globalThis.__game.hour = 10;
assert(visitNorth().length > 0);
assert.equal(files, 1);
globalThis.__game.scene = scene;
Date.now = () => Date.UTC(2026, 9, 21, 1);
theme.sites(next, north.x, north.z, 190, env);
assert(next.markets.list[0].traders.length, 'market open');
theme.sites(next, south.x, south.z, 190, env);
await import('../public/fivedays/live.js');
await new Promise(resolve => setImmediate(resolve));
assert.equal(next.live, null, 'a late import cannot attach to the town left behind');
theme.away(next);
assert.equal(scene.userData.fiveDays.today(north.x, north.z, 1, 100), next.markets.list[0]);
visit.abort();
assert.equal(scene.userData.fiveDays, undefined, 'a retired layer releases its journey hooks');
Date.now = realNow;
delete globalThis.__game;
console.log('Five-day markets release idle stalls and ignore late visits');

// A long outage used to disable every town until a reload. The second
// town can still open if only the first town's pitch triples are damaged.
let time = 0, tries = 0;
const recovering = createMarkets(index, async () => {
  if (++tries <= 3) throw new Error('offline');
  return tries === 4 ? { pitches: [[[10, 20], []], rows.pitches[1]] } : rows;
}, () => time);
const both = () => recovering.near(0, 0, 400000);
for (let i = 0; i < 3; i++) { both(); await Promise.resolve(); }
time = 4999;
both();
assert.equal(tries, 3);
time++;
both();
await Promise.resolve();
const [broken, good] = both();
assert.equal(broken.pitches, null);
const pitches = good.pitches;
assert.equal(pitches[0].x, south.x + 3);
time += 10000;
both();
await Promise.resolve();
assert.equal(broken.pitches[0].x, north.x + 1);
assert.equal(good.pitches, pitches);

const requests = [];
const stalled = createMarkets(index, signal => new Promise(done => requests.push({ signal, done })), () => time);
const arrive = () => stalled.near(north.x, north.z, 120)[0];
arrive();
time += 30000;
arrive();
assert(requests[0].signal.aborted);
stalled.away();
assert(requests[1].signal.aborted);
const town = arrive();
for (const old of requests.slice(0, 2)) old.done(rows);
await Promise.resolve();
assert.equal(town.pitches, null);
requests[2].done(rows);
await Promise.resolve();
assert.equal(town.pitches[0].x, north.x + 1);
console.log('Five-day markets recover after outages, bad rows and stalled requests');

// A player can leave the market radius without retiring the countryside layer.
const visits = [];
const route = createMarkets(index, signal => new Promise(done => visits.push({ signal, done })));
route.near(north.x, north.z, 120, 1);
route.near(north.x, north.z, 120, 2);
assert(visits[0].signal.aborted);
route.near(south.x, south.z, 120, 3);
visits[0].done(rows);
await Promise.resolve();
assert.equal(route.list[1].pitches, null);
route.near(0, 0, 120);
assert(visits[1].signal.aborted);
route.near(north.x, north.z, 120, 6);
visits[2].done(rows);
await Promise.resolve();
assert.equal(route.list[0].pitches[0].x, north.x + 1);
route.away();

// The eastern market is listed first. Preserve that order for ties.
const pair = createMarkets(index, async () => rows);
const midX = (north.x + south.x) / 2, midZ = (north.z + south.z) / 2;
const half = Math.hypot(north.x - midX, north.z - midZ);
pair.list[1].days = [1, 6];
assert.equal(pair.onDate(midX, midZ, 1, half), null);
assert.equal(pair.onDate(midX, midZ, 1, half + 1), pair.list[0]);
assert.deepEqual(pair.near(midX, midZ, half, 1), pair.list);
pair.away();

// Compare both queries with a full scan across actual market locations.
const country = JSON.parse(readFileSync(new URL('../public/data/country/fivedays.json', import.meta.url)));
const all = createMarkets(country, () => new Promise(() => {}));
for (const town of all.list) {
  const x = town.x - 30, z = town.z + 40;
  for (const date of [town.days[0] || 10, 31]) {
    const radius = 12000;
    const distance = m => Math.hypot(m.x - x, m.z - z);
    const today = all.list.filter(m => m.days.includes(date % 10));
    const local = today.filter(m => distance(m) < radius + WIDE);
    assert.deepEqual(all.near(x, z, radius, date), local);
    const closest = today.filter(m => distance(m) < radius).sort((a, b) => distance(a) - distance(b))[0];
    assert.equal(all.onDate(x, z, date, radius), closest ?? null);
  }
}
all.away();
