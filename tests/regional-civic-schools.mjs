import { decodeVillages } from '../public/countryside/village-format.js';
// Independent check of the published civic school tiles against the two snapshots.
// Run from the repo root with node tests/regional-civic-schools.mjs.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { points, tiles, project } from '../scripts/lib/civic-kr-tiles.mjs';
import { libraryGaps } from '../scripts/lib/civic-kr-libraries.mjs';
import { schoolGaps } from '../scripts/lib/civic-kr-schools.mjs';
import { korea } from '../scripts/lib/korea-cells.mjs';
import { loadAreas } from '../scripts/regional-services/areas.mjs';
import {
  coverage, decodeTile, GROUPS, mayContain, nearest, nearestAny, TILE, tilesAround
} from '../public/lib/civic-kr-core.js';
import { held, nearestOf, nearestOfAny } from '../public/lib/civic-kr.js';
import { RULES } from '../public/npc/civic-work-core.js';

// Across the tile boundary at x = 0, the first eligible point is
// 1501 m from the legacy school. Drop rounded duplicates and keep
// campuses exactly 30 m apart, even when another service shares the site.
const base = [{ kind: 'school', x: -1500, z: 0 }, { kind: 'library', x: 1, z: 0 }];
const samples = [31, 30.4, 1.3, 0.6, 0.4, -1, 100].map(x => ({ x, z: 0 }));
const allowed = (x, z) => x !== 100 && z === 0;
const want = [1, 31].map(x => ({ kind: 'school', x, z: 0 }));
assert.deepEqual(schoolGaps(base, samples, allowed), want);
assert.deepEqual(schoolGaps(base, [...samples].reverse(), allowed), want);
assert.throws(() => schoolGaps(base, [{ x: NaN, z: 0 }]), /Invalid school position/);
// No same-tile shortcut: the diagonal distance is exactly 1500 m.
assert.deepEqual(schoolGaps([{ kind: 'school', x: -900, z: -1200 }],
  [{ x: 0, z: 0 }], allowed), []);
const prior = [{ kind: 'school', x: -300, z: -400 }];
const boundary = [31, 30, 1, 0].map(x => ({ x, z: 0 }));
assert.deepEqual(schoolGaps(prior, boundary, allowed, 500), want);
assert.deepEqual(schoolGaps(prior, boundary.reverse(), allowed, 500), want);

const read = f => JSON.parse(readFileSync(f, 'utf8'));
const dir = 'public/data/civic-kr/';
const { origin, chunks } = read('public/chunks/manifest.json');
const outside = (x, z) => !chunks[Math.floor(x / 500) + ',' + Math.floor(z / 500)];
const old = points(read('data/gov/overture-korea-services.json').rows, origin,
  (x, z, lat, lon) => korea(lon, lat) && outside(x, z));
const legacy = tiles(old);
const before = new Map([...legacy].map(([key, tile]) => [key, decodeTile(key, tile)]));
const schools = read('data/places/koies-schools.json');
const areas = loadAreas();

// Use the game's actual radius lookup across tile edges, independently of
// the offline spatial index. The radius applies to old coverage only.
function near(map, x, z, radius = 1500) {
  return nearest(tilesAround(x, z, radius).map(key => map.get(key)), 'school', x, z, radius);
}
const campuses = schools.rows.map(([, lat, lon]) => project(origin, lat, lon))
  .sort(([x, z], [a, b]) => x - a || z - b);
const added = [], districts = new Set(), provinces = new Set();
let gaps = 0;
for (const [x, z] of campuses) {
  const id = areas.at(x, z);
  if (!id || !outside(x, z) || near(before, x, z)) continue;
  gaps++;
  if (added.some(p => Math.hypot(p.x - x, p.z - z) < 30)) continue;
  added.push({ kind: 'school', x, z });
  districts.add(id);
  provinces.add(areas.names[id].split(' ')[0]);
}

// One exact membership set per group, in world units. Check the centre of
// each square so a point exactly on an edge cannot activate its neighbour.
const cell = TILE / 4;
const square = (x, z) => Math.floor(x / cell) + ',' + Math.floor(z / cell);
const occupied = (rows, group) =>
  new Set(rows.filter(p => group.includes(p.kind)).map(p => square(p.x, p.z)));
const previousPoints = old.concat(added);
const priorTiles = new Map([...tiles(previousPoints)].map(([key, tile]) => [key, decodeTile(key, tile)]));
const infill = [], served = new Set();
for (const [x, z] of campuses) {
  const id = areas.at(x, z);
  if (!id || !outside(x, z) || near(priorTiles, x, z, 500)) continue;
  if (infill.some(p => Math.hypot(p.x - x, p.z - z) < 30)) continue;
  infill.push({ kind: 'school', x, z });
  served.add(id);
}
assert.ok(infill.length >= 750 && served.size >= 180);
const merged = previousPoints.concat(infill, libraryGaps(old, areas, outside));
const sets = GROUPS.map(group => occupied(merged, group));
const schoolGroup = GROUPS.findIndex(g => g.includes('school'));
const gained = sets[schoolGroup].size - occupied(old, GROUPS[schoolGroup]).size;
const schoolOnly = occupied(merged, ['school']).size - occupied(old, ['school']).size;

assert.ok(added.length >= 700 && districts.size >= 170 && provinces.size >= 15,
  'expected broad coverage of underserved districts');
assert.ok(schoolOnly >= 450 && gained >= 400, 'new 4 km squares must be visible to the civic loader');

const index = read(dir + 'index.json');
const supplement = index.schoolSupplement;
assert.ok(supplement, 'missing KOIES attribution in civic index');
for (const field of ['source', 'url', 'date', 'license']) assert.equal(supplement[field], schools[field]);
assert.equal(supplement.added, added.length);
assert.equal(supplement.gapMetres, 1500);
assert.deepEqual(supplement.infill, { gapMetres: 500, added: infill.length });
const expected = tiles(merged);
assert.deepEqual(Object.keys(index.tiles).sort(), [...expected.keys()].sort());
const binary = readFileSync(dir + 'coverage.bin');
const masks = coverage(binary);
assert.equal(masks.n, expected.size);
assert.ok(binary.length < 4096);
const after = new Map();
for (const [key, tile] of expected) {
  const baked = read(dir + 't_' + key + '.json');
  // Require all old coordinates, including the order used to break nearest
  // point ties. No extra kinds, names, identifiers or per-school metadata.
  assert.deepEqual(baked, tile, key);
  const count = Object.values(baked).reduce((n, coords) => n + coords.length / 2, 0);
  assert.equal(index.tiles[key], count, key);
  after.set(key, decodeTile(key, baked));
  const [gx, gz] = key.split('_').map(Number);
  for (let i = 0; i < 16; i++) {
    const x = gx * TILE + (i % 4 + 0.5) * cell;
    const z = gz * TILE + (Math.floor(i / 4) + 0.5) * cell;
    for (const [group, set] of sets.entries()) {
      assert.equal(mayContain(masks, key, group, x, z, 0), set.has(square(x, z)),
        key + ' group ' + group + ' cell ' + i);
    }
  }
}
for (const [x, z] of campuses) {
  if (outside(x, z) && areas.at(x, z)) assert.ok(near(after, x, z, 500), 'unserved campus at ' + [x, z]);
}

// The production loader must find every added point through the binary
// filter. An immediate repeat cannot load a second copy of its tile.
const original = globalThis.fetch;
let lookups = 0, reads = 0;
let familyGaps = 0, seniorGaps = 0;
globalThis.fetch = async url => {
  const file = new URL(url).pathname.split('/').pop();
  if (file === 'coverage.bin') lookups++;
  else reads++;
  return new Response(readFileSync(dir + file));
};
try {
  for (const { x, z } of added.concat(infill)) {
    assert.deepEqual(await nearestOf('school', x, z, 0), { x, z, d: 0 });
    const first = reads;
    assert.deepEqual(await nearestOf('school', x, z, 0), { x, z, d: 0 });
    assert.equal(reads, first);
    assert.ok(held().length <= 9);
  }
  assert.ok(reads <= added.length + infill.length);
  // Probe the same radii as famout and civic-work at the added sites.
  // These are coverage samples, not counts of residents or enrolments.
  const { kinds, max } = RULES.find(r => r.id === 'senior');
  for (const { x, z } of added) {
    const near = tilesAround(x, z, 5000).map(key => before.get(key));
    if (!nearest(near, 'school', x, z, 5000)) familyGaps++;
    if (!nearestAny(near, kinds, x, z, max)) seniorGaps++;
    assert.deepEqual(await nearestOf('school', x, z, 5000), { x, z, d: 0 });
    assert.deepEqual(await nearestOfAny(kinds, x, z, max), { x, z, d: 0, kind: 'school' });
    assert.ok(held().length <= 9);
  }
  assert.ok(familyGaps > 0 && seniorGaps > 0);
  assert.equal(lookups, 1);
} finally {
  globalThis.fetch = original;
}
console.log('[PASS] KOIES', {
  gaps, additions: added.length, districts: districts.size, provinceGroups: provinces.size,
  infill: infill.length, infillDistricts: served.size,
  newSchoolSquares: schoolOnly, newGroupSquares: gained, newTiles: expected.size - legacy.size,
  familyGaps, seniorGaps, coverageBytes: binary.length
});

// Exercise actual village gates, including those on a different tile from
// their nearest school. Compare the fast lookup to an unfiltered scan.
function closestSchool(keys, table, x, z) {
  let result = null;
  for (const key of keys) {
    const a = table.get(key)?.school;
    if (!a) continue;
    for (let i = 0; i < a.length; i += 2) {
      const d = Math.hypot(a[i] - x, a[i + 1] - z);
      if (d <= (result?.d ?? 5000)) result = { x: a[i], z: a[i + 1], d };
    }
  }
  return result;
}

let gates = 0, connected = 0, closer = 0;
let newAccess = 0, shorter = 0, saved = 0;
const country = 'public/data/country/';
for (const key of read(country + 'index.json').tiles) {
  const [gx, gz] = key.split('_').map(Number);
  const villages = decodeVillages(gx, gz, readFileSync(country + 'v_' + key + '.bin'));
  for (const { gate: { x, z } } of villages) {
    const keys = tilesAround(x, z, 5000);
    const previous = closestSchool(keys, before, x, z);
    const current = closestSchool(keys, after, x, z);
    const priorSchool = closestSchool(keys, priorTiles, x, z);
    if (priorSchool) {
      assert.ok(current && current.d <= priorSchool.d);
      if (current.d < priorSchool.d) {
        shorter++;
        saved += priorSchool.d - current.d;
      }
    } else if (current) newAccess++;
    const relevant = keys.filter(k => mayContain(masks, k, schoolGroup, x, z, 5000));
    assert.deepEqual(nearest(relevant.map(k => after.get(k)), 'school', x, z, 5000), current);
    if (previous) {
      assert.ok(current && current.d <= previous.d);
      if (current.d < previous.d) closer++;
    } else if (current) connected++;
    gates++;
  }
}
assert.ok(connected > 0 && closer > 0);
assert.ok(shorter > 0);
console.log('[PASS] Village school access', { gates, connected, closer, newAccess, shorter,
  meanMetresSaved: Math.round(saved / shorter) });
