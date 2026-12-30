import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createWalkIndex, platformX, platformZ, walkBetween } from '../public/app-ext/regional-transit/planner-walk.js';

function links(walk, from) {
  const calls = [];
  walk(from, (to, meters, minutes) => calls.push([to, meters, minutes]));
  return calls;
}

// Independent of the bucket layout. Equal arrival times in the planner
// depend on visiting rows, columns and then newest platforms first.
function compare(stops) {
  const walk = createWalkIndex(stops);
  const row = i => Math.floor(platformZ(stops[i]) / 180);
  const col = i => Math.floor(platformX(stops[i]) / 180);
  const ordered = stops.map((_, i) => i)
    .sort((i, j) => row(i) - row(j) || col(i) - col(j) || j - i);
  for (let from = 0; from < stops.length; from++) {
    const expected = [];
    for (const to of ordered) {
      if (to === from) continue;
      const path = walkBetween(stops[from], stops[to]);
      if (path) expected.push([to, path.meters, path.minutes]);
    }
    assert.deepEqual(links(walk, from), expected);
  }
}

compare([{ x: 0, z: 0 }, { x: -1, z: -1 }, { x: 1, z: 1 }, { x: -180, z: 0 },
  { x: 180, z: 0 }, { x: 180.001, z: 0 }, { x: 0, z: -180 }, { x: 0, z: 180 },
  { x: 0, z: 0 }, { x: 0, z: 70 }, { x: 0, z: 70.001 }, { x: 0, z: 140.001 }]);

// A dense grid exercises collisions, including neighbours mapping to the
// same chain. Use the extremes of the supported national projection too.
for (const [lat, lon] of [[32, 132], [39, 124]]) {
  compare(Array.from({ length: 289 }, (_, i) => ({
    lat: lat + (Math.floor(i / 17) - 8) / 1000,
    lon: lon + (i % 17 - 8) / 1000
  })));
}

// A one-based link to the final stop must not wrap to zero. The offline
// compiler passes every agency together, well beyond the 16-bit boundary.
for (const count of [65535, 65536, 132317]) {
  const stops = Array(count).fill({ x: 2000, z: 2000 });
  stops[0] = { x: 0, z: 0 };
  stops[65534] = { x: 1, z: 0 };
  stops[count - 1] = { x: 2, z: 0 };
  const walk = createWalkIndex(stops);
  const expected = [[count - 1, 2, 1]];
  if (count > 65535) expected.push([65534, 1, 1]);
  assert.deepEqual(links(walk, 0), expected);
  assert.deepEqual(links(walk, count - 1).at(-1), [0, 2, 1]);
}

// Check raw shelters and the worker projection with a real pack. Choose
// a small area with shifted stops to keep this quadratic oracle cheap.
const load = id => JSON.parse(readFileSync(new URL('../public/data/regional-transit/' + id + '.json', import.meta.url)));
// Both Duru High School shelters in Sejong are recorded in decimetres.
// The 16.8 m by 12.6 m crossing is exactly 21 m, not 22.
const sejong = load('kr-chungcheong-sejong').stops;
const [a, b] = ['sejong-SJB293064115', 'sejong-SJB293064116'].map(id => sejong.find(s => s.id === id));
const boundary = [a, b, { x: 22376.1, z: 116536.1 }, { x: 22387.3, z: 116574.5 },
  { x: 22387.3, z: 116574.50001 }];
assert.deepEqual(walkBetween(a, b), { meters: 21, minutes: 1 });
assert.deepEqual(walkBetween(a, boundary[2]), { meters: 140, minutes: 2 });
assert.deepEqual(walkBetween(a, boundary[3]), { meters: 180, minutes: 3 });
assert.equal(walkBetween(a, boundary[4]), null);
compare(boundary);
const positions = Float64Array.from(boundary.flatMap(s => [platformX(s), platformZ(s)]));
const worker = createWalkIndex({ length: boundary.length, positions });
assert.deepEqual(links(worker, 0), links(createWalkIndex(boundary), 0));

const { stops } = load('kr-jeolla-jinan');
assert.ok(stops.some(s => s.shelter));
compare(stops);
compare(stops.map(s => ({ x: platformX(s), z: platformZ(s) })));
console.log('PASS regional walk index order, distances, shelter shifts and national stop counts');
