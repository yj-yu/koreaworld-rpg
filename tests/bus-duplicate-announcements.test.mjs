import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setImmediate as settle } from 'node:timers/promises';
import test from 'node:test';
import { nextStops, dropState } from '../public/journey/bus-ride-core.js';
import { joinTiles } from '../public/traffic-ext/bus-net.js';
import { createBusService, distinctRegionalCalls } from '../public/traffic-ext/bus-service.js';

const id = 'hampyeong:49';
const tile = JSON.parse(readFileSync(new URL('../public/bus/jeolla/t_-5_32.json', import.meta.url)));
tile.r = tile.r.filter(row => row[0] === id);
const route = joinTiles([tile]).get(id);
const [first, second] = route.stops;

test('Hampyeong 49 serves two 문암 stops in succession', () => {
  assert.deepEqual([first, second].map(s => [s.i, s.name]), [[49, '문암'], [50, '문암']]);
  assert.equal(Math.round(Math.hypot(first.x - second.x, first.z - second.z)), 428);
  assert.equal(distinctRegionalCalls(route, first, second), true);
  assert.equal(distinctRegionalCalls(route, second, first), false);
});

test('distance is measured between platforms, independent of a detour by road', () => {
  const a = { ...first, x: 0, z: 0 };
  const b = { ...second, x: 60, z: -80 };
  assert.ok(distinctRegionalCalls(route, a, b));
  for (const changes of [{ x: 59.999 }, { x: 0, z: 0 }, { z: NaN }, { x: Infinity }]) {
    assert.equal(distinctRegionalCalls(route, a, { ...b, ...changes }), false);
  }
});

test('the exception requires a real consecutive municipal call on the same side of the turn', () => {
  for (const changes of [
    { coach: true }, { id: 'seoul:49' }, { id: '49' }, { kind: 'highway' }, { kind: 'airport' },
    { kind: 'intercity' }, { turn: first.i }, { turn: second.i },
  ]) assert.equal(distinctRegionalCalls({ ...route, ...changes }, first, second), false);
  for (const changes of [{ via: 1 }, { i: first.i + 2 }, { name: '만연' }]) {
    assert.equal(distinctRegionalCalls(route, first, { ...second, ...changes }), false);
  }
  assert.equal(distinctRegionalCalls(route, { ...first, via: 1 }, second), false);
  for (const name of ['공공시설', '', ' ']) {
    assert.equal(distinctRegionalCalls(route, { ...first, name }, { ...second, name }), false);
  }
});

// Short directed roads aligned with the surveyed boarding positions, with
// a link between each pair. Only the stop roads are indexed for snapping.
function graph(stops) {
  const points = stops.flatMap(s => [-40, 40].map(n => [s.x + n * s.tx, s.z + n * s.tz]));
  const nodes = points.map(([x, z], i) => [x, 0, z, [i]]);
  const edges = points.map(([x, z], id) => {
    const v = (id + 1) % points.length, [x1, z1] = points[v];
    const L = Math.hypot(x1 - x, z1 - z), dx = (x1 - x) / L, dz = (z1 - z) / L;
    return { id, u: id, v, L, c: 1, w: 8, pts: [x, z, x1, z1], cumLen: [0, L],
      mx: (x + x1) / 2, mz: (z + z1) / 2, dx0: dx, dx1: dx, dz0: dz, dz1: dz };
  });
  const edgeBuckets = new Map(stops.map((s, i) =>
    [Math.floor(s.x / 250) * 100003 + Math.floor(s.z / 250), [2 * i]]));
  return { nodes, edges, edgeBuckets };
}

async function launch(t, region, key, tile, route, linked) {
  const first = route.stops[0];
  const { x, z } = first;
  const service = createBusService({
    origin: { lat: 37.5665, lon: 126.978, kx: 88237, kz: 110950 },
    get: async url => url === 'bus/' + region + '/index.json' ? [key] :
      url === 'bus/' + region + '/t_' + key + '.json' ? tile : null
  });
  t.after(() => service.dispose());
  service.load(x, z);
  await settle();
  const roads = graph(route.stops.slice(0, linked));
  const { routes } = service.plan(roads, 0, roads.edges.length, x, z, 600);
  const [pass] = routes;
  assert.deepEqual(pass.calls.map(c => c.i), route.stops.slice(0, linked).map(s => s.i));
  const hour = (route.wd[0] + first.d / (pass.v * 60)) / 60;
  service.tick({ x, z, hour, dt: 0, fleet: [], days: [1, 2, 3], real: true });
  const bus = { spawnN: 0, active: true };
  assert.ok(service.start(bus, true));
  bus.spawnN++;
  const [call] = pass.calls;
  bus.kri = call.k;
  bus.edge = pass.seq[call.k];
  bus.motion = [call.a - pass.arc[call.k] - 15];
  return { service, bus };
}

for (const linked of [1, 2]) test('ahead includes 문암 twice with ' +
  (linked === 1 ? 'only the first road mapped' : 'both roads mapped'), async t => {
  const { service, bus } = await launch(t, 'jeolla', '-5_32', tile, route, linked);
  const upcoming = service.ahead(bus);
  assert.equal(service.ahead(bus), upcoming, 'same-frame reads reuse the list');
  assert.deepEqual(upcoming.slice(0, 3).map(s => s.name), ['문암', '문암', '만연']);
  assert.equal(upcoming[0].d, 15);
  assert.ok(upcoming[1].d > upcoming[0].d);
  bus.motion[0] += 15;
  assert.deepEqual(service.ahead(bus).slice(0, 2).map(s => s.name), ['문암', '만연']);
});

test('a suppressed platform in the middle of a loop does not hide later stops', async t => {
  const file = new URL('../public/bus/gangwon/t_9_-3.json', import.meta.url);
  const local = JSON.parse(readFileSync(file));
  const line = 'chuncheon:250053100';
  local.r = local.r.filter(r => r[0] === line);
  // Limit the fixture to the outward section, before the return to the
  // original road. The six successive 조양2리 records are unchanged.
  local.r[0][10][0].pop();
  const trip = joinTiles([local]).get(line);
  const { service, bus } = await launch(t, 'gangwon', '9_-3', local, trip, 1);
  const calls = service.ahead(bus).slice(1);
  const expected = trip.stops.filter(s => [38, 39, 40, 42, 43].includes(s.i));
  assert.equal(expected.length, 5);
  assert.deepEqual(calls, expected.map(s => ({
    name: '조양2리', d: Math.round(15 + s.d - trip.stops[0].d)
  })));
});


test('assisted exits offer both mapped Munam platforms but open only at the selected kerb', async t => {
  const { service, bus } = await launch(t, 'jeolla', '-5_32', tile, route, 2);
  const pass = service.passes[bus.krt];
  const ride = { seq: pass.seq, calls: pass.stop, ahead: service.ahead(bus),
    i: bus.kri, e: bus.edge, s: bus.motion[0], loop: pass.loop };
  const picks = nextStops(ride, 3, true);
  assert.deepEqual(picks.map(({ name, d }) => ({ name, d })), ride.ahead.slice(0, 2));
  const [near, far] = picks;
  assert.notEqual(near.edge, far.edge);
  assert.equal(near.name, far.name);
  const trip = { bus, spawn: bus.spawnN };
  bus.motion = [near.at, 0, 1];
  bus.doorAt = 1;
  ride.s = near.at;
  assert.equal(dropState(near, ride, trip, picks), 'open');
  assert.equal(dropState(far, ride, trip, picks), 'waiting');
  bus.edge = ride.e = far.edge;
  bus.motion[0] = ride.s = far.at;
  bus.motion[2] = 0;
  assert.equal(dropState(far, ride, trip, []), 'near');
  bus.motion[2] = 1;
  assert.equal(dropState(far, ride, trip, []), 'open');
  bus.spawnN++;
  assert.equal(dropState(far, ride, trip, []), 'lost');
});

test('an announcement cannot create a second assisted exit without matching road evidence', async t => {
  const { service, bus } = await launch(t, 'jeolla', '-5_32', tile, route, 2);
  const pass = service.passes[bus.krt];
  const ride = { seq: pass.seq, calls: pass.stop, ahead: service.ahead(bus),
    i: bus.kri, e: bus.edge, s: bus.motion[0], loop: pass.loop };
  const [first, second] = ride.ahead;
  const picks = overrides => nextStops({ ...ride, ...overrides }, 3, true).map(s => s.edge);
  for (const ahead of [undefined, [first], [second, first], [first, { ...second, d: second.d + 1 }]]) {
    assert.deepEqual(picks({ ahead }), [bus.edge]);
  }
  const last = pass.calls[1];
  for (const change of [{ via: 1 }, { i: last.i + 1 }, { k: last.k + 1 }]) {
    const calls = new Map(pass.stop).set(last.e, { ...last, ...change });
    assert.deepEqual(picks({ calls }), [bus.edge]);
  }
  assert.deepEqual(picks({ coach: true }), [bus.edge]);
  const missing = await launch(t, 'jeolla', '-5_32', tile, route, 1);
  const partial = missing.service.passes[missing.bus.krt];
  assert.deepEqual(picks({ seq: partial.seq, calls: partial.stop, e: missing.bus.edge,
    ahead: missing.service.ahead(missing.bus) }), [missing.bus.edge]);
});

test('Naju 610 lets the rider pick the later 문화예술회관 only with all three calls mapped', () => {
  const file = new URL('../public/bus/jeolla/t_-3_35.json', import.meta.url);
  const line = joinTiles([JSON.parse(readFileSync(file))]).get('naju:na46906102');
  const stops = line.stops.filter(s => s.i >= 41 && s.i <= 43);
  assert.deepEqual(stops.map(s => s.name), ['문화예술회관', '나주문화예술회관', '문화예술회관']);
  // Simulate distinct mapped edges. A tile that snaps two nearby stops
  // to one road must not get a third button from the announcement alone.
  const seq = stops.map((s, k) => ({
    sn: s.name, stopS: k ? 1 : 16, L: k < 2 ? stops[k + 1].d - s.d + (k ? 0 : 15) : 10
  }));
  const calls = new Map(seq.map((e, k) => [e, { e, k, i: stops[k].i }]));
  const ahead = stops.map(s => ({ name: s.name, d: Math.round(s.d - stops[0].d + 16) }));
  const ride = { e: seq[0], i: 0, s: 0, seq, loop: -1, calls, ahead };
  const picks = overrides => nextStops({ ...ride, ...overrides }, 3, true);
  const [first, middle, last] = seq;
  assert.deepEqual(picks().map(s => s.edge), seq);
  const trip = { spawn: 1, bus: { active: true, spawnN: 1, edge: first, doorAt: 1, motion: [first.stopS, 0, 1] } };
  const target = picks()[2];
  assert.equal(dropState(target, { ...ride, e: first, s: first.stopS }, trip, picks()), 'waiting');
  trip.bus.edge = last;
  trip.bus.motion[0] = last.stopS;
  assert.equal(dropState(target, { ...ride, e: last, s: 1 }, trip, []), 'open');
  const stale = [...ahead];
  stale[1] = { ...stale[1], d: stale[1].d + 1 };
  assert.deepEqual(picks({ ahead: stale }).map(s => s.edge), [first, middle]);
  const partial = new Map(calls);
  partial.delete(middle);
  assert.deepEqual(picks({ calls: partial }).map(s => s.edge), [first]);
});


test('assisted exit waits for the scheduled pass over a repeated platform road', () => {
  const bay = { L: 80, stopS: 25, sn: 'Village', kr: true };
  const loop = { L: 140 };
  const seq = [bay, loop, bay, loop, bay];
  const last = { e: bay, k: 4, i: 5 };
  const calls = new Map([[bay, { e: bay, k: 0, i: 2, nextVisit: last }]]);
  const ride = { seq, calls, i: 2, e: bay, s: 10, loop: -1 };
  const trip = { spawn: 1, bus: { active: true, spawnN: 1, edge: bay, motion: [10, 3, 0] } };
  const ahead = () => nextStops(ride, 3, true);
  const [target] = ahead();
  assert.equal(target.d, 235);
  assert.equal(dropState(target, ride, trip, ahead()), 'waiting');
  ride.s = 30;
  assert.equal(dropState(target, ride, trip, ahead()), 'waiting');
  ride.i = 4;
  ride.s = 25;
  trip.bus.motion = [25, 0, 1];
  trip.bus.doorAt = 1;
  assert.equal(dropState(target, ride, trip, ahead()), 'open');
  ride.s = 31;
  assert.deepEqual(ahead(), []);
  assert.equal(dropState(target, ride, trip, []), 'lost');
});

test('a skipped duplicate platform stays hidden when the road is used again', () => {
  const edge = sn => ({ L: 100, sn, stopS: 20, kr: true });
  const [a, b, c, d] = ['문암','문암','학교','시장'].map(edge);
  const seq = [a, b, c, b, d];
  const ride = { seq, e: a, i: 0, s: 0, loop: -1, calls: new Set(seq) };
  const rows = nextStops(ride, 3, true);
  assert.deepEqual(rows.map(s => s.edge), [a, c, d]);
  assert.deepEqual(rows, nextStops(ride, 5, true));
  assert.deepEqual(nextStops(ride, 3), rows.map(({name, d}) => ({ name, d })));
});


test('an earlier pass through the second Munam road must not consume its exit', async t => {
  const { service, bus } = await launch(t, 'jeolla', '-5_32', tile, route, 2);
  const pass = service.passes[bus.krt];
  const [first, last] = pass.calls;
  // Model an approach along the second platform road before the two
  // scheduled calls. Keep the surveyed stops and their order unchanged.
  const edge = last.e;
  pass.seq.unshift(edge);
  pass.arc = [0, ...pass.arc.map(d => d + edge.L)];
  for (const call of pass.calls) {
    call.k++;
    call.a += edge.L;
  }
  bus.kri = 0;
  bus.edge = edge;
  bus.motion = [edge.stopS - 15, 0, 0];
  const trip = { bus, spawn: bus.spawnN };
  const snapshot = () => ({ seq: pass.seq, calls: pass.stop, ahead: service.ahead(bus),
    i: bus.kri, e: bus.edge, s: bus.motion[0], loop: pass.loop });
  assert.equal(service.calls(bus, edge), false);
  const ride = snapshot();
  const picks = nextStops(ride, 3, true);
  assert.deepEqual(picks.map(({ name, d }) => ({ name, d })), ride.ahead.slice(0, 2));
  assert.equal(picks[0].edge, first.e);
  const target = picks[1];
  assert.equal(target.edge, edge);
  const state = () => {
    const rd = snapshot();
    return dropState(target, rd, trip, nextStops(rd, 3, true));
  };
  bus.motion[0] = edge.stopS + 5;
  assert.equal(state(), 'waiting');
  bus.kri = last.k;
  bus.motion = [edge.stopS, 0, 1];
  bus.doorAt = 1;
  assert.equal(service.calls(bus, edge), true);
  assert.equal(state(), 'open');
});
