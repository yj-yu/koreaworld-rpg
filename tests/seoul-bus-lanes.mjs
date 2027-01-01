// Run this file directly to include the Seoul survey and all map roads.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { readPacks } from '../scripts/lib/regional-packs.mjs';
import { nodeRoads } from '../src/korea-stream.js';
import { buildRoadGraph, hashSeed, turnOf } from '../src/traffic/road-graph.js';
import { laneCount, laneOffset } from '../src/traffic/lanes.js';
import { createQueues } from '../public/traffic-ext/regional.js';
import { createAutopilot } from '../public/traffic-ext/autopilot.js';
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
const { mapRoads: roads, origin, mapOW, mapW } = JSON.parse(read('public/chunks/manifest.json'));
const stored = JSON.parse(read('public/data/bus-lane-roads.json'));
assert.ok(matchingBusLanes(roads, stored, mapOW, mapW) === stored.v);
// lazy-entry appends unindexed tunnel roads and traffic connections.
const extras = JSON.parse(read('public/data/tunnel-roads.json')).concat(
  ...['road-links', 'side-roads', 'turn-links'].map(id => JSON.parse(read('public/data/' + id + '.json')).roads));
const extended = roads.concat(extras), extendedOW = mapOW + '0'.repeat(extras.length);
assert.ok(extended.length > roads.length);
assert.equal(matchingBusLanes(extended, stored, extendedOW, mapW), stored.v);
assert.equal(matchingBusLanes(extended, stored, extendedOW, mapW)[roads.length], undefined);
assert.equal(matchingBusLanes(roads.slice(1), stored, mapOW.slice(1), mapW), null);
assert.equal(matchingBusLanes([extras[0], ...extended], stored, '0' + extendedOW, mapW), null);
// Regional indices start at zero again. A multi-lane road by Janganmun
// can share its index with a Seoul median bus lane. Check both load orders.
const packs = readPacks(fileURLToPath(new URL('../public/korea/', import.meta.url)), [0, 1]);
const local = packs.get('6,61').roads.map(({ c, w10, fl, pts }) => ({ c, w: w10 / 10, flags: fl, pts }));
const ways = (await nodeRoads(local)).filter(r => r.c <= 4)
  .map(({ c, w, flags, pts }) => ({ c, w, f: flags, o: flags >> 1 & 1, bridge: !!(flags & 1), pts }));
const fetch0 = globalThis.fetch;
try {
  globalThis.fetch = async () => ({ ok: true, json: async () => stored });
  const auto = createAutopilot({ busLanes: data => matchingBusLanes(extended, data, extendedOW, mapW) });
  await new Promise(setImmediate);
  let twin;
  for (const batch of [ways, ways.toReversed()]) {
    const graph = { nodes: [], edges: [], lights: [], edgeBuckets: new Map() };
    createQueues({ graph, buildRoadGraph, hashSeed, turnOf, laneCount, laneOffset })
      .attach(batch, origin, null, new Set(), [], [], [], []);
    twin ||= graph.edges.find(e => laneCount(e) > 1 && (stored.v[e.ri] & 1));
    assert.ok(graph.edges.every(e => e.kr && !auto.busOf(e)), 'Suwon inherited Seoul bus lanes');
  }
  assert.ok(twin && (auto.busOf({ ri: twin.ri }) & 1), 'Seoul median lane remains active');
} finally {
  globalThis.fetch = fetch0;
}

const sample = spread(roads, 128);
const directions = spread([...mapOW], 128).join('');
const widths = spread(roads.map((_, i) => mapW[i]), 128);
const baseline = busLaneRoads(sample, data, directions, widths).v;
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
// Reversing geometry and its one-way bit together preserves physical travel.
const reversed = directions.replace(/[12]/g, d => d === '1' ? '2' : '1');
const undirected = busLaneRoads(sample, data, undefined, widths).v;
for (const transform of [reverse, r => subdivide(r, .1), r => subdivide(r, .5)]) {
  const transformed = sample.map(transform);
  assert.ok(busLaneRoads(transformed, data, undefined, widths).v === undirected);
  assert.ok(busLaneRoads(transformed, data, transform === reverse ? reversed : directions, widths).v === baseline);
}
for (let i = 0; i < sample.length; i++) {
  if (undirected[i] === baseline[i]) continue;
  assert.ok(directions[i] !== '0' && undirected[i] - baseline[i] === 2, 'only one-way kerb flags may drop');
}

// A line 4 m left of an eastbound road is on the right going west.
// Its own drawing order must not matter. A two-way road keeps the match.
const curb = Uint8Array.of(6, 2, 0, 7, 100, 0);
const back = Uint8Array.of(6, 2, 100, 7, 99, 0);
for (const stripe of [curb, back]) {
  const triple = [straight, straight, straight], flags = busLaneRoads(triple, stripe, '120');
  assert.equal(flags.v, '022');
  assert.equal(matchingBusLanes(triple, flags, '120'), '022');
  assert.equal(matchingBusLanes(triple, flags, '210'), null);
}
// Keep the median, ambiguous offsets and mixed evidence.
assert.deepEqual(measure([0, 0, 100, 0], 5, 0, 1), { ...hit, curb: 0 });
assert.deepEqual(measure([0, 0, 100, 0], 5, 0, -1), hit);
const mixed = busLaneCoverage([{ code: 6, pts: [0, -4, 45, -4] }, { code: 6, pts: [55, 3, 100, 3] }]);
assert.equal(mixed([0, 0, 100, 0], 5, 0, 1).curb, 97);
assert.ok(measure([0, -1.5, 100, -1.5], 5, 0, 1).curb > 0);
assert.equal(measure([0, -1.49, 100, -1.49], 5, 0, 1).curb, 0);

// Jongno eastbound. The road class suggests 18 m. Both near chunks
// carry the same 7.5 m one-way ribbon. The median survey is farther
// left and covers less than 40% at the actual carriageway width.
{
  const i = roads.findIndex(r => r[2] === 1771 && r[3] === -465 && r.at(-2) === 2113 && r.at(-1) === -490);
  assert.equal(mapOW[i], '1');
  assert.equal(mapW[i], 7.5);
  assert.equal(busLaneRoads([roads[i]], data, mapOW[i]).v, '1');
  assert.equal(busLaneRoads([roads[i]], data, mapOW[i], [mapW[i]]).v, '0');
  assert.equal(stored.v[i], '0');
  assert.equal(matchingBusLanes(roads, stored, mapOW, { ...mapW, [i]: 7.6 }), null);
}

// At these two partial medians a class-wide match reaches the
// carriageway itself. A width override must not erase that evidence.
{
  const coverage = busLaneCoverage(decodeBusLanes(data));
  for (const [x,z] of [[-310,758],[-5621,7761]]) {
    const i = roads.findIndex((r,j) => r[2] === x && r[3] === z && mapOW[j] === '1');
    const road = roads[i], width = mapW[i];
    const { median, total } = coverage(road, width / 2 + 4, 2);
    assert.ok(!enoughLane(median, total, .4));
    assert.ok(coverage(road, width / 2, 2).median > 0);
    assert.ok(busLaneRoads([road], data, mapOW[i], [width]).v[0] & 1);
    assert.ok(stored.v[i] & 1);
  }
  // Direct contact alone does not qualify a short stripe.
  const short = Uint8Array.of(3, 2, 0, 0, 40, 0);
  assert.equal(busLaneRoads([[1,18,0,0,100,0]], short, '1', [7.5]).v, '0');
}

// Both westbound links matched only the left side, one via an end disc.
for (const [x, z] of [[-4263, 9123], [13331, 3274]]) {
  const i = roads.findIndex((r, j) => r[2] === x && r[3] === z && mapOW[j] === '1');
  assert.ok(i >= 0);
  assert.ok(busLaneRoads([roads[i]], data).v[0] & 2);
  assert.equal(busLaneRoads([roads[i]], data, mapOW[i]).v[0] & 2, 0);
  assert.equal(stored.v[i] & 2, 0);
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
