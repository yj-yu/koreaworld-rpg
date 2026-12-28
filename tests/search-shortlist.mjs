import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { firstPlaces } from '../public/app-ext/search-rows.js';
import { journeyRows } from '../public/journey/search-index.js';
import { CITY_DATA } from '../public/journey/city-data.js';

// Keep the existing full-sort implementation as the oracle. Deduplicating
// before ranking changes results for chains of nearby namesakes.
function append(rows, place) {
  if (!rows.some(other => other[0] === place[0] &&
      Math.hypot(place[3] - other[3], place[4] - other[4]) < (place.stop || other.stop ? 5 : 400))) {
    rows.push(place);
  }
}

function verify(rows, rank) {
  const sorted = rows.map(row => ({ row, score: rank(row) })).sort((a, b) => a.score - b.score);
  const expected = [];
  for (const { row } of sorted) {
    append(expected, row);
    if (expected.length === 14) break;
  }
  let passes = 0;
  const actual = firstPlaces(add => {
    passes++;
    for (const row of rows) add(row, rank(row));
  }, append);
  assert.equal(actual.length, expected.length);
  actual.forEach((row, index) => assert.equal(row, expected[index]));
  return passes;
}

const row = (name, x) => [name, '', 'p', x, 0];
const tied = Array.from({ length: 96 }, (_, i) => row(String(i), i));
for (const size of [0, 1, 13, 14, 15, 27, 28, 29, 96]) {
  const list = tied.slice(0, size);
  for (const rank of [() => 0, r => r[3] % 3, r => -r[3]]) assert.equal(verify(list, rank), 1);
}
const cluster = Array.from({ length: 90 }, (_, x) => row('전통시장', x));
assert.equal(verify(cluster.concat(tied), () => 1), 2);
assert.equal(verify(cluster, () => 0), 2);
const chain = [row('우체국', 350), row('우체국', 0), row('우체국', 700)];
const platforms = [0, 4, 5, 14].map(x => Object.assign(row('시외버스터미널', x), { stop: true }));
verify([...chain, ...platforms, ...tied], r => r[3] === 350 ? 2 : 1);

const read = p => JSON.parse(readFileSync(new URL('../public/' + p, import.meta.url)));
const { lat, lon, kx, kz } = read('chunks/manifest.json').origin;
const project = (a, o) => [(o - lon) * kx, (lat - a) * kz];
const labels = read('data/regional-names.json').names.map(([n, category, x, z]) => [n, '', category, x, z]);
const national = labels.concat(journeyRows(project));
const districts = CITY_DATA.cities.filter(c => c.id.includes(' '));
let retries = 0;
for (const city of districts) {
  const [x, z] = project(city.lat, city.lon);
  retries += verify(national, r => Math.hypot(r[3] - x, r[4] - z)) - 1;
}
assert.ok(districts.length >= 153);
assert.ok(retries < districts.length / 10);
console.log('[PASS] Stable search ranking', { districts: districts.length, places: national.length, retries });
