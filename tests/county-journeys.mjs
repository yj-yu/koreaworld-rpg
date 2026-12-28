import { createRailCore } from '../public/journey/rail-core.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createCityCore } from '../public/journey/city-core.js';
import { CITY_DATA } from '../public/journey/city-data.js';
import { FOOD_DATA } from '../public/journey/food-data.js';
import { RAIL_DATA } from '../public/journey/rail-data.js';
import { journeyLabels } from '../scripts/city-discovery/labels.mjs';

const read = name => JSON.parse(readFileSync(new URL('../' + name, import.meta.url)));
const { origin } = read('public/chunks/manifest.json');
const toXZ = (lat, lon) => [(lon - origin.lon) * origin.kx, (origin.lat - lat) * origin.kz];
const core = createCityCore(CITY_DATA, toXZ, null, FOOD_DATA);
const cities = new Map(core.cities.map(c => [c.id, c]));
const districts = read('data/gov/korea-sigungu-2025.json').rows;
const labels = read('public/data/regional-names.json').names;
assert.deepEqual(labels.filter(s => s[1] !== 'bus'), journeyLabels(origin));
const names = new Set();
for (const city of core.cities) {
  assert.ok(!names.has(city.name), 'ambiguous city label ' + city.name);
  names.add(city.name);
  const centre = city.regions[0];
  assert.equal(core.cityAt(centre.x, centre.z)?.id, city.id, 'arrival ' + city.id);
}
const counties = new Set();
for (const [county, province, type] of districts) {
  if (!province.endsWith('도') && province !== '전남광주통합특별시') continue;
  if (!['시', '군', '행정시'].includes(type)) continue;
  const full = province.replace('전남광주통합특별시', '전라남도') + ' ' + county;
  const matches = core.cities.filter(c => c.full === full);
  assert.equal(matches.length, 1, full);
  counties.add(matches[0].id);
}

// Complete a circuit using only registered coordinates. No title, camera,
// teleport or DOM needed. Resume each book after its first stamp.
for (const id of ['강원 고성군', '경남 고성군', '전남 완도군', '전북 임실군', '경북 청송군',
  '충북 괴산군', '충남 청양군', '경기 동두천시', '전남 함평군', '전남 신안군']) {
  const c = cities.get(id);
  assert.equal(c.spots.length, 3, id);
  let live = createCityCore(CITY_DATA, toXZ);
  for (const [i, place] of c.spots.entries()) {
    const { x, z } = place;
    const event = live.step(x, z, i + 1);
    assert.deepEqual(event.found.map(s => s.id), [place.id]);
    assert.equal(event.complete?.id, i === 2 ? id : undefined);
    live = createCityCore(CITY_DATA, toXZ, JSON.parse(JSON.stringify(live.saved)));
    assert.equal(live.step(x, z, 10).found.length, 0);
    assert.equal(live.progress(live.current).got, i + 1);
  }
  assert.equal(live.completeCount(), 1);
}
// Carry one save across county borders. A stop shared by ID with a
// different county must not award progress before the player arrives.
assert.equal(counties.size, 153);
let journey = createCityCore(CITY_DATA, toXZ);
let completed = 0, clock = 1;
for (const id of counties) {
  const city = cities.get(id);
  assert.ok(city.spots.length, id);
  assert.equal(journey.progress(city).got, 0, id);
  const visits = new Set();
  let awards = 0;
  for (const stop of city.spots) {
    const event = journey.step(stop.x, stop.z, clock++);
    for (const found of event.found) {
      assert.ok(!visits.has(found.id), found.id);
      visits.add(found.id);
    }
    if (event.complete) {
      assert.equal(event.complete.id, id);
      awards++;
    }
  }
  assert.equal(awards, 1, id);
  assert.equal(visits.size, city.spots.length, id);
  journey = createCityCore(CITY_DATA, toXZ, JSON.parse(JSON.stringify(journey.saved)));
  assert.equal(journey.completeCount(), ++completed, id);
  const first = city.spots[0];
  const repeat = journey.step(first.x, first.z, clock++);
  assert.equal(repeat.found.length, 0, id);
  assert.ok(!repeat.complete, id);
}
const stations = new Map(createRailCore(RAIL_DATA, toXZ, {}).stations.map(({name, x, z}) => [name.replace(/역?$/, '역'), [x, z]]));
for (const c of core.cities) for (const p of c.spots) {
  assert.equal(core.cityAt(p.x, p.z)?.id, c.id, p.id);
  const station = stations.get(p.name.replace(/ (KTX|SRT)$/, ''));
  if (station && /^(r|s)$/.test(p.kind))
    assert.ok(Math.hypot(p.x - station[0], p.z - station[1]) < 1, p.id);
}
console.log('[PASS] County coverage, teleport targets, resume, shared rail exits and atlas labels');
