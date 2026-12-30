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
import { loadBoundaries } from '../scripts/regional-relay/geography.mjs';
import { districts } from '../scripts/regional-relay/districts.mjs';
import { scenes, SCENE_BASE, readWalkSite } from '../public/journey/district-walk-sites.js';
import { walkRows } from '../public/journey/district-walk-data.js';
import { loadWalks } from '../public/journey/district-walk-core.js';
import { provinces } from '../public/journey/heritage-directory-core.js';

const rows = walkRows(), cities = CITY_DATA.cities, first = firstCourses();
const packed = readFileSync(new URL('../public/journey/district-walk-data.js', import.meta.url));
assert.ok(gzipSync(packed).length <= 4096);
assert.equal(new Set(rows.map(r => r[0])).size, rows.length);
assert.equal(first.size, 153);
assert.deepEqual(new Set(rows.map(r => r[0])), new Set(first.keys()));

// Each supplemental photo location must match a published point and
// its municipal boundary. A nearby county across the water won't do.
const root = new URL('../', import.meta.url);
const json = file => JSON.parse(readFileSync(new URL('data/' + file + '.json', root)));
const { fileURLToPath } = await import('node:url');
const lookup = loadBoundaries(fileURLToPath(root), districts(json('gov/korea-sigungu-2025').rows));
const { park, museum } = json('places/portal-leisure').groups;
const published = new Set([park, museum, json('places/portal-attractions')]
  .flatMap(source => source.rows.map(row => JSON.stringify(row.slice(0,3)))));
const codes = { gg:'경기', gw:'강원', jn:'전남', gb:'경북' };
assert.equal(new Set(scenes.map(s=>s[0])).size, 12);
for (const [i, [district,name,lat,lon]] of scenes.entries()) {
  assert.ok(published.has(JSON.stringify([name,lat,lon])), name);
  const area = lookup({lat,lon});
  assert.equal(codes[area.region] + ' ' + area.name, district);
  const ref = (SCENE_BASE + i) * 3 + 2;
  assert.ok(rows.find(r=>r[0]===district).slice(2).includes(ref));
  assert.equal(readWalkSite('wrong district',ref,{}),null);
}
assert.equal(readWalkSite(scenes[0][0], (SCENE_BASE + scenes.length)*3+2, {}), null);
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
