// Exercise real municipal tile boundaries on a small deterministic road graph.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { joinTiles } from '../public/traffic-ext/bus-net.js';
import { createBusService, layRoute } from '../public/traffic-ext/bus-service.js';

const tile = (area, key, id) => {
  const t = JSON.parse(readFileSync(new URL('../public/bus/' + area + '/t_' + key + '.json', import.meta.url)));
  t.r = t.r.filter(r => r[0] === id);
  assert.equal(t.r.length, 1, id);
  return t;
};
const id = 'miryang:가곡';
const south = tile('gyeongnam', '19_29', id);
const north = tile('gyeongnam', '19_28', id);
const southOnly = joinTiles([south]).get(id);
const complete = joinTiles([north, south]).get(id);
assert.deepEqual(complete.stops.slice(-3).map(s => s.name), ['가곡주공아파트', '멍에실종점', '멍에실입구']);
const edges = complete.stops.map((s, i) => ({ u: i, v: i + 1, L: 100 }));
const place = r => layRoute(r, s => [edges[s.i], 40], () => []);
const calls = passes => passes.map(p => p.calls.map(c => c.i));
assert.deepEqual(calls(place(southOnly)), [[1, 2, 3], [44, 45, 46, 47], [49]],
  'the 424 m shortcut must not bypass the missing 1.7 km terminal detour');
assert.deepEqual(calls(place(complete)).at(-1).slice(-3), [47, 48, 49]);
assert.deepEqual(calls(place(joinTiles([south, north]).get(id))), calls(place(complete)),
  'late tile responses must be sorted by the original stop sequence');

// A road snap failure is not missing timetable data. Keep the existing
// tolerance when the ordered calls are loaded but a road is inaccessible.
assert.deepEqual(calls(layRoute(complete, s => s.i === 48 ? null : [edges[s.i], 40], () => []))
  .at(-1).slice(-2), [47, 49]);

// A terminal used twice must not collapse to a singleton when its
// intervening station is on another tile.
const jinbu = 'pyeongchang:42601014';
const terminal = tile('gangwon', '17_-1', jinbu);
const station = tile('gangwon', '17_-2', jinbu);
const snap = s => [edges[s.i % 2], 40];
const split = tiles => calls(layRoute(joinTiles(tiles).get(jinbu), snap, () => []));
assert.deepEqual(split([terminal]), [[0], [2]]);
assert.deepEqual(split([terminal, station]), [[0, 1, 2]]);

// The route planner, next-stop list and forced exit reason must agree.
// Snap the two visible stops to short roads with a connecting edge.
const [a, b] = southOnly.stops.slice(-2);
const points = [a, b].flatMap(s => [[s.x - 40, s.z - 4], [s.x + 40, s.z - 4]]);
const nodes = points.map(([x, z], i) => [x, 0, z, [i]]);
const roads = points.map(([x, z], id) => {
  const v = (id + 1) % points.length, [x1, z1] = points[v];
  const L = Math.hypot(x1 - x, z1 - z), dx = (x1 - x) / L, dz = (z1 - z) / L;
  return { id, u: id, v, L, c: 1, w: 8, pts: [x, z, x1, z1], cumLen: [0, L],
    mx: (x + x1) / 2, mz: (z + z1) / 2, dx0: dx, dx1: dx, dz0: dz, dz1: dz };
});
const edgeBuckets = new Map([[a, 0], [b, 2]].map(([s, i]) =>
  [Math.floor(s.x / 250) * 100003 + Math.floor(s.z / 250), [i]]));
const service = createBusService({
  origin: { lat: 37.5665, lon: 126.978, kx: 88237, kz: 110950 },
  get: async url => url === 'bus/gyeongnam/index.json' ? ['19_29'] : url === 'bus/gyeongnam/t_19_29.json' ? south : null
});
for (let i = 0; i < 2; i++) { service.load(a.x, a.z); await new Promise(resolve => setImmediate(resolve)); }
const { routes } = service.plan({ edges: roads, nodes, edgeBuckets }, 0, roads.length, a.x, a.z, 1000);
assert.deepEqual(calls(routes), [[1], [47], [49]]);
assert.deepEqual(routes.slice(-2).map(r => r.end), [2, 1]);
service.tick({ x: a.x, z: a.z, hour: (590 + a.d / 480) / 60, dt: 0, fleet: [], days: [1, 2, 3], real: true });
const bus = { spawnN: 0, active: true };
const placeBus = service.start(bus, true);
bus.edge = placeBus.e;
bus.motion = [placeBus.s];
bus.spawnN++;
assert.equal(service.last(bus), 2);
assert.deepEqual(service.ahead(bus), [], 'no skipped-stop advice across absent tiles');
console.log('[PASS] municipal routes separate incomplete tiles and reconnect after loading');
