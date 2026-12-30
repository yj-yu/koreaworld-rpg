// node tests/city-townships.mjs
// Check the published packed rows against public stops and SGIS polygons.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { nationalStops } from '../scripts/bus/lib.mjs';
import { boundaryTowns } from '../scripts/lib/country/town-boundaries.mjs';
import { xz, O } from '../scripts/lib/korea-cells.mjs';
import { officeCentres, officeName, townRadius } from '../scripts/lib/discovery-townships.mjs';
import { createCityCore } from '../public/journey/city-core.js';
import { townshipAt } from '../public/journey/city-index.js';
import { CITY_DATA } from '../public/journey/city-data.js';
import { FOOD_DATA } from '../public/journey/food-data.js';
import { ROUTES } from '../public/journey/tour-data.js';

const world = (lat, lon) => xz(lon, lat);
const read = f => JSON.parse(readFileSync(f));
const base = createCityCore({ cities: CITY_DATA.cities }, world, {}, FOOD_DATA);
const live = createCityCore(CITY_DATA, world, {}, FOOD_DATA);
const rows = CITY_DATA.townships;
assert.ok(rows.length % 2 === 0 && rows.length >= 250 * 2);
assert.ok(gzipSync(readFileSync('public/journey/city-data.js')).length < 18000);
const at = boundaryTowns(), owners = new Set(), offices = new Map(), alternatives = new Map();
for (const { name, lat, lon } of nationalStops()) {
  if (!/사무소|행정복지센터/.test(name)) continue;
  const [x, z] = world(lat, lon), unit = at(x, z);
  const town = unit?.split('|')[2];
  if (!town || !/[읍면]$/.test(town)) continue;
  if (name !== town + '사무소' && name !== town + '행정복지센터') {
    if (officeName(name, town)) {
      if (!alternatives.has(unit)) alternatives.set(unit, []);
      alternatives.get(unit).push([x, z]);
    }
    continue;
  }
  if (!offices.has(unit)) offices.set(unit, []);
  offices.get(unit).push([x, z]);
}
function cityId(tag) {
  const [province, district] = tag.split('|');
  return live.cities.some(c => c.id === province) ? province : province + ' ' + district.split(' ')[0];
}
let edges = 0, extensions = 0;
const used = new Set();
for (let i = 0; i < rows.length; i += 2) {
  const z = rows[i] >> 4, x = rows[i + 1] >> 8, radius = (rows[i] & 15) * 100, owner = rows[i + 1] & 255;
  const unit = at(x, z), city = live.cities[owner], stops = offices.get(unit) ?? alternatives.get(unit);
  if (!offices.has(unit)) extensions++;
  assert.ok(stops && !used.has(unit), unit);
  used.add(unit);
  assert.ok(stops.every(([a, b]) => Math.hypot(a - x, b - z) <= 150));
  for (const [axis, value] of [[0, x], [1, z]]) {
    assert.equal(value, Math.round(stops.reduce((sum, p) => sum + p[axis], 0) / stops.length), unit);
  }
  assert.equal(city.id, cityId(unit));
  owners.add(city.id);
  assert.ok(!i || z >= (rows[i - 2] >> 4));
  assert.ok(radius >= 300 && radius <= 1500);
  assert.equal(base.cityAt(x, z), null, unit);
  assert.equal(live.cityAt(x, z), city, unit);
  assert.equal(townshipAt(rows, live.cities, x + radius, z), null, 'strict outer edge');
  for (let j = 0; j < 32; j++) {
    const angle = j * Math.PI / 16;
    const a = x + Math.cos(angle) * (radius - 0.1), b = z + Math.sin(angle) * (radius - 0.1);
    assert.equal(at(a, b), unit, 'crosses township border at ' + unit);
    assert.equal(live.cityAt(a, b)?.id, base.cityAt(a, b)?.id ?? city.id);
    edges++;
  }
}
assert.ok(owners.size >= 95);
assert.ok(used.size - extensions >= 286);
assert.ok(extensions >= 60);
for (const [name, town] of [
  ['진천읍사무소앞','진천읍'], ['도고면 행정복지센터 건너','도고면'],
  ['정관읍행정복지센터.기장소방서','정관읍'], ['용잠.동읍행정복지센터','동읍'],
  ['파평행정복지센터','파평면'], ['신창면사무소(온양방면)','신창면'],
]) assert.ok(officeName(name, town), name);
for (const name of ['면사무소', '동면사무소방향', '동면사무소(미정차)', '동면사무소.서면사무소',
  '서동면사무소', '동면사무소이전', '(구)동면사무소', '동면사무소입구삼거리', '동행정복지센터']) {
  assert.equal(officeName(name, '동면'), false, name);
}
console.log('[PASS] Office coverage', { townships: used.size, cities: owners.size, edges });

// The closing edge of the polygon is the nearest side to this office.
// A hole in an otherwise large polygon imposes the same restriction.
function ring(left, right) {
  const points = [[left, -2000], [right, -2000], [right, 2000], [left, 2000]];
  let a = 0, b = 0;
  return points.flatMap(([x, z]) => {
    const u = Math.round((O.lon + x / O.kx) * 1e6), v = Math.round((O.lat - z / O.kz) * 1e6);
    const pair = [u - a, v - b];
    a = u; b = v;
    return pair;
  });
}
assert.equal(townRadius(0, 0, [[ring(-410, 2000)]]), 400);
assert.equal(townRadius(0, 0, [[ring(-2500, 2500), ring(270, 400)]]), 0);
const stop = x => ({ name: '동면사무소', lat: O.lat, lon: O.lon + x / O.kx });
const unit = () => '강원|춘천시|동면';
const opposite = x => ({ ...stop(x), name: '동면사무소 건너' });
assert.equal(officeCentres([opposite(600), stop(0)], unit).get(unit()).x, 0);
assert.equal(officeCentres([stop(0), stop(400), opposite(0)], unit).size, 0);
assert.equal(officeCentres([opposite(0), opposite(400)], unit).size, 0);
assert.equal(officeCentres([stop(0), stop(400)], () => '강원|춘천시|동면').size, 0);
assert.equal(officeCentres([stop(0)], () => '강원|춘천시|서면').size, 0);

// No reassignment of existing POIs, including those under a competing
// city radius. Every newly served point must have its own SGIS owner.
const groups = read('data/places/portal-regions.json').groups;
const sources = Object.fromEntries(Object.entries(groups).map(([k, v]) => [k, v.rows]));
sources.schools = read('data/places/koies-schools.json').rows;
const path = 'public/data/heritage-local/';
sources.heritage = readdirSync(path).flatMap(f => read(path + f).rows.map(
  ([, , name, , lat, lon]) => [name, lat, lon]));
sources.tours = ROUTES.flatMap(route => {
  const out = [];
  for (let i = 1; i < route.length; i += 4) out.push([route[i + 3], route[i] / 1e6, route[i + 1] / 1e6]);
  return out;
});
const gains = {};
for (const [kind, sites] of Object.entries(sources)) {
  gains[kind] = 0;
  for (const [name, lat, lon] of sites) {
    const [x, z] = world(lat, lon), prior = base.cityAt(x, z), now = live.cityAt(x, z);
    if (prior) assert.equal(now?.id, prior.id, name);
    else if (now) {
      assert.equal(now.id, cityId(at(x, z)), name);
      gains[kind]++;
    }
  }
}
assert.ok(gains.schools >= 470 && gains.library >= 90 && gains.heritage >= 65);
console.log('[PASS] Additional POIs with a matching city', gains);

// Entering a township grants the ordinary city arrival once, never an
// extra landmark or a new save key. Unassigned ground releases it again.
const z = rows[0] >> 4, x = rows[1] >> 8, index = rows[1] & 255;
const first = live.step(x, z, 1);
assert.equal(first.arrive.id, live.cities[index].id);
assert.ok(first.first);
assert.deepEqual(first.found, []);
assert.deepEqual(first.foodFound, []);
assert.equal(live.step(x, z, 2).arrive, null);
live.step(-300000, 300000, 3);
assert.equal(live.current, null);
const restored = createCityCore(CITY_DATA, world, JSON.parse(JSON.stringify(live.saved)), FOOD_DATA);
assert.equal(restored.step(x, z, 4).first, false);
assert.equal(restored.stampCount(), 1);
