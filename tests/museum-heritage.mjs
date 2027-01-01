import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { provinces } from '../public/journey/heritage-directory-core.js';
import { museumRows, sources } from '../public/journey/museum-directory-core.js';
import { exhibitionSites, exhibits } from '../public/journey/museum-heritage-core.js';

const project = (lat, lon) => [(lon - 126.978) * 88237.38064104556, (37.5665 - lat) * 110950];
const districts = new Set(), counties = new Set();
let covered = 0, rural = 0, total = 0, links = 0, types = 0, stamped = 0;
for (const [province,, file] of provinces) {
  const raw = readFileSync(file);
  assert.ok(raw.length < 48 * 1024 && gzipSync(raw).length < 30 * 1024);
  const page = JSON.parse(raw);
  const source = sources.find(([key]) => key === province)[2];
  const museums = museumRows(JSON.parse(readFileSync(source)), province, { x: 0, z: 0 }, project, s => s);
  for (const museum of museums) {
    total++;
    const sites = exhibitionSites(page, province, museum, project);
    const expected = [];
    for (const [id, area, name,, lat, lon] of page.rows) {
      if (area !== museum.area.name || name === museum.name) continue;
      const [x,z] = project(lat, lon);
      const d = Math.hypot(museum.x - x, museum.z - z);
      if (d > 200 && d <= 5000) expected.push([id,d]);
    }
    expected.sort((a,b) => a[1] - b[1] || a[0].localeCompare(b[0]));
    assert.deepEqual(sites.map(s => [s.id, s.distance]), expected);
    if (!sites.length) continue;
    const district = province + ' ' + museum.area.name;
    districts.add(district);
    if (district.endsWith('군')) {
      counties.add(district);
      rural++;
    }
    covered++;
    links += sites.length;
    types += exhibits(sites, '', false).length;
    stamped += sites.filter(row => row.stamp).length;
    for (const discovery of [false, true]) {
      const allowed = sites.filter(row => !discovery || row.stamp);
      const kinds = new Set(allowed.map(row => row.type));
      const all = exhibits(sites, '', discovery);
      assert.deepEqual(all, [...kinds].map(type => allowed.find(row => row.type === type)));
      for (const type of kinds) {
        assert.deepEqual(exhibits(sites, type, discovery), allowed.filter(row => row.type === type));
      }
    }
  }
}
assert.deepEqual([total, covered, rural, districts.size, counties.size, links, types, stamped],
  [647, 516, 155, 134, 67, 2662, 1662, 191]);
console.log({ covered, rural, districts: districts.size, counties: counties.size, links, types, stamped });

const museum = { name: '전시관', area: { name: '고성군' }, x: 0, z: 0 };
const sample = { v: 1, province: '경남', rows: [
  ['1234567890123', '고성군', '사찰', 'temple', 35, 128],
] };
const get = (data, metres = 1000) => exhibitionSites(data, '경남', museum, () => [metres, 0]);
assert.equal(get(sample, 200).length, 0);
assert.equal(get(sample, 5000).length, 1);
assert.equal(get(sample, 5000.01).length, 0);
assert.throws(() => get({ ...sample, province: '강원' }));
assert.throws(() => get({ ...sample, rows: [null] }));
assert.throws(() => get({ ...sample, rows: Array(601).fill(sample.rows[0]) }));

// Older WebViews still need to validate the site type against own keys only.
const { hasOwn } = Object;
try {
  Object.hasOwn = undefined;
  assert.equal(get(sample).length, 1);
  const inherited = [...sample.rows[0]];
  inherited[3] = 'constructor';
  assert.throws(() => get({ ...sample, rows: [inherited] }), /Invalid heritage record/);
} finally {
  Object.hasOwn = hasOwn;
}
