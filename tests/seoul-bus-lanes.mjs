// Run this file directly to include the Seoul survey and all map roads.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { busLaneCoverage, decodeBusLanes, enoughLane } from '../scripts/lib/seoul-bus-lanes.mjs';
import { busLaneRoads, roadSig } from '../scripts/lib/map-road-data.mjs';
import { wgs84ToLocal } from '../scripts/lib/ngii-hdmap.js';
import { matchingBusLanes } from '../src/traffic/bus-lanes.js';
import { sampled, spread } from './helpers/coverage.mjs';

const read = path => readFileSync(new URL('../' + path, import.meta.url));
const encoded = Uint8Array.of(3, 2, 0, 0, 58, 0);
const lines = decodeBusLanes(Uint8Array.of(...encoded, 6, 2, 57, 7, 64, 0));
assert.deepEqual(lines, [
  { code: 3, pts: [0, 0, 29, 0] },
  { code: 6, pts: [0, -4, 32, -4] },
]);
for (const bytes of [[], [1, 1, 0, 0], [10, 2, 0, 0, 0, 0], [3, 2, 0, 0, 58, 128],
  [2, 2, 255, 255, 255, 255, 255, 0, 0, 0], [2, 2, 192, 154, 12, 0, 0, 0]]) {
  assert.throws(() => decodeBusLanes(Uint8Array.from(bytes)), /bus lane/i);
}

// A 3-4-5 end cap. Merge duplicate lines before counting their length.
const measure = busLaneCoverage([...lines, ...lines, { code: 3, pts: [20, 0, 24, 0, 24, 0] }]);
const hit = { total: 100, median: 34, curb: 35 };
assert.deepEqual(measure([0, 0, 100, 0], 5), hit);
assert.deepEqual(measure([100, 0, 0, 0], 5), hit);
assert.deepEqual(measure([0, 0, 20, 0, 20, 0, 100, 0], 5), hit);
assert.deepEqual(measure([0, 0, 0, 50], 5), { total: 50, median: 0, curb: 0 });
assert.deepEqual(measure([-100, 0, 100, 0], 5), { total: 200, median: 39, curb: 38 });
assert.equal(measure([0, 5, 100, 5], 5).median, 29);
assert.equal(measure([0, 5.01, 100, 5.01], 5).median, 0);
assert.equal(measure([0, 0, 10, 5], 10).median, 0);
assert.throws(() => measure([0, 0, NaN, 0], 1), /segment/);
assert.throws(() => measure([0, 0, 10, 0], -1), /radius/);
const slant = busLaneCoverage([{ code: 3, pts: [-120, -50, 120, 50] }]);
assert.ok(Math.abs(slant([-100, 0, 100, 0], 5).median - 26) < 1e-9);
assert.equal(enoughLane(19.99, 35, .45, 20), false);
assert.equal(enoughLane(20, 44, .45, 20), true);
assert.equal(enoughLane(44.99, 100, .45, 20), false);
assert.equal(enoughLane(45, 100, .45, 20), true);
assert.equal(enoughLane(0, 0, .4), false);

// The old ten metre samples yielded 101 for the very same 36 m of overlap.
const straight = [1, 6, 0, 0, 100, 0], shifted = [1, 6, 0, 20, 100, 20];
const cuts = [straight, [1, 6, 0, 0, 34, 0, 100, 0], [1, 6, 0, 0, 64, 0, 100, 0]];
assert.equal(busLaneRoads(cuts, encoded).v, '000');
const edge = Uint8Array.of(3, 2, 0, 0, 66, 0);
assert.equal(busLaneRoads(cuts, edge).v, '111');
const pair = [straight, shifted], other = [shifted, straight], table = busLaneRoads(pair, edge);
assert.equal(roadSig(pair), roadSig(other));
assert.equal(matchingBusLanes(pair, table), '10');
assert.equal(matchingBusLanes(other, table), null);
assert.equal(matchingBusLanes([[1, 6, 0, 0, 100, .1], shifted], table), null);
assert.equal(matchingBusLanes(undefined, table), null);
for (const bad of [null, { ...table, order: undefined }, { ...table, n: '2' }, { ...table, n: 3 },
  { ...table, v: '1' }, { ...table, v: '14' }, { ...table, v: [1, 0] }]) {
  assert.equal(matchingBusLanes(pair, bad), null);
}

const data = read('data/roads/seoul-bus-lanes-oa22396.bin');
const roads = JSON.parse(read('public/chunks/manifest.json')).mapRoads;
const stored = JSON.parse(read('public/data/bus-lane-roads.json'));
assert.ok(matchingBusLanes(roads, stored) === stored.v);
// lazy-entry appends unindexed tunnel roads and traffic connections.
const extras = JSON.parse(read('public/data/tunnel-roads.json')).concat(
  ...['road-links', 'side-roads', 'turn-links'].map(id => JSON.parse(read('public/data/' + id + '.json')).roads));
const extended = roads.concat(extras);
assert.ok(extended.length > roads.length);
assert.equal(matchingBusLanes(extended, stored), stored.v);
assert.equal(matchingBusLanes(extended, stored)[roads.length], undefined);
assert.equal(matchingBusLanes(roads.slice(1), stored), null);
assert.equal(matchingBusLanes([extras[0], ...extended], stored), null);
const sample = spread(roads, 128);
const baseline = busLaneRoads(sample, data).v;
if (!sampled) assert.ok(baseline === stored.v, 'rebuild the bus lane table');
function subdivide(r, t) {
  const out = r.slice(0, 4);
  for (let i = 4; i < r.length; i += 2) {
    for (const j of [i, i + 1]) out.push(r[j - 2] + t * (r[j] - r[j - 2]));
    out.push(r[i], r[i + 1]);
  }
  return out;
}
const reverse = r => {
  const out = r.slice(0, 2);
  for (let i = r.length - 2; i >= 2; i -= 2) out.push(r[i], r[i + 1]);
  return out;
};
for (const transform of [reverse, r => subdivide(r, .1), r => subdivide(r, .5)]) {
  assert.ok(busLaneRoads(sample.map(transform), data).v === baseline, 'direction and redundant vertices');
}

// Match each simplified line to a different feature in the shared survey.
// The stream has metre coordinates and the survey has six decimal places.
// Allow half a metre per axis plus rounding, then 1 m for simplification.
if (!sampled) {
  const source = JSON.parse(gunzipSync(read('data/ngii/seoul-a058-bus-lanes-20260213.geojson.gz')));
  const bucket = (code, x, z) => [code, Math.floor(x), Math.floor(z)].join(',');
  const index = new Map();
  for (const { geometry, properties: p } of source.features) {
    assert.ok(['005', '017'].includes(p.A058_KND_C));
    const code = 2 * Number(p.A058_KND2_) + Number(p.A058_KND_C === '017');
    const path = geometry.coordinates.map(([lon, lat]) => {
      const [x, , z] = wgs84ToLocal(lat, lon);
      return [x, z];
    });
    const key = bucket(code, ...path[0]);
    if (!index.has(key)) index.set(key, new Set());
    index.get(key).add(path);
  }
  const lanes = decodeBusLanes(data);
  assert.equal(lanes.length, source.features.length);
  const tolerance = Math.hypot(.545, .556);
  for (const { code, pts } of lanes) {
    const [x, z] = pts;
    let match, group, best = Infinity;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const candidates = index.get(bucket(code, x + i, z + j));
      for (const line of candidates || []) {
        const d = Math.max(Math.hypot(x - line[0][0], z - line[0][1]),
          Math.hypot(pts.at(-2) - line.at(-1)[0], pts.at(-1) - line.at(-1)[1]));
        if (d < best) { best = d; match = line; group = candidates; }
      }
    }
    assert.ok(best <= tolerance, 'unmatched lane at ' + [code, x, z]);
    group.delete(match);
    for (let k = 0; k < pts.length; k += 2) {
      assert.ok(match.some(([a, b]) => Math.hypot(pts[k] - a, pts[k + 1] - b) <= tolerance), 'survey vertex');
    }
    for (const [a, b] of match) {
      let distance = Infinity;
      for (let k = 2; k < pts.length; k += 2) {
        const dx = pts[k] - pts[k - 2], dz = pts[k + 1] - pts[k - 1];
        const u = a - pts[k - 2], v = b - pts[k - 1];
        const t = Math.max(0, Math.min(1, (u * dx + v * dz) / (dx * dx + dz * dz || 1)));
        distance = Math.min(distance, Math.hypot(u - t * dx, v - t * dz));
      }
      assert.ok(distance <= 1 + tolerance, 'simplification exceeded tolerance');
    }
  }
  console.log('[PASS] matched ' + lanes.length + ' A058_L lines');
}
console.log('[PASS] bus lane coverage and road order, ' + sample.length + ' roads');
