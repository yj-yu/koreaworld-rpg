import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { districtRows } from '../public/journey/district-tour-data.js';
import { MIN_STOPS, MAX_STOPS, TOUR_KM, loopLen } from '../public/journey/tour-core.js';
import { candidates, cities, original, metres, earth } from '../scripts/journey/district-tour-sources.mjs';
import { chooseLoop, dryLeg } from '../scripts/journey/district-tour-loop.mjs';
import { landSampler } from '../scripts/journey/tree-register.mjs';

const read = file => readFileSync(new URL('../public/' + file, import.meta.url));
const dict = JSON.parse(read('i18n/en.json'));
assert.ok(gzipSync(read('journey/district-tour-data.js')).length <= 12500);
const rows = districtRows(), land = landSampler();
const districts = candidates(() => {});
const visited = new Set(), coordinates = new Set(), activities = new Set();
const provinceCounts = {};
let total = 0, compact = 0;
assert.equal(rows.length, cities.length, 'every provincial city without an existing tour');
assert.notEqual(rows[0], districtRows()[0], 'caller can release or mutate a row');

function permutations(items) {
  if (items.length <= 1) return [items];
  return items.flatMap((item, index) =>
    permutations(items.filter((_, i) => index !== i)).map(tail => [item, ...tail]));
}

for (const [id, ...stops] of rows) {
  assert(!original.has(id), 'overlaps original tour ' + id);
  assert(!visited.has(id), 'duplicate tour ' + id);
  visited.add(id);
  const district = districts.get(id);
  assert.ok(district, id);
  const province = id.split(' ')[0];
  provinceCounts[province] = (provinceCounts[province] || 0) + 1;
  assert.ok(stops.length >= MIN_STOPS && stops.length <= MAX_STOPS);
  assert.equal(new Set(stops.map(row => row[0])).size, stops.length);
  assert.ok(new Set(stops.map(row => row[1])).size >= 2, id);
  const projected = stops.map(([name, kind, lat, lon]) => {
    assert.ok(['l', 'p', 'tree', 'h', 'f'].includes(kind));
    const match = district.sites.find(s =>
      s.name === name && s.kind === kind && s.lat === lat && s.lon === lon);
    assert.ok(match, id + ' ' + name);
    activities.add(match.source);
    assert.ok(dict[name] && !/[가-힣]/.test(dict[name]), name);
    const key = [lat, lon].join(',');
    assert(!coordinates.has(key), 'duplicate stop ' + name);
    coordinates.add(key);
    assert.ok(land(match.x, match.z), name);
    assert.ok(metres(district.center, match) <= TOUR_KM * 1000, name);
    assert.ok(earth(district.center, match) <= TOUR_KM * 1000, name);
    return match;
  });
  for (const [i, a] of projected.entries()) {
    assert.ok(projected[0].d <= a.d, id + ' starts at nearest point');
    for (const b of projected.slice(i + 1)) {
      assert.ok(metres(a, b) >= 300 && earth(a, b) >= 300 && earth(b, a) >= 300, id);
    }
    const next = projected[(i + 1) % stops.length];
    assert.ok(dryLeg(a, next, land) && dryLeg(next, a, land), id + ' wet leg ' + a.name);
  }
  const length = loopLen(projected);
  if (id === '전남 신안군') {
    assert.ok(projected.every(stop => stop.name.includes('암태도')));
    assert.ok(projected.some(stop => dryLeg(district.center, stop, land)), 'island disconnected from city');
  }
  const best = Math.min(...permutations(projected.slice(1)).map(rest => loopLen([projected[0], ...rest])));
  assert.ok(Math.abs(length - best) < 1e-6, id + ' not shortest');
  if (length <= 12000) compact++;
  total += projected.length;
}
assert.equal(Object.keys(provinceCounts).length, 9);
assert.ok(compact >= 120 && total >= 440);
assert.deepEqual([...activities].sort(), ['album', 'bus', 'discovery', 'heritage', 'market', 'rail', 'terminal', 'tree', 'view']);
assert.ok(visited.has('경북 울릉군') && visited.has('경남 창원시'));

// A dry island triangle is still invalid when there is no land connection
// to the municipality. A narrow diagonal strip of water must not be skipped.
const center = { x: 0, z: 0 }, barrier = x => x < 120 || x >= 160;
const island = [[450, 0], [450, 420], [920, 240]].map(([x, z], i) => ({
  name: String(i), kind: i ? 'l' : 'tree', x, z, lat: 36 - z / 110950, lon: 128 + x / 88000,
  d: Math.hypot(x, z), source: 'discovery',
}));
assert.ok(!dryLeg({ x: 0, z: 1 }, { x: 300, z: 297 }, barrier));
assert.ok(!dryLeg(center, { x: 80, z: 80 }, (x, z) => x !== 60 || z !== 20));
const sample = { center, anchors: [center], sites: island };
assert.equal(chooseLoop(sample, barrier, assert.fail).linked, 0);
assert.equal(chooseLoop(sample, () => true, assert.fail).stops.length, 3);
console.log({ total, compact, added: rows.length, provinceCounts,
  skipped: cities.filter(c => !visited.has(c.id)).map(c => c.id) });
