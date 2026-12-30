// The rule that gives a game road outside Seoul the limit of an OpenStreetMap way (scripts/lib/regional-speed/match.mjs),
// the reading of maxspeed values (parse.mjs) and the reduced copy kept in the repository (snapshot.mjs).
// Run: node tests/regional-speed-match.mjs
import assert from 'node:assert/strict';
import { parseLimit, parseWay, LIMITS } from '../scripts/lib/regional-speed/parse.mjs';
import { segmentGrid, postedAt, roadUnder, waySamples, reach, within, kindOf, STEP } from '../scripts/lib/regional-speed/match.mjs';
import { encodeSnapshot, decodeSnapshot } from '../scripts/lib/regional-speed/snapshot.mjs';
import { BOXES, boxFile } from '../scripts/lib/regional-speed/boxes.mjs';

// 1. maxspeed values: plain km/h a Korean sign carries, nothing guessed from the rest
for (const [text, kmh] of [['50', 50], [' 30 ', 30], ['80 km/h', 80], ['60kph', 60], ['110', 110], ['20', 20]]) assert.equal(parseLimit(text), kmh, text);
for (const text of ['', undefined, 'none', 'signals', 'KR:urban', '30 mph', '55', '5', '120', '50;30', '-50', '50.5', 'walk']) assert.equal(parseLimit(text), 0, String(text));
assert.deepEqual([...LIMITS], [20, 30, 40, 50, 60, 70, 80, 90, 100, 110]);
const xz = (lon, lat) => [lon * 1000, -lat * 1000], geometry = [{ lat: 0, lon: 0 }, { lat: 0, lon: .2 }];
assert.deepEqual(parseWay({ type: 'way', id: 7, geometry, tags: { highway: 'trunk', maxspeed: '80' } }, xz), { id: 7, kmh: 80, kind: 1, pts: [0, -0, 200, -0] });
for (const tags of [{ highway: 'service', maxspeed: '30' }, { highway: 'footway', maxspeed: '30' }, { highway: 'construction', maxspeed: '50' },
  { highway: 'primary' }, { highway: 'primary', maxspeed: 'none' }, { highway: 'residential', maxspeed: '30', area: 'yes' }])
  assert.equal(parseWay({ type: 'way', id: 1, geometry, tags }, xz), null, JSON.stringify(tags));
assert.equal(parseWay({ type: 'node', id: 1, tags: { highway: 'primary', maxspeed: '50' } }, xz), null);
assert.equal(parseWay({ type: 'way', id: 1, geometry: [{ lat: 0, lon: 0 }], tags: { highway: 'primary', maxspeed: '50' } }, xz), null, 'one point is no road');
assert.deepEqual(['motorway', 'motorway_link', 'trunk', 'trunk_link', 'primary', 'residential'].map(kindOf), [0, 3, 1, 1, 2, 2]);
console.log('[PASS] 1. maxspeed values and ways read');

// 2. the geometric rule
assert.deepEqual([4, 8, 20, 40].map(reach), [9, 9, 15, 18], 'reach grows with the road width, 18 m at most');
const ways = [
  { kmh: 50, kind: 2, pts: [0, 0, 400, 0] },          // an arterial along x
  { kmh: 30, kind: 2, pts: [200, -200, 200, 200] },   // a street crossing it
  { kmh: 100, kind: 0, pts: [0, 12, 400, 12] },       // a motorway viaduct beside the arterial
  { kmh: 80, kind: 1, pts: [0, 300, 400, 300] },      // a trunk road bypass
];
const grid = segmentGrid(ways), at = (x, z, ux, uz, c, w) => postedAt(grid, x, z, ux, uz, c, w);
assert.equal(at(100, 3, 1, 0, 2, 12), 50, 'a parallel road 3 m off the OSM line');
assert.equal(at(100, 3, -1, 0, 2, 12), 50, 'driven the other way: the same limit');
assert.equal(at(200, 4, 1, 0, 2, 12), 50, 'at the crossing the crossing street does not count');
assert.equal(at(200, 100, 0, 1, 3, 6), 30, 'the crossing street takes its own');
assert.equal(at(100, 3, Math.SQRT1_2, Math.SQRT1_2, 2, 12), 0, 'a road at 45 degrees matches neither');
assert.equal(at(100, 3, Math.cos(.4), Math.sin(.4), 2, 12), 50, '23 degrees off still runs the same way');
assert.equal(at(100, 60, 1, 0, 2, 12), 0, 'nothing within reach');
assert.equal(at(100, -9.5, 1, 0, 3, 6), 0, 'a narrow street 9.5 m away is out of its 9 m reach');
assert.equal(at(100, -9.5, 1, 0, 1, 30), 50, 'a wide road reaches 18 m');
assert.equal(at(100, 8, 1, 0, 2, 12), 50, 'under the viaduct a city road never takes the motorway limit, though that line is nearer');
assert.equal(at(100, 8, 1, 0, 0, 20), 100, 'the expressway takes the motorway limit, not the street below');
assert.equal(at(100, 300, 1, 0, 1, 20), 80, 'a national road reads the trunk road');
assert.equal(at(100, 300, 1, 0, 0, 20), 80, 'so does a game expressway (motor roads are tagged trunk)');
assert.equal(at(100, 302, 1, 0, 4, 5), 0, 'a back street beside the bypass does not take 80');
assert.equal(at(100, 302, 1, 0, 3, 7), 0, 'nor a narrow class 3 road');
assert.equal(at(100, 304, 1, 0, 3, 12), 80, 'a wide class 3 road that lies on the trunk road is that road');
assert.equal(at(100, 307, 1, 0, 3, 12), 0, 'but not one 7 m beside it');
// The last cell of a negative block and the first of the next block
// must retain both equidistant ways in source order across a block seam.
const seam = segmentGrid([
  { kmh: 30, kind: 2, pts: [-500, -244, 500, -244] },
  { kmh: 60, kind: 2, pts: [500, -236, -500, -236] },
  { kmh: 40, kind: 2, pts: [-240, -240, -240, -239.9] }
]);
for (const x of [-241, -240, -1, 0, 239, 240]) {
  for (const z of [-241, -240]) assert.deepEqual([...seam.at(x, z)], [0, 1]);
  assert.equal(postedAt(seam, x, -240, 1, 0, 2, 12), 30);
}
assert.equal(seam.at(0, -120), undefined, 'empty cell inside an occupied block');
assert.equal(segmentGrid([]).at(0, 0), undefined);

const ramp = segmentGrid([{ kmh: 40, kind: 3, pts: [0, 0, 200, 0] }]);
assert.equal(postedAt(ramp, 100, 2, 1, 0, 1, 6), 40, 'a narrow class 1 road on a ramp is the ramp');
assert.equal(postedAt(ramp, 100, 5, 1, 0, 1, 6), 0, 'a road 5 m beside the ramp is not');
assert.equal(postedAt(ramp, 100, 2, 1, 0, 1, 20), 0, 'nor is a wide arterial');
assert.deepEqual([within(3, 6, 2, 60), within(3, 6, 2, 70), within(4, 12, 1, 50), within(0, 20, 2, 50), within(2, 20, 0, 100)], [9, 0, 0, 0, 0]);
const roads = [{ c: 2, w: 12, pts: [0, 0, 400, 0] }], under = segmentGrid(roads);
assert.equal(roadUnder(under, roads, 100, 10, 1, 0, 2, 50), true); assert.equal(roadUnder(under, roads, 100, 10, 1, 0, 0, 100), false); assert.equal(roadUnder(under, roads, 100, 12, 1, 0, 2, 50), false);
console.log('[PASS] 2. nearest parallel way of a fitting kind within reach');

// 3. samples along a game road: no more than 50 m apart, half a spacing in from the ends, each standing for its share of the length
assert.equal(STEP, 50);
assert.deepEqual(waySamples([0, 0, 100, 0]).map(s => [s[0], s[4]]), [[25, 50], [75, 50]]);
assert.deepEqual(waySamples([0, 0, 30, 0]).map(s => s[0]), [15]);
const bent = waySamples([0, 0, 60, 0, 60, 60]);
assert.equal(bent.length, 3); assert.deepEqual(bent[2].slice(0, 4), [60, 40, 0, 1], 'direction of the piece the sample is on');
assert.ok(Math.abs(bent.reduce((s, p) => s + p[4], 0) - 120) < 1e-9, 'the shares add up to the length');
assert.deepEqual(waySamples([5, 5, 5, 5]), [], 'no length, no sample');
console.log('[PASS] 3. samples along a road');

// 4. the snapshot keeps limit, kind and the line to the metre
const snap = decodeSnapshot(encodeSnapshot([{ id: 1, kmh: 80, kind: 1, pts: [-120000.4, 250000.6, -119990.2, 250010.1, -119990.4, 250010.3] }, { id: 2, kmh: 30, kind: 2, pts: [3, 4, 3.2, 4.1] }]));
assert.deepEqual(snap, [{ kmh: 80, kind: 1, pts: [-120000, 250001, -119990, 250010] }], 'whole metres, repeated points and a way of one point dropped');
assert.throws(() => decodeSnapshot(Buffer.from('nope')));
console.log('[PASS] 4. snapshot round trip');

// 5. the fetch boxes: one degree each, no box twice, the mainland and the islands covered
assert.equal(new Set(BOXES.map(boxFile)).size, BOXES.length);
for (const [lat, lon, name] of [[33.5, 126.53, 'Jeju'], [35.18, 129.08, 'Busan'], [37.75, 128.88, 'Gangneung'], [34.81, 126.39, 'Mokpo'], [37.48, 130.9, 'Ulleung'], [37.96, 124.7, 'Baengnyeong'], [38.2, 128.59, 'Sokcho'], [36.35, 127.38, 'Daejeon']])
  assert.ok(BOXES.some(([s, w, n, e]) => lat >= s && lat < n && lon >= w && lon < e && n - s === 1 && e - w === 1), name);
console.log('[PASS] 5. fetch boxes');
