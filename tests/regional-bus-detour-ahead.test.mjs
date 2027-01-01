import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setImmediate as settle } from 'node:timers/promises';
import test from 'node:test';
import { joinTiles } from '../public/traffic-ext/bus-net.js';
import { createBusService } from '../public/traffic-ext/bus-service.js';

const tile = JSON.parse(readFileSync(new URL('../public/bus/jeolla/t_-5_32.json', import.meta.url)));
tile.r = tile.r.filter(row => row[0] === 'hampyeong:49');
const route = joinTiles([tile]).get('hampyeong:49');

// Only the first 문암 platform has a mapped road. A pair of side streets
// leads back to it, leaving all subsequent stops to the route fallback.
async function detour(t) {
  const { x, z, tx, tz, d } = route.stops[0];
  const nodes = [[-40, 0], [40, 0], [0, 120]].map(([u, v], i) =>
    [x + tx * u - tz * v, 0, z + tz * u + tx * v, [i]]);
  const edges = nodes.map(([x0, , z0], u) => {
    const v = (u + 1) % nodes.length, [x1, , z1] = nodes[v];
    const L = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / L, dz = (z1 - z0) / L;
    return { id: u, u, v, L, c: 1, w: 8, pts: [x0, z0, x1, z1], cumLen: [0, L],
      mx: (x0 + x1) / 2, mz: (z0 + z1) / 2, dx0: dx, dx1: dx, dz0: dz, dz1: dz };
  });
  const edgeBuckets = new Map([[Math.floor(x / 250) * 100003 + Math.floor(z / 250), [0]]]);
  const service = createBusService({
    origin: { lat: 37.5665, lon: 126.978, kx: 88237, kz: 110950 },
    get: async url => url === 'bus/jeolla/index.json' ? ['-5_32'] :
      url === 'bus/jeolla/t_-5_32.json' ? tile : null
  });
  t.after(() => service.dispose());
  service.load(x, z);
  await settle();
  const [pass] = service.plan({ nodes, edges, edgeBuckets }, 0, edges.length, x, z, 600).routes;
  const hour = (route.wd[0] + d / (pass.v * 60)) / 60;
  service.tick({ x, z, hour, dt: 0, fleet: [], days: [1, 2, 3], real: true });
  const bus = { spawnN: 0, active: true, edge: edges[1], motion: [7] };
  assert.ok(service.start(bus, true));
  bus.spawnN++;
  return { service, bus, edges, pass };
}

test('off-route calls survive WebViews without Array.findLast', async t => {
  const { service, bus, pass } = await detour(t);
  Object.defineProperty(pass.r.stops, 'findLast', { value: undefined });
  const upcoming = service.ahead(bus);
  assert.deepEqual(upcoming.slice(0, 2).map(s => s.name), ['문암', '만연']);
  assert.equal(upcoming[0].d, Math.round(route.stops[1].d - route.stops[0].d));
});

test('rejoining 문암 counts only the remaining side streets and the stop offset', async t => {
  const { service, bus, edges, pass } = await detour(t);
  assert.equal(service.back(bus, bus.edge), edges[2]);
  const offset = pass.calls[0].at;
  const upcoming = service.ahead(bus);
  assert.deepEqual(upcoming.slice(0, 3).map(s => s.name), ['문암', '문암', '만연']);
  assert.equal(upcoming[0].d, Math.round(edges[1].L + edges[2].L + offset - 7));
  assert.equal(service.ahead(bus), upcoming);
  bus.edge = edges[2];
  bus.motion[0] = 11;
  assert.equal(service.ahead(bus)[0].d, Math.round(edges[2].L + offset - 11));
  bus.edge = edges[0];
  bus.motion[0] = offset - 2;
  assert.deepEqual(service.ahead(bus).slice(0, 2).map(s => s.name), ['문암', '만연']);
});


test('Hampyeong 49 keeps detour announcements ordered across re-entry and the next service day', async t => {
  const { service, bus, edges, pass } = await detour(t);
  const check = label => {
    const rows = service.ahead(bus);
    assert.ok(rows?.length, label + ': announcements remain available');
    assert.ok(rows.every(row => Number.isFinite(row.d) && row.d > 0), label + ': distances are finite');
    assert.deepEqual(rows.map(row => row.d), rows.map(row => row.d).sort((a, b) => a - b), label + ': distances never move backwards');
    return rows;
  };

  const first = check('mapped entry');
  assert.equal(first[0].name, '문암');
  assert.equal(service.back(bus, bus.edge), edges[2]);
  bus.edge = edges[2];
  bus.motion[0] = 11;
  const rejoined = check('side-street re-entry');
  assert.equal(rejoined[0].name, '문암');
  assert.ok(rejoined[0].d < first[0].d + edges[2].L);

  // Move the run clock over midnight without rebuilding the route. The next
  // service day must keep the same remaining-distance invariant.
  const run = service.run(bus);
  const before = run.d;
  run.d += 1440;
  bus.edge = edges[0];
  bus.motion[0] = Math.max(0, pass.calls[0].at - 2);
  check('next service day');
  assert.equal(run.d, before + 1440);

  // A stale vehicle instance may not reuse a cached announcement or award a
  // second boarding after its lifecycle has ended.
  bus.spawnN++;
  assert.equal(service.ahead(bus), null);
  assert.equal(service.run(bus), null);
});
