import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { boundaryTowns } from '../scripts/lib/country/town-boundaries.mjs';
import { CITY_DATA } from '../public/journey/city-data.js';
import { FOOD_DATA } from '../public/journey/food-data.js';
import { createCityCore } from '../public/journey/city-core.js';

const { origin } = JSON.parse(readFileSync(new URL('../public/chunks/manifest.json', import.meta.url)));
const project = (lat, lon) => [(lon - origin.lon) * origin.kx, (origin.lat - lat) * origin.kz];

test('crossing the same office edge twice does not replay discovery in the same township', t => {
  const core = createCityCore(CITY_DATA, project, {}, FOOD_DATA);
  const at = boundaryTowns();
  const rows = CITY_DATA.townships;
  let checks = 0, exits = 0;
  const towns = new Set(), owners = new Set();
  for (let i = 0; i < rows.length; i += 2) {
    const x = rows[i + 1] >> 8, z = rows[i] >> 4;
    const radius = (rows[i] & 15) * 100, city = core.cities[rows[i + 1] & 255];
    const town = at(x, z);
    for (let j = 0; j < 32; j++) {
      const theta = j * Math.PI / 16;
      const point = r => [x + r * Math.cos(theta), z + r * Math.sin(theta)];
      const inside = point(radius - .5), outside = point(radius + .5);
      if (core.cityAt(...inside) !== city || core.cityAt(...outside)) continue;
      core.step(-300000, 500000);
      assert.equal(core.step(...inside, 100).arrive, city);
      const stamp = core.saved.cities[city.id];
      // Other game features also make location queries between polls.
      core.cityAt(0, 0);
      assert.equal(core.cityAt(...outside), null);
      const edge = core.step(...outside, 101);
      assert.equal(core.current, city);
      assert.equal(edge.arrive, null);
      assert.deepEqual(edge.found, []);
      assert.deepEqual(edge.foodFound, []);
      assert.equal(core.step(...inside, 102).arrive, null);
      assert.equal(core.saved.cities[city.id], stamp);
      const limit = point(radius + 3.49);
      assert.equal(at(...limit), town, 'leave margin reaches another township');
      checks++;
      towns.add(town);
      owners.add(city.id);
      core.step(...point(radius + 10), 103);
      if (!core.current) exits++;
    }
  }
  t.diagnostic(JSON.stringify({ checks, exits, towns: towns.size, cities: owners.size }));
  assert.ok(exits > 6000 && towns.size > 240 && owners.size > 90);
});

const world = {
  cities: [
    { id: 'A', regions: [], spots: [] },
    { id: 'B', regions: [[0, 301, .0005]], spots: [] },
  ],
  townships: [3, 0],
};
const make = () => createCityCore(world, (x, z) => [x, z]);

test('the office extension cannot chain through open ground, seed an arrival or hide a competing centre', () => {
  const core = make();
  assert.equal(core.cityAt(299, 0).id, 'A');
  assert.equal(core.step(300, 0).arrive, null);
  assert.equal(core.current, null);
  assert.equal(core.stampCount(), 0);
  assert.equal(core.step(299, 0, 1).first, true);
  for (const x of [300, 301, 302, 302.99]) {
    assert.equal(core.cityAt(x, 0), null);
    assert.equal(core.step(x, 0).arrive, null);
    assert.equal(core.current.id, 'A');
  }
  core.step(303, 0);
  assert.equal(core.current, null);
  const back = core.step(299, 0);
  assert.equal(back.arrive.id, 'A');
  assert.equal(back.first, false);
  assert.equal(core.saved.cities.A, 1);
  core.step(0, 299);
  assert.equal(core.step(0, 301).arrive.id, 'B');
  core.step(0, 302);
  assert.equal(core.current, null);
});
