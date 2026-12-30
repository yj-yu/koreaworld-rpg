import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadAreas } from '../scripts/regional-services/areas.mjs';
import { xz, O } from '../scripts/lib/korea-cells.mjs';
import { detectSeoulDistrictStrict, setSeoulDistricts, setSeoulDistrictBoundaries } from '../src/districts.js';
import { createDongs } from '../public/app-ext/kr-dongs.js';
import { newsProvince } from '../public/news/news.js';

const json = name => JSON.parse(readFileSync(new URL('../' + name, import.meta.url)));
const KR = json('public/data/news/korea.json'), PU = json('public/data/news/pulse.json');
const kd = createDongs(json('public/data/kr-dong-points.json'));
const rings = json('public/data/seoul-district-boundaries.json');
setSeoulDistricts(Object.keys(rings).map(name => ({ name })));
setSeoulDistrictBoundaries(rings);
const G = {
  areaAt(x, z) {
    const lat = O.lat - z / O.kz, lon = O.lon + x / O.kx;
    return detectSeoulDistrictStrict(lat, lon) ? { sido: '서울' } : kd.at(lat, lon);
  },
};
const check = areaAt => newsProvince({ areaAt }, KR.sido, 0, 0, '강원');
assert.equal(check(undefined), '강원');
assert.equal(check(() => null), '강원');
assert.equal(check(() => ({ sido: '기타' })), '강원');
assert.equal(check(() => ({ sido: '경북' })), '경북');
for (const [dong, distance] of [['중앙동', 500], ['하동읍', 1600], ['다압면', 1600], [undefined, 1600]]) {
  const area = { sido: '경북', dong };
  const calls = [];
  assert.equal(check((x, z) => { calls.push([x, z]); return area; }), '경북');
  const points = [[0, 0], [-distance, 0], [distance, 0], [0, -distance], [0, distance]];
  assert.deepEqual(calls, points);
  for (const [dx, dz] of points) {
    assert.equal(check((x, z) => x === dx && z === dz ? null : area), '강원');
    assert.equal(check((x, z) => x === dx && z === dz ? { sido: '충북', dong } : area), '강원');
  }
}

// Compare actual non-Seoul directory coordinates with the offline SGIS polygons.
// The province names in the game separate 광주 wards from 전남 counties.
const areas = loadAreas();
const refs = [...KR.reg, ...PU.gus.map(g => ['서울', g.n, g.la, g.lo])]
  .map(([sd, , lat, lon]) => [sd, ...xz(lon, lat)]);
const groups = json('data/places/portal-regions.json').groups;
function audit(directories) {
  let count = 0, before = 0, after = 0, newlyWrong = 0;
  const better = new Set(), counties = new Set();
  for (const { rows } of directories) {
    for (const [, lat, lon] of rows) {
      assert.ok(lat > 32 && lat < 39 && lon > 124 && lon < 132, 'directory coordinates in degrees');
      const [x, z] = xz(lon, lat);
      const area = areas.names[areas.at(x, z)];
      if (!area) continue;
      const [province, district] = area === '세종시' ? ['세종', '세종시'] : area.split(' ');
      const answer = province === '전남광주' ? district.endsWith('구') ? '광주' : '전남' : province;
      let nearest, distance = Infinity;
      for (const [sd, px, pz] of refs) {
        const d = Math.hypot(px - x, pz - z);
        if (d < distance) { distance = d; nearest = sd; }
      }
      const reader = newsProvince(G, KR.sido, x, z, nearest);
      count++;
      if (answer !== nearest) before++;
      if (answer !== reader) after++;
      if (answer === nearest && reader !== answer) newlyWrong++;
      if (answer !== nearest && reader === answer) {
        better.add(province + ' ' + district);
        if (district.endsWith('군')) counties.add(province + ' ' + district);
      }
    }
  }
  console.log({ count, before, after, newlyWrong, improved: better.size, counties: counties.size });
  assert.ok(count > 2000);
  assert.ok(after * 5 <= before, 'substantial reduction in wrong provinces');
  assert.equal(newlyWrong, 0, 'no new mismatches in the current snapshots');
  assert.ok(counties.size > 10);
}
audit([groups.traditional, groups.village]);
audit([groups.library, groups.touristinfo, groups.forest]);
audit([json('data/places/koies-schools.json')]);

// Independent sources with different location distributions, including river crossings.
audit([
  json('data/places/portal-attractions.json'), json('data/places/regional-fishing.json'),
  json('data/places/regional-restrooms.json'),
]);

const bikes = json('data/amenities/regional-bicycles.json');
assert.deepEqual(bikes.fields.slice(0, 2), ['latE6', 'lonE6']);
audit(Object.values(bikes.groups).map(group => ({
  rows: group.rows.map(([lat, lon]) => [null, lat / 1e6, lon / 1e6]),
})));
