import assert from 'node:assert/strict';
import { coverage, sources } from '../scripts/journey/coverage.mjs';
import { readCsv } from '../scripts/heritage-kr/csv.mjs';
import { toWorld } from '../scripts/heritage-kr/ground.mjs';
import { scenicSpots } from '../public/journey/scenic-core.js';
import { createCityCore } from '../public/journey/city-core.js';
import { townHalls } from '../scripts/journey/heritage.mjs';

const data = sources();
const report = coverage(data);
assert.equal(report.total, 153);
assert.deepEqual(report.gaps.city, []);
assert.deepEqual(report.gaps.photos, []);
assert.ok(report.counts.directory >= 100 && report.counts.heritage >= 145);
assert.ok(report.counts.rail12 >= 80 && report.counts.market12 >= 75);
assert.ok(report.remote.some(([key]) => key.includes('경북 울릉군') && key.includes('독도')));

// Cross-check reporting against the actual list, including Sejong's separate
// metropolitan status and same-name counties in different provinces.
const avoid = [...data.views, ...data.photos.flatMap(c => c.spots)].map(([, , a, b]) => {
  const [x, z] = toWorld(a, b);
  return { x, z };
});
const photos = scenicSpots(data.cities, toWorld, { avoid, skipCities: data.photos.map(c => c.id) });
for (const row of report.rows) {
  const count = photos.filter(s => s.city === row.id).length;
  assert.equal(row.photos, count, row.id);
}
assert.ok(!report.rows.some(r => r.id === '세종'));
assert.equal(report.rows.filter(r => r.id.endsWith(' 고성군')).length, 2);
const core = createCityCore({ cities: data.cities }, toWorld, {});
for (const [id, [, lat, lon]] of townHalls) {
  const city = data.cities.find(c => c.id === id);
  assert.deepEqual([city.lat, city.lon], [lat, lon]);
  assert.equal(core.cityAt(...toWorld(lat, lon))?.id, id, 'arrive at ' + id);
}
assert.notEqual(core.cityAt(...toWorld(35.2347, 128.3575))?.id, '경남 사천시');
assert.equal(core.cityAt(...toWorld(37.6769, 128.7082))?.id, '강원 평창군');
assert.equal(core.cityAt(...toWorld(37.2426, 131.8645))?.id, '경북 울릉군');

const trees = readCsv(new URL('../data/heritage/protected-trees.csv', import.meta.url));
const city = data.cities.find(c => c.id === '경기 동두천시');
const ginkgos = city.spots.filter(s => s[0].endsWith('은행나무'));
assert.equal(ginkgos.length, 2);
for (const [label, , lat, lon] of ginkgos) {
  assert.ok(trees.some(t => t.county === '동두천시' && label.includes(t.town) &&
    t.species === '은행나무' && Number(t.lat) === lat && Number(t.lon) === lon));
}
assert.ok(city.spots.some(s => s[0] === '동두천 소요산' && s[2] === 37.938516 && s[3] === 127.087934));

// Fail closed on a duplicate destination, a swapped municipality or bad GPS.
assert.throws(() => coverage({ ...data, cities: [...data.cities, city] }), /Duplicate/);
assert.throws(() => coverage({ ...data, heritage: [['경기 동두천시', 'wrong', 33.4, 126.6]] }), /offset/);
assert.throws(() => coverage({ ...data, stations: [['bad', 127, 37]] }), /coordinates/);
assert.throws(() => coverage({ ...data, directory: [['시장', '경기 가평시', '', 37.8, 127.5]] }), /Unknown county/);
console.log('[PASS] provincial journey coverage', report.counts);
