import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { toWorld } from '../scripts/heritage-kr/ground.mjs';
import { landSampler } from '../scripts/journey/tree-register.mjs';
import { dryLeg } from '../scripts/journey/district-tour-loop.mjs';
import { earth, metres } from '../scripts/journey/district-tour-sources.mjs';
import { firstCourses } from '../scripts/journey/district-walk-bake.mjs';
import { MIN_GAP, MAX_LEG, MAX_LOOP, MAX_RADIUS, restricted } from '../scripts/journey/district-walk-choose.mjs';
import { CITY_DATA } from '../public/journey/city-data.js';
import { walkRows } from '../public/journey/district-walk-data.js';
import { loadWalks } from '../public/journey/district-walk-core.js';
import { provinces } from '../public/journey/heritage-directory-core.js';

const rows = walkRows(), cities = CITY_DATA.cities, first = firstCourses();
const packed = readFileSync(new URL('../public/journey/district-walk-data.js', import.meta.url));
assert.ok(gzipSync(packed).length <= 4096);
assert.equal(new Set(rows.map(r => r[0])).size, rows.length);
assert.equal(first.size, 153);
assert.ok(rows.length >= 135, 'protect rural population coverage');
const land = landSampler(), visited = new Set(), kinds = new Set();
let short = 0, triples = 0, rural = 0;
const fetchData = async url => ({ ok: true, json: async () => JSON.parse(readFileSync(url)) });
for (const [province] of provinces) {
  const region = rows.filter(([id]) => id.startsWith(province + ' '));
  assert.ok(region.length, province);
  const walks = await loadWalks(region, cities, toWorld, { fetchData });
  assert.equal(walks.length, region.length);
  for (const { district, stops, len } of walks) {
    const city = cities.find(c => c.id === district);
    if (district.endsWith('군')) rural++;
    assert.ok(first.has(district));
    assert.ok(len <= MAX_LOOP);
    assert.ok(stops.length === 2 || stops.length === 3);
    if (len <= 6000) short++;
    if (stops.length === 3) triples++;
    assert.equal(new Set(stops.map(s => s.name)).size, stops.length);
    for (const [i, site] of stops.entries()) {
      const key = site.lat + '/' + site.lon;
      assert.ok(!visited.has(key), 'repeated site ' + site.name);
      visited.add(key);
      kinds.add(site.kind);
      assert.doesNotMatch(site.name, restricted);
      assert.ok(earth(city, site) <= MAX_RADIUS);
      assert.ok(land(site.x, site.z), site.name);
      assert.ok(first.get(district).every(s => site.name !== s.name && metres(site, s) >= MIN_GAP));
      const next = stops[(i + 1) % stops.length];
      for (const distance of [metres(site, next), earth(site, next)]) {
        assert.ok(distance >= MIN_GAP && distance <= MAX_LEG);
      }
      assert.ok(dryLeg(site, next, land), district + ' ' + site.name);
    }
  }
}
assert.ok(rural >= 65 && short >= 110 && triples >= 115);
assert.deepEqual([...kinds].sort(), ['h', 'p', 'tree']);
console.log('[PASS] hidden walks', { districts: rows.length, rural, short, triples, stops: visited.size });
