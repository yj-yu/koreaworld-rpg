// Run with node tests/regional-civic-libraries.mjs. Count village gate
// locations, not people, enrolments or actual walking distances.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { decodeVillages } from '../public/countryside/village-format.js';
import { coverage, decodeTile, groupOf, mayContain, nearest, nearestAny, tilesAround } from '../public/lib/civic-kr-core.js';
import { RULES } from '../public/npc/civic-work-core.js';
import { points, project, tiles } from '../scripts/lib/civic-kr-tiles.mjs';
import { korea } from '../scripts/lib/korea-cells.mjs';
import { sameDistrict } from '../scripts/lib/public-libraries.mjs';
import { loadAreas } from '../scripts/regional-services/areas.mjs';

const json = f => JSON.parse(readFileSync(f, 'utf8'));
const root = 'public/data/civic-kr/';
const { origin, chunks } = json('public/chunks/manifest.json');
const outside = (x, z) => !chunks[Math.floor(x / 500) + ',' + Math.floor(z / 500)];
const old = points(json('data/gov/overture-korea-services.json').rows, origin,
  (x, z, lat, lon) => korea(lon, lat) && outside(x, z)).filter(p => p.kind === 'library');
const areas = loadAreas();
const source = json('data/places/portal-regions.json').groups.library;
const classified = json('data/places/public-libraries.json');
assert.equal(classified.classification, '공공도서관');
assert.equal(classified.url, source.url);
assert.equal(classified.license, source.license);

// Independently project the classified source rows. No fuzzy name join:
// libraries with the same name in two districts can be unrelated.
const candidates = [];
for (const [row, province, district, date] of classified.rows) {
  assert.ok(date >= '2025-01-01');
  const [name, lat, lon] = source.rows[row];
  if (/폐관|휴관|사립|군부대|병영|교도소|교회|성당|아파트|출입제한/.test(name)) continue;
  const [x, z] = project(origin, lat, lon);
  const id = areas.at(x, z);
  if (!outside(x, z) || !id || !sameDistrict(areas.names[id], province, district)) continue;
  if (old.some(p => Math.hypot(x - p.x, z - p.z) <= 500)) continue;
  candidates.push({ kind: 'library', x, z });
}
const additions = [];
for (const p of candidates.sort((a, b) => a.x - b.x || a.z - b.z)) {
  if (!additions.some(q => Math.hypot(p.x - q.x, p.z - q.z) < 30)) additions.push(p);
}
assert.ok(additions.length > 0);
const index = json(root + 'index.json');
for (const field of ['url', 'license', 'minimumDate', 'classification']) {
  assert.equal(index.librarySupplement[field], classified[field], field);
}
assert.equal(index.librarySupplement.added, additions.length);
assert.equal(index.librarySupplement.gapMetres, 500);
const masks = coverage(readFileSync(root + 'coverage.bin'));
const expected = tiles(old.concat(additions));
const prior = tiles(old);
const after = new Map(), before = new Map();
for (const key of Object.keys(index.tiles)) {
  const entry = json(root + 't_' + key + '.json');
  assert.deepEqual(entry.library, expected.get(key)?.library, key + ' library order and positions');
  expected.delete(key);
  const decoded = decodeTile(key, entry);
  after.set(key, decoded);
  // Keep all other kinds identical so school updates cannot be counted
  // as benefits of adding libraries to senior community work choices.
  before.set(key, { ...decoded, library: decodeTile(key, prior.get(key)).library });
}
assert.equal(expected.size, 0, 'missing tiles with public libraries');

const senior = RULES.find(r => r.id === 'senior');
assert.ok(senior.kinds.includes('library'));
const group = groupOf(['library']);
assert.ok(group >= 0 && group === groupOf(senior.kinds));
function counts() {
  return { reachableBefore: 0, newlyReachable: 0, closer: 0 };
}
function compare(totals, previous, current) {
  if (previous) {
    totals.reachableBefore++;
    assert.ok(current && current.d <= previous.d);
    if (current.d < previous.d) totals.closer++;
  } else if (current) totals.newlyReachable++;
}
const nearby = counts(), local = counts(), work = counts();
const country = 'public/data/country/';
let gates = 0;
for (const key of json(country + 'index.json').tiles) {
  const [gx, gz] = key.split('_').map(Number);
  for (const { gate: { x, z } } of decodeVillages(gx, gz, readFileSync(country + 'v_' + key + '.bin'))) {
    gates++;
    for (const radius of [5000, senior.max]) {
      const keys = tilesAround(x, z, radius);
      const oldRows = keys.map(k => before.get(k));
      const rows = keys.map(k => after.get(k));
      const filtered = keys.filter(k => mayContain(masks, k, group, x, z, radius)).map(k => after.get(k));
      const library = nearest(filtered, 'library', x, z, radius);
      assert.deepEqual(library, nearest(rows, 'library', x, z, radius));
      compare(radius === 5000 ? nearby : local, nearest(oldRows, 'library', x, z, radius), library);
      if (radius === senior.max) {
        const site = nearestAny(filtered, senior.kinds, x, z, radius);
        assert.deepEqual(site, nearestAny(rows, senior.kinds, x, z, radius));
        compare(work, nearestAny(oldRows, senior.kinds, x, z, radius), site);
      }
    }
  }
}
assert.ok(gates > 0 && nearby.newlyReachable > 0 && nearby.closer > 0);
assert.ok(local.newlyReachable + local.closer > 0);
assert.ok(work.newlyReachable > 0 && work.closer > 0);
console.log('[PASS] Village library access', {
  gates, additions: additions.length, districts: new Set(additions.map(p => areas.at(p.x, p.z))).size,
  within5km: nearby, seniorRadius: senior.max, localLibraries: local, seniorWorkSites: work
});
