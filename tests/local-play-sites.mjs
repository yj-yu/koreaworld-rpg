import assert from 'node:assert/strict';
import { CITY_DATA } from '../public/journey/city-data.js';
import { createCityCore } from '../public/journey/city-core.js';
import { jegiSites, localPlaySites } from '../public/journey/jegi-core.js';
import { readFileSync } from "node:fs";
import { landSampler } from "../scripts/journey/tree-register.mjs";
import { siteOf, slipsFor } from '../public/journey/picnic-core.js';

const project = (la, lo) => [(lo - 126.978) * 88237, (37.5665 - la) * 110950];
const { cities, cityAt } = createCityCore(CITY_DATA, project, {});
const all = jegiSites(CITY_DATA, project);
const list = localPlaySites(project);
const land = landSampler();
const {park, museum} = JSON.parse(readFileSync(new URL('../data/places/portal-leisure.json', import.meta.url))).groups;
const published = new Set([...park.rows, ...museum.rows].map(([name,lat,lon])=>[name,...project(lat,lon)].join('|')));
const original = all.filter(s=>!s.park);
let newCities = 0;
const coordinates = ({ x, z, city, name, park }) => park ? { x, z, city, name, park } : { x, z, city, name };
let total = 0;
for (const city of cities) {
  const nearby = list(city);
  assert.equal(nearby, list(city), 'no allocation on repeated polls');
  assert.ok(nearby.length,city.id);
  for (const s of nearby.filter(p=>p.park)) {
    assert.ok(published.has([s.name,s.x,s.z].join('|')),s.name);
    assert.equal(cityAt(s.x,s.z),city,s.name);
    assert.ok(land(s.x,s.z),s.name);
    assert.ok(!city.spots.includes(s));
  }
  if (!original.some(s=>s.city===city.id)) newCities++;
  assert.ok(nearby.filter(s=>!s.park).every(site => city.spots.includes(site)), 'share the existing projection');
  assert.deepEqual(nearby.map(coordinates), all.filter(site => site.city === city.id));
  for (const day of ['20261227', '20270101']) {
    const before = siteOf(original,city.id,day);
    const today = siteOf(nearby,city.id,day);
    if (before) assert.deepEqual(coordinates(today),coordinates(before));
    else {
      assert.ok(today.park);
      assert.equal(slipsFor(today,day,land)?.length,5);
    }
    assert.equal(siteOf(nearby, city.id, day)?.name, siteOf(all, city.id, day)?.name);
  }
  total += nearby.length;
}
assert.equal(total, all.length);
assert.equal(newCities,19);
assert.equal(all.length-original.length,149);
assert.deepEqual(list(null), []);
assert.deepEqual(list(cities[0]).map(coordinates), all.filter(s => s.city === cities[0].id));
console.log('[PASS] localized play sites', { cities: cities.length, total });
