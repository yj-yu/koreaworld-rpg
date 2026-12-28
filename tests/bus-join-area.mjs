// Compare the planner's packed preselection with an unrestricted join.
// Run with node tests/bus-join-area.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { regionsNear } from '../public/traffic-ext/bases.js';
import { joinTiles, joinCoach, TILE } from '../public/traffic-ext/bus-net.js';

const read = path => JSON.parse(readFileSync(new URL('../public/' + path, import.meta.url)));
const { origin } = read('chunks/manifest.json');
const ix = read('bus/coach/index.json');
const places = [
  ['Pyeongchang', 37.3705, 128.3905], ['Gwangju', 35.1468, 126.9195],
  ['Daejeon', 36.3504, 127.3845], ['Seomyeon', 35.1578, 129.0597],
  ['Daegu', 35.8714, 128.6014], ['Jeju', 33.4996, 126.5312],
  ['Gangnam', 37.4979, 127.0276],
];
let decoded = 0, kept = 0;
function compare(where, join, area) {
  const all = join();
  const local = [];
  let outside;
  for (const [id, r] of all) {
    decoded += r.stops.length;
    if (r.stops.some(s => Math.abs(s.x - area.x) < area.reach && Math.abs(s.z - area.z) < area.reach)) {
      local.push([id, r]);
      kept += r.stops.length;
    } else outside ??= id;
  }
  // Map equality alone would not check insertion order. It decides which
  // coaches with identical via points can claim a limited slot.
  assert.deepEqual([...join(area)], local, where);
  if (outside) {
    const expected = [...all].filter(([id, r]) => id === outside || r.stops.some(s =>
      Math.abs(s.x - area.x) < area.reach && Math.abs(s.z - area.z) < area.reach));
    assert.deepEqual([...join({ ...area, ride: outside })], expected, where + ' aboard');
    assert.deepEqual([...join({ ride: outside })], [[outside, all.get(outside)]], where + ' new rider');
  }
  return local.length;
}

for (const [where, lat, lon] of places) {
  const x = (lon - origin.lon) * origin.kx, z = (origin.lat - lat) * origin.kz;
  const regions = regionsNear(x, z, origin).map(r => r.id);
  if (where === 'Gangnam') regions.push('seoul');
  const local = [], coaches = [];
  for (const id of [...regions, 'coach']) {
    const coach = id === 'coach', keys = coach ? ix.t : read('bus/' + id + '/index.json');
    for (const key of keys) {
      const [gx, gz] = key.split('_').map(Number);
      // Aboard a bus, the service loads tiles intersecting a 9 km square radius.
      if (Math.abs((gx + .5) * TILE - x) > 9000 + TILE / 2 ||
          Math.abs((gz + .5) * TILE - z) > 9000 + TILE / 2) continue;
      (coach ? coaches : local).push(read('bus/' + id + '/t_' + key + '.json'));
    }
  }
  const area = { x, z, reach: 1500 };
  assert(compare(where, a => joinTiles(local, a), area) > 0, where);
  compare(where, a => joinCoach(ix, coaches, a), area);
}
assert(kept > 0 && kept < decoded);
console.log('Bus route stops decoded in seven windows', { decoded, kept });

// The first fragment outside the view must still provide the neighbour
// before the first visible stop. On the exact boundary, a stop is excluded.
const row = (id, parts) => [id, id, 0, 'start', 'end', 0, 0, [10, 10, 1], 0, 0, parts];
const tiles = [
  { s: [[-100, 0, 1, 1, 'edge']], r: [row('a', [[0, 0, 0]]), row('b', [[0, 0, 0]])] },
  { s: [[99, 0, 1, 1, 'here']], r: [row('c', [[0, 0, 0]]), row('a', [[1, 2, 0]])] },
];
const edge = joinTiles(tiles, { x: 0, z: 0, reach: 10 });
assert.deepEqual([...edge.keys()], ['a', 'c']);
assert.deepEqual(edge.get('a').stops.map(s => s.name), ['edge', 'here']);
