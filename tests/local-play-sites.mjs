import assert from 'node:assert/strict';
import { CITY_DATA } from '../public/journey/city-data.js';
import { createCityCore } from '../public/journey/city-core.js';
import { jegiSites, localPlaySites } from '../public/journey/jegi-core.js';
import { siteOf } from '../public/journey/picnic-core.js';

const project = (la, lo) => [(lo - 126.978) * 88237, (37.5665 - la) * 110950];
const { cities } = createCityCore(CITY_DATA, project, {});
const all = jegiSites(CITY_DATA, project);
const list = localPlaySites();
const coordinates = ({ x, z, city, name }) => ({ x, z, city, name });
let total = 0;
for (const city of cities) {
  const nearby = list(city);
  assert.equal(nearby, list(city), 'no allocation on repeated polls');
  assert.ok(nearby.every(site => city.spots.includes(site)), 'share the existing projection');
  assert.deepEqual(nearby.map(coordinates), all.filter(site => site.city === city.id));
  for (const day of ['20261227', '20270101']) {
    assert.equal(siteOf(nearby, city.id, day)?.name, siteOf(all, city.id, day)?.name);
  }
  total += nearby.length;
}
assert.equal(total, all.length);
assert.deepEqual(list(null), []);
assert.deepEqual(list(cities[0]).map(coordinates), all.filter(s => s.city === cities[0].id));
console.log('[PASS] localized play sites', { cities: cities.length, total });
