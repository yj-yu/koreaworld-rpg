import { townHalls } from '../scripts/journey/heritage.mjs';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CITY_DATA } from '../public/journey/city-data.js';
import { createDongs } from '../public/app-ext/kr-dongs.js';
import { readCsv } from '../scripts/heritage-kr/csv.mjs';

const load = path => JSON.parse(readFileSync(new URL('../public/' + path, import.meta.url)));
const { origin } = load('chunks/manifest.json');
const dongs = createDongs(load('data/kr-dong-points.json'));
const atlas = new Set(load('data/korea-atlas.json').regions.map(([province, county]) =>
  province + ' ' + county.split(/[\s,]/)[0]));

// Independent nearest-dong estimates flag suspect district points for review.
// Do not use these to change ownership of mountain or island heritage sites.
let checked = 0;
for (const city of CITY_DATA.cities) {
  if (!city.id.includes(' ') || atlas.has(city.id)) continue;
  const [lat, lon] = city.regions[0];
  const district = dongs.at(lat, lon);
  assert.ok(district, 'no local building cluster near ' + city.id);
  assert.equal(district.sido + ' ' + district.gu.split(' ')[0], city.id, district.place);
  checked++;
}
assert.ok(checked > 0);

const city = CITY_DATA.cities.find(c => c.id === '경남 사천시');
const stops = load('korea/bs_5_17.json').filter(row => row[4] === '사천시청');
assert.deepEqual(stops.map(s => s[5]).sort(), ['01323', '01324']);
const x = (stops[0][0] + stops[1][0]) / 20;
const z = (stops[0][1] + stops[1][1]) / 20;
assert.deepEqual([city.lat, city.lon], townHalls.get(city.id).slice(1));
assert.ok(Math.hypot((city.lon - origin.lon) * origin.kx - x,
  (origin.lat - city.lat) * origin.kz - z) < 400, 'Sacheon City Hall stop access');
assert.deepEqual(city.regions[0].slice(0, 2), [city.lat, city.lon]);
assert.deepEqual(city.spots.map(s => s[0]), ['사천 구계서원', '사천읍성', '사천우천리도요지']);
const khs = readCsv(new URL('../data/heritage/khs-sites.csv', import.meta.url));
for (const [name, , lat, lon] of city.spots) {
  const r = khs.find(s => s.province === '경남' && s.county === '사천시' && s.name === name);
  assert.ok(r && Math.hypot((lat - r.lat) * origin.kz, (lon - r.lon) * origin.kx) < 1, name);
}
console.log('[PASS]', checked, 'district centres, Sacheon arrival and original heritage stamps');
