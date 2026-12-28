// An atlas landmark can belong to a county with no atlas region. Its
// discovery stamp must still work at the landmark and on a return visit.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { arrivalCentre } from '../scripts/lib/discovery-centres.mjs';
import { CITY_DATA } from '../public/journey/city-data.js';
import { createCityCore } from '../public/journey/city-core.js';

const read = file => JSON.parse(readFileSync(new URL('../public/' + file, import.meta.url)));
const { origin } = read('chunks/manifest.json');
const { places, regions } = read('data/korea-atlas.json');
const { names } = read('data/regional-names.json');
const world = (lat, lon) => [(lon - origin.lon) * origin.kx, (origin.lat - lat) * origin.kz];
const onMap = (label, kind, x, z) => names.some(([n, k, a, b]) =>
  n === label && kind === k && a === Math.round(x) && b === Math.round(z));

// Near each named office or terminal. These are game arrival centres only.
const seats = new Map([
  ['경남 창녕군', [35.5429, 128.4928]],
  ['경북 영양군', [36.6615, 129.1141]],
  ['경북 의성군', [36.3552, 128.6941]],
  ['전남 함평군', [35.0650, 126.5176]],
  ['전남 화순군', [35.0631, 126.9866]],
  ['전북 김제시', [35.8047, 126.8804]],
  ['충남 청양군', [36.4565, 126.8029]],
]);
const saved = { cities: {}, spots: {} };
for (const c of CITY_DATA.cities) if (!seats.has(c.id)) {
  assert(c.regions.every(([, , km]) => km > 2), 'reserve 2 km for supplemental centres: ' + c.id);
  saved.cities[c.id] = 12;
  for (const [spot] of c.spots) saved.spots[c.id + '/' + spot] = 13;
}
const journey = createCityCore(CITY_DATA, world, saved);
const completed = CITY_DATA.cities.length - seats.size;
assert(completed >= 64);
assert.equal(journey.completeCount(), completed, 'existing cities stay complete');
assert(Object.keys(saved.spots).length >= 123);
let discovered = 0;
for (const [id, [lat, lon]] of seats) {
  assert(!regions.some(([province, district]) => province + ' ' + district === id));
  const city = journey.cities.find(c => c.id === id);
  const [centre] = city.regions;
  const [x, z] = world(lat, lon);
  assert(Math.hypot(centre.x - x, centre.z - z) < 20, id);
  assert.equal(centre.rM, 2000);
  assert(onMap(city.name, 'city', centre.x, centre.z), id);
  const arrival = journey.step(x, z, 21);
  assert.equal(arrival.arrive?.id, id);
  assert(arrival.first);
  assert.deepEqual(arrival.found, [], 'a town arrival alone must not award a landmark');
  const destinations = places.filter(([, area]) => area === id);
  assert.ok(city.spots.length >= destinations.length);
  for (const [label, , kind, a, b] of destinations) {
    const spot = city.spots.find(s => s.name === label);
    const [u, v] = world(a, b);
    assert(Math.hypot(u - spot.x, v - spot.z) < 1, label);
    assert(onMap(label, kind, spot.x, spot.z) || names.some(([n, k, x, z]) =>
      k === 'rail' && n === label && Math.hypot(spot.x - x, spot.z - z) <= 26), label);
    assert.equal(journey.cityAt(u, v)?.id, id);
    journey.step(u, v, 22);
    assert(saved.spots[id + '/' + label], label);
    discovered++;
  }
  for (const spot of city.spots) {
    journey.step(spot.x, spot.z, 23);
    assert(saved.spots[spot.id], spot.id);
  }
}
assert.equal(discovered, 8);
const again = createCityCore(CITY_DATA, world, JSON.parse(JSON.stringify(saved)));
assert.equal(again.completeCount(), completed + seats.size);
for (const city of again.cities) for (const s of city.spots) {
  assert.equal(again.step(s.x, s.z, 33).found.length, 0, s.id);
}

// A small arrival circle must not mask a valid neighbouring region.
const nearby = createCityCore({ cities: [
  { id: 'small', regions: [[0, 0, 2]], spots: [] },
  { id: 'large', regions: [[10000, 0, 8]], spots: [] },
] }, (x, z) => [x, z]);
assert.equal(nearby.cityAt(0, 0).id, 'small');
assert.equal(nearby.cityAt(2000, 0), null);
assert.equal(nearby.cityAt(3000, 0).id, 'large');
const towns = read('data/country/towns.json').towns;
const [, mx, mz] = towns.find(([name]) => name === '전남|나주시|문평면');
assert.equal(again.cityAt(mx, mz)?.id, '전남 나주시');

// The original atlas leaves a gap where the nearest centre is out of
// reach, even when a more distant region has an overlapping larger radius.
const border = createCityCore({ cities: [
  { id: 'near', regions: [[0, 0, 5]], spots: [] },
  { id: 'far', regions: [[13000, 0, 10]], spots: [] },
] }, (x, z) => [x, z]);
assert.equal(border.cityAt(4999, 0)?.id, 'near');
assert.equal(border.cityAt(5000, 0), null);
assert.equal(border.cityAt(6000, 0), null);
assert.equal(border.cityAt(6500, 0), null, 'source order still breaks ties');
assert.equal(border.cityAt(6501, 0)?.id, 'far');

// Sorting the lookup list by latitude must not change the source order when two
// markers are equally close. The first and last markers can both win.
const ties = createCityCore({ cities: [
  { id: 'east', regions: [], spots: [['e', 'l', 150, 0]] },
  { id: 'west', regions: [], spots: [['w', 'r', -150, 0]] },
] }, (x, z) => [x, z]);
assert.equal(ties.cityAt(0, 0).id, 'east');
assert.equal(ties.cityAt(-349, 0).id, 'west');
assert.equal(ties.cityAt(-350, 0), null);
assert.equal(ties.cityAt(499, 0).id, 'east');
assert.equal(ties.cityAt(500, 0), null);

// Conflicting municipalities, distant namesakes and ambiguous pairs cannot
// supply an anchor. Prefer a named county office over a terminal.
const centre = stops => arrivalCentre('충남', '충청남도', '청양군', [{ lat: 0, lon: 0 }],
  (x, y, a, b) => Math.hypot(x - a, y - b), stops);
const office = { name: '청양군청', lat: 20, lon: 5, city: '충청남도 청양군' };
const terminal = { ...office, name: '청양터미널', lat: 2000 };
assert.deepEqual(centre([terminal, office, { ...office, lat: 60 }]), [40, 5, 2]);
assert.equal(centre([{ ...office, city: '충청남도 공주시' }, { ...office, lat: 40000 }]), null);
assert.equal(centre([office, { ...office, lat: 800 }]), null);
console.log('[OK] seven rural destinations, eight landmarks, atlas labels and existing saves');
