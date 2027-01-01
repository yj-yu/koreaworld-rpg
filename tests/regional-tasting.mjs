import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { meals, bakeMeals } from '../scripts/journey/regional-meals.mjs';
import { FOOD_DATA, regionalMeals } from '../public/journey/food-data.js';
import { CITY_DATA } from '../public/journey/city-data.js';
import { MARKET_DATA } from '../public/journey/market-data.js';
import { createMarketCore } from '../public/journey/market-core.js';
import { createTasting, TASTE_R } from '../public/journey/taste-core.js';
import { nearbyStops, MARKET, TASTING } from '../public/journey/itinerary-stops.js';

const read = path => JSON.parse(readFileSync(new URL('../public/' + path, import.meta.url)));
const o = read('chunks/manifest.json').origin;
const toXZ = (lat, lon) => [(lon - o.lon) * o.kx, (o.lat - lat) * o.kz];
const en = read('i18n/en.json');
const anchors = read('data/market-directory.json').rows;
const source = bakeMeals(anchors, CITY_DATA.cities);
assert.ok(gzipSync(source).length < 4096);
assert.throws(() => bakeMeals([], CITY_DATA.cities));
assert.throws(() => bakeMeals(anchors.concat(anchors), CITY_DATA.cities));
const legacy = createTasting({}, FOOD_DATA, toXZ);
const original = legacy.spots[0];
const saved = { taste: { [original.id]: 123 } };
const tasting = createTasting(saved, FOOD_DATA, toXZ, regionalMeals());
const market = createMarketCore(MARKET_DATA, toXZ);
const newSpots = tasting.spots.filter(s => s.regional);
assert.equal(newSpots.length, meals.length);
assert.ok(newSpots.length >= 117);
assert.equal(new Set(newSpots.map(s => s.city.split(' ')[0])).size, 9);
assert.equal(new Set(tasting.spots.map(s => s.id)).size, tasting.spots.length);
assert.deepEqual(tasting.log(), [original]);
assert.deepEqual(tasting.spots.slice(0, legacy.spots.length), legacy.spots);
const seen = new Set();
const date = Date.parse('2026-12-12T12:00:00+09:00');
for (const [i, spot] of newSpots.entries()) {
  const [city, name, , dish] = meals[i];
  const anchor = anchors.find(r => r[0] === name && r[1] === city);
  assert.deepEqual([spot.city, spot.name, spot.dish], [city, name, dish]);
  assert.deepEqual([spot.x, spot.z], toXZ(anchor[3], anchor[4]));
  for (const key of [name, dish]) assert.ok(en[key] && !/[가-힣]/.test(en[key]), key);
  assert.equal(tasting.near(spot.x, spot.z), spot);
  assert.equal(tasting.next(spot.x, spot.z), spot);
  assert.notEqual(tasting.near(spot.x + TASTE_R, spot.z), spot);
  assert.equal(tasting.local(city, spot.x, spot.z).here, spot);
  const route = mask => nearbyStops({ tasting, market }, { mask, origin: spot, radius: 1, date });
  const stops = route(TASTING);
  assert.equal(stops.length, 1);
  assert.equal(stops[0].dish, spot.dish);
  assert.equal(stops[0].mask, TASTING);
  const combined = route(TASTING | MARKET);
  assert.equal(combined.length, 1);
  assert.equal(combined[0].dish, spot.dish);
  assert.equal(combined[0].mask, TASTING | (route(MARKET).length ? MARKET : 0));
  const result = tasting.taste(spot, 999);
  assert.ok(result.first);
  assert.equal(result.cityDone, !newSpots.slice(i + 1).some(s => s.city === city));
  assert.equal(tasting.taste(spot, 1000).first, false);
  assert.equal(saved.taste[spot.id], 999);
  seen.add(city);
}
assert.ok(seen.size >= 109);
// Every district present in both the market directory and city guide gets a dish.
const districts = new Set(CITY_DATA.cities.map(c => c.id));
for (const [, district] of anchors) {
  if (districts.has(district)) assert.ok(seen.has(district), district);
}
// Restoring a completed original district must not unlock its rewards twice.
const priorSave = {};
const before = createTasting(priorSave, FOOD_DATA, toXZ, regionalMeals().slice(0, 59));
const completed = new Set();
for (const spot of before.spots.filter(s => s.regional)) {
  if (before.taste(spot, 123).cityDone) completed.add(spot.city);
}
assert.equal(completed.size, 51);
const restored = createTasting(priorSave, FOOD_DATA, toXZ, regionalMeals());
assert.deepEqual(restored.log(), before.log());
for (const spot of restored.spots.filter(s => s.regional)) {
  assert.equal(restored.taste(spot, 456).first, !completed.has(spot.city));
}
assert.equal(createTasting(saved, FOOD_DATA, toXZ, regionalMeals()).progress().got, newSpots.length + 1);
assert.deepEqual(Object.keys(saved), ['taste']);
console.log('[PASS] provincial game tasting', { districts: seen.size, dishes: meals.length, gzip: gzipSync(source).length });
