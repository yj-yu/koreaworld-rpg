// A city tour, a regional circuit and its bonus walk can share the same
// market or landmark. Save keys and rewards must still belong to one route.
import assert from 'node:assert/strict';
import { CITY_DATA } from '../public/journey/city-data.js';
import { PHOTO_DATA } from '../public/journey/photo-data.js';
import { FOOD_DATA } from '../public/journey/food-data.js';
import { VIEW_DATA } from '../public/journey/view-data.js';
import { VIEW_TOP } from '../public/journey/view-top.js';
import { buildTours, createTourCore } from '../public/journey/tour-core.js';
import { tourCatalog } from '../public/journey/tour-catalog.js';
import { resolveDistrict } from '../public/journey/district-tour-core.js';
import { districtRows } from '../public/journey/district-tour-data.js';
import { walkState } from '../public/journey/district-walk-core.js';
import { applyInPlace, decode, encode, merge } from '../public/journey/save-code.js';

const cities = CITY_DATA.cities;
const project = (lat, lon) => [(lon - 126.978) * 88237.38, (37.5665 - lat) * 110950];
const legacy = buildTours({
  cities, photo: PHOTO_DATA.cities, food: FOOD_DATA.cities, views: VIEW_DATA.views, tops: VIEW_TOP,
}, project);
const catalog = tourCatalog(cities, project);
const resolve = async id => resolveDistrict(id, cities, project);
const visit = (game, stop, time = 123) => game.step(stop.x, stop.z, time);
const copy = async (state, compress) => (await decode(await encode(state, { compress }))).data;
const city = '강원 고성군';
const district = await resolve('district:' + city);
const local = catalog.find(t => t.id === city);
const original = legacy.find(t => t.id === '부산');
assert.ok(!legacy.some(t => t.id === city));
assert.equal(local.stops[0].name, district.stops[0].name);
assert.notEqual(local.stops[1].name, district.stops[1].name);

for (const compress of [false, true]) {
  const old = {};
  const prior = createTourCore(legacy, old);
  prior.start(original.id);
  visit(prior, original.stops[0]);
  const saved = await copy(old, compress);
  const game = createTourCore(catalog, saved, resolve);
  assert.equal(game.active.id, original.id);
  assert.equal(game.next().stop.name, original.stops[1].name);
  assert.equal(game.startIfIdle(city), null);
  assert.equal(game.startIfIdle(district.id, district), null);
  game.start(city);
  visit(game, local.stops[0]);
  assert.equal(game.startIfIdle(district.id, district), null);
  game.start(district.id, district);
  assert.deepEqual(game.got, []);
  assert.equal(visit(game, local.stops[0]).tour, district);
  assert.equal(visit(game, local.stops[1]), null);
  assert.deepEqual(game.progress(city), [local.stops[0].name]);

  const loaded = await copy(saved, compress);
  const resumed = createTourCore(catalog, loaded, resolve);
  assert.equal(resumed.pending.id, district.id);
  assert.equal(resumed.startIfIdle(original.id), null);
  assert.equal(resumed.startIfIdle(city), null);
  await resumed.restore();
  assert.equal(resumed.active.id, district.id);
  assert.equal(resumed.next().stop.name, district.stops[1].name);
  assert.equal(visit(resumed, district.stops[0]), null);
  assert.equal(walkState(city, resumed.saved), 'locked');
  for (const stop of district.stops.slice(1)) visit(resumed, stop, 200);
  assert.deepEqual(resumed.saved.done, { [district.id]: 200 });
  assert.equal(walkState(city, resumed.saved), 'ready');
  assert.equal(resumed.startIfIdle(city), local);
  assert.deepEqual(resumed.got, [0]);
  for (const stop of local.stops.slice(1)) visit(resumed, stop, 300);
  assert.deepEqual(resumed.saved.done, { [district.id]: 200, [city]: 300 });
  assert.ok(resumed.startIfIdle(original.id));
  assert.deepEqual(resumed.got, [0]);
  assert.equal(resumed.saved.paused, undefined);
}

// An import from another device with a pending district route must not
// overwrite the live city trip. Switching before its load completes should
// leave the imported progress available by name after another round trip.
const incoming = {}, current = {};
const other = createTourCore(catalog, incoming, resolve);
other.start(district.id, district);
visit(other, district.stops[1]);
const live = createTourCore(catalog, current, resolve);
live.start(city);
visit(live, local.stops[0]);
applyInPlace(current, merge(current, incoming, catalog));
assert.equal(live.active, local);
assert.deepEqual(live.progress(district.id), [district.stops[1].name]);
applyInPlace(current, await copy(incoming, true));
assert.equal(live.pending.id, district.id);
live.start(original.id);
await Promise.resolve();
assert.equal(live.active.id, original.id);
const restored = createTourCore(catalog, await copy(current, false), resolve);
restored.start(district.id, district);
assert.deepEqual(restored.got, [1]);

// Check all simultaneous city/district pairs in one real save. Only the
// active district may trigger a resolver; paused entries stay compact.
const all = {};
const trip = createTourCore(catalog, all);
for (const [id] of districtRows()) {
  const d = await resolve('district:' + id);
  visit(trip, trip.start(id).stops[0]);
  visit(trip, trip.start(d.id, d).stops[0]);
}
trip.stop();
let loads = 0;
const allRestored = createTourCore(catalog, await copy(all, true), async id => {
  loads++;
  return resolve(id);
});
assert.equal(loads, 0);
assert.equal(Object.keys(allRestored.saved.paused).length, districtRows().length * 2);
for (const [id] of districtRows()) {
  const d = await resolve('district:' + id);
  allRestored.start(id);
  assert.deepEqual(allRestored.got, [0], id);
  allRestored.start(d.id, d);
  assert.deepEqual(allRestored.got, [0], d.id);
}
assert.equal(loads, 0);
console.log('[PASS] saved and resumed city/district pairs', districtRows().length);
