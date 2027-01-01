// Run from the repository root with node tests/bus-local-markers.mjs.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { confirmedStops, localMarkers, markerGrid } from '../scripts/bus/local-markers.mjs';
import { placeStop } from '../scripts/lib/bus-place.mjs';
import { xz } from '../scripts/lib/korea-cells.mjs';

const read = path => JSON.parse(readFileSync(path, 'utf8'));
const data = {
  sources: [{ license: '이용허락범위 제한 없음' }],
  routes: [{ stops: [0, 1], est: ['stops'] }, { stops: [1, 2], est: ['hours'] }],
};
assert.deepEqual([...confirmedStops(data)], [1, 2]);
assert.throws(() => confirmedStops({ ...data, sources: [] }), /licence/);
assert.throws(() => confirmedStops({ ...data, sources: [...data.sources, {}] }), /licence/);

const grid = markerGrid([[-160001, 0]]);
assert(grid.near(-15999, 0));
assert(!grid.near(-15940, 0));
grid.add([0, -1]);
assert(grid.near(0, 59.8));
assert(!grid.near(0, 59.9));

const tiles = new Map();
for (const f of readdirSync('public/korea').filter(f => /^bs_-?\d+_-?\d+\.json$/.test(f))) {
  tiles.set(f.slice(3, -5), read('public/korea/' + f));
}
const root = 'data/bus/routes';
assert.deepEqual([...localMarkers(root, tiles, new Set())], [], 'no uncovered confirmed stops');

// Remove one local marker per source. The completion must recreate exactly
// those records, matching the full passenger tile rather than a nearby name.
const samples = [
  ['chungcheong/sejong', 'SJB293064353'],
  ['gangwon/pyeongchang', 'PC4260006'],
  ['gyeongnam/miryang', 'MY1049'],
  ['gyeongnam/yangsan', 'YS4482'],
];
const expected = [];
for (const [source, code] of samples) {
  const city = read(root + '/' + source + '.json');
  const [, name, lat, lon] = city.stops.find(row => row[0] === code);
  const [x, z] = xz(lon, lat), p = placeStop(x, z);
  const rows = tiles.get(Math.floor(x / 16000) + '_' + Math.floor(z / 16000));
  const index = rows.findIndex(r => r[0] === Math.round(p.x * 10) && r[1] === Math.round(p.z * 10) && r[4] === name);
  assert(index >= 0, name);
  const [row] = rows.splice(index, 1);
  assert.deepEqual(row.slice(5), ['', '']);
  const tile = Math.floor(p.x / 8000) + '_' + Math.floor(p.z / 8000);
  const { s, r } = read('public/bus/' + source.split('/')[0] + '/t_' + tile + '.json');
  const j = s.findIndex(stop => stop.slice(0, 5).every((v, k) => v === row[k])); // a sixth value is the district for fares
  assert(j >= 0 && r.some(route => route[10].some(part => part.slice(2).includes(j))), name);
  expected.push({ source, x, z, row });
}
assert.deepEqual([...localMarkers(root, tiles, new Set())], expected);
console.log('Verified local stop coverage, licence, tile seams and passenger calls');
