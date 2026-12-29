// Source, coverage, compatibility and allocation checks for provincial albums.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readCsv } from '../scripts/heritage-kr/csv.mjs';
import { gzipSync, inflateRawSync } from 'node:zlib';
import { CITY_DATA } from '../public/journey/city-data.js';
import { createCityCore } from '../public/journey/city-core.js';
import { PHOTO_DATA, regionalPhotoRows } from '../public/journey/photo-data.js';
import { VIEW_DATA } from '../public/journey/view-data.js';
import { VIEW_TOP } from '../public/journey/view-top.js';
import { SCENE_R, AVOID_M, KINDS, SKIP, scenicSpots, nearestScenic } from '../public/journey/scenic-core.js';
import { supplementalPhotos } from '../scripts/journey/scenic-sources.mjs';

const read = path => readFileSync(new URL('../' + path, import.meta.url));
const O = JSON.parse(read('public/chunks/manifest.json')).origin;
const en = JSON.parse(read('public/i18n/en.json'));
const heritage = JSON.parse(read('data/journey/heritage.json'));
const photoSites = JSON.parse(read('data/journey/photo-heritage.json'));
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const projected = createCityCore(CITY_DATA, toXZ, {}).cities;
const skipCities = PHOTO_DATA.cities.map(c => c.id);
const pos = ([, , la, lo]) => {
  const [x, z] = toXZ(la, lo);
  return { x, z };
};
const avoid = [...PHOTO_DATA.cities.flatMap(c => c.spots.map(pos)), ...VIEW_DATA.views.map(pos)];
const rows = regionalPhotoRows();
assert.deepEqual(rows, supplementalPhotos(CITY_DATA.cities, PHOTO_DATA.cities, toXZ));
assert.equal(new Set(rows.map(r => r[1])).size, rows.length);
assert.ok(gzipSync(read('public/journey/photo-data.js')).length < 8192);

let calls = 0;
const spots = scenicSpots(CITY_DATA.cities, (...args) => {
  calls++;
  return toXZ(...args);
}, { projected, skipCities, avoid, includeTours:false });
assert.equal(calls, rows.length, 'project only supplemental points');
assert.deepEqual(new Set(spots.map(s => s.city)), new Set(projected.map(c => c.id).filter(id => !skipCities.includes(id))));
const original = projected.filter(c => !skipCities.includes(c.id)).flatMap(c => c.spots).filter(s =>
  KINDS.includes(s.kind) && !SKIP.test(s.name) && avoid.every(p => Math.hypot(p.x - s.x, p.z - s.z) >= AVOID_M));
assert.equal(spots.length, original.length + rows.length);
for (const [i, spot] of original.entries()) {
  assert.equal(spots[i], spot, 'reuse the exact projected point');
  assert.equal(spot.id, spot.city + '/' + spot.name, 'preserve the original album key');
}

for (const [city, id, name, , lat, lon] of rows) {
  const s = spots.find(q => q.id === id);
  assert.equal(s.city, city);
  assert.ok(en[name] && !/[가-힣]/.test(en[name]), name);
  if (id.startsWith('h')) {
    const site = [...(heritage[city] || []), ...(photoSites[city] || [])].find(row => row[0] === id.slice(1));
    assert.deepEqual(site.slice(1), [name, lat, lon]);
  } else if (id.startsWith('tree-')) {
    assert.equal(city, '충남 계룡시');
    assert.match(id, /^tree-gyeryong-(gwangseok|ibam)$/);
  } else assert.match(id, /^o\d+$/);
  assert.equal(nearestScenic(spots, s.x, s.z), s);
  assert.ok(spots.every(t => t === s || Math.hypot(t.x - s.x, t.z - s.z) > 2 * SCENE_R), id);
  for (const top of Object.values(VIEW_TOP)) {
    if (!top) continue;
    const [x, z] = toXZ(...top);
    assert.ok(Math.hypot(x - s.x, z - s.z) >= AVOID_M, name);
  }
}

// Check the actual point used by the camera against the national registers
// and the streamed 40 m land-cover grid. No live lookup or API key required.
const khs = readCsv(new URL('../data/heritage/khs-sites.csv', import.meta.url));
const trees = readCsv(new URL('../data/heritage/protected-trees.csv', import.meta.url));
const normalized = label => label.replace(/[^가-힣0-9]/g, '');
const samePoint = (row, lat, lon) => Math.abs(Number(row.lat) - lat) <= 0.0000051 &&
  Math.abs(Number(row.lon) - lon) <= 0.0000051;
function checkLand(id, point = spots.find(s => s.id === id)) {
  assert.ok(point, 'Missing album target ' + id);
  const col = Math.floor(point.x / 40), row = Math.floor(point.z / 40);
  const tx = Math.floor(col / 400), tz = Math.floor(row / 400);
  const tile = inflateRawSync(read('public/korea/lc_' + tx + '_' + tz + '.bin'));
  const index = (row - tz * 400) * 400 + col - tx * 400;
  assert.equal(tile.readUInt32LE(0), 0x434c4b53);
  assert.ok(index + 8 < tile.length);
  assert.notEqual(tile[index + 8], 13, 'Photo in water: ' + point.name);
}
// Five candidates now overlap city stamps. Verify both source and playable
// coordinates on land. Each exclusion must map to a specific city stop, and
// that stop must occupy the radius which prevents a second album reward.
const inherited = new Map([
  ['3413201010000', '정선 상유재 고택'],
  ['1363600820000', '무안 청천리 팽나무와 개서어나무 숲'],
  ['2113601140000', '무안유산정유적비'],
  ['2113600710000', '신안읍리삼층석탑'],
  ['3413500670000', '귀래정'],
]);
for (const [city, records] of Object.entries(photoSites)) {
  for (const [ref, label, lat, lon] of records) {
    assert.ok(khs.some(r => r.province.slice(0, 2) + ' ' + r.county === city &&
      normalized(r.name) === normalized(label) && samePoint(r, lat, lon)), label);
    if (!inherited.has(ref)) {
      checkLand('h' + ref);
      continue;
    }
    const [x, z] = toXZ(lat, lon);
    checkLand(label, { x, z, name: label });
    const key = city + '/' + inherited.get(ref);
    checkLand(key);
    const owner = nearestScenic(spots, x, z, 800);
    assert.equal(owner?.id, key, 'city stamp must account for ' + label);
    assert.ok(!spots.some(s => s.id === 'h' + ref), label + ' duplicates a city reward');
    inherited.delete(ref);
  }
}
assert.equal(inherited.size, 0);
for (const [, id, name, , lat, lon] of rows.filter(r => r[1].startsWith('tree-'))) {
  assert.ok(trees.some(r => r.county === '계룡시' && r.village && name.includes(r.village) &&
    r.species === '느티나무' && samePoint(r, lat, lon)), name);
  checkLand(id);
}
for (const city of projected) {
  if (!/^(강원|충남|충북|경북|경남|전남|전북|제주) /.test(city.id)) continue;
  assert.ok(spots.filter(s => s.city === city.id).length >= 3, 'Few photo spots: ' + city.id);
}

// Equal distances preserve source order. The edge is outside and rejecting
// the nearest candidate must leave more distant candidates eligible.
const a = { x: -1, z: 0 }, b = { x: 1, z: 0 }, c = { x: 0, z: SCENE_R };
assert.equal(nearestScenic([a, b], 0, 0), a);
assert.equal(nearestScenic([c], 0, 0), null);
assert.equal(nearestScenic([a, b, c], 0, 0, Infinity, s => s === c), c);
assert.equal(nearestScenic([a, b], 0, 0, Infinity, () => false), null);
console.log(`[PASS] ${original.length} shared photo points, ${rows.length} additions, all regional municipalities covered`);
