// Keep the service and its active timetable live while checking the lifetime
// of a finished search and a superseded pass. No absolute heap-size threshold.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { setImmediate as settle } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

if (!globalThis.gc) {
  // V8 12 (Node 22) can keep planSteps' context in the background
  // compiler's IdentityMap across collections. Compile synchronously so
  // the weak references measure only what the running service retains.
  const run = spawnSync(process.execPath, ['--expose-gc', '--no-concurrent-recompilation', fileURLToPath(import.meta.url)], { stdio: 'inherit' });
  if (run.error) throw run.error;
  process.exit(run.status ?? 1);
}

const { buildRoadGraph } = await import('../src/traffic/road-graph.js');
const { setTrafficMeta } = await import('../src/props/streetlights.js');
const { createBusService } = await import('../public/traffic-ext/bus-service.js');
await import('../scripts/lib/han-river.mjs');
const read = file => JSON.parse(readFileSync(new URL('../public/' + file, import.meta.url)));
setTrafficMeta(read('data/traffic-meta.json'));
const m = read('chunks/manifest.json'), { origin } = m;
const graph = buildRoadGraph(m.mapRoads.concat(read('data/tunnel-roads.json')), m.places, m.zones, m.mapOW, m.mapW, m);
const x = (127.0276 - origin.lon) * origin.kx, z = (origin.lat - 37.4979) * origin.kz;
const service = createBusService({ origin, get: async path => read(path) });
const tick = real => service.tick({ x, z, hour: 9, dt: 1, real, fleet: [] });
// Allow both an index lookup and the subsequent stop tile request.
service.load(x, z);
await settle();
service.load(x, z);
await settle();

function plan() {
  // The search needs this spatial index only to snap stops. Nothing in a
  // completed trip needs it. Reuse the real edges and change only the map.
  const edgeBuckets = new Map(graph.edgeBuckets);
  const { routes } = service.plan({ ...graph, edgeBuckets }, 0, graph.edges.length, x, z, 1500);
  assert.ok(routes.length > 100);
  const coach = routes.find(p => p.coach);
  assert.ok(coach);
  return { buckets: new WeakRef(edgeBuckets), pass: new WeakRef(coach) };
}

async function collected(ref, message) {
  await settle();
  globalThis.gc(); await settle(); globalThis.gc();
  assert.ok(!ref.deref(), message);
}

const first = await settle().then(plan);
await collected(first.buckets, 'a readable headway must not keep the completed search alive');
tick(false);
service.wish = '대전';
service.goesTo(first.pass.deref());
service.wish = '';
tick(true);
for (const p of service.passes) assert.equal(p.headwayMin, service.headway(p.r));
const second = await settle().then(plan);
await collected(first.pass, 'a real timetable cannot keep the previous frequent plan or coach choices');
await collected(second.buckets, 'the second plan also releases its search');
assert.ok(service.passes.includes(second.pass.deref()));
tick(false);
for (const p of service.passes) assert.equal(p.headwayMin, service.headway(p.r));
service.clear();
await collected(second.pass, 'clear releases the active plan even with no later update');
assert.equal(service.passes.length, 0);
// Actual fleet objects are pooled. Keep both the shells and their run
// records live while replacing the underlying road plan. A lookup on one
// vehicle must never keep the whole service area alive.
const pool = [];
function launch() {
  plan();
  tick(false);
  const agent = { kind: 'blueBus', active: true, spawnN: 0, motion: new Float64Array(16) };
  const start = service.start(agent, true);
  assert.ok(start, 'a scheduled bus can spawn on the Gangnam graph');
  agent.edge = start.e;
  agent.motion[0] = start.s;
  agent.spawnN++;
  pool.push(agent);
  return agent;
}

const passenger = launch();
const before = new WeakRef(service.passes);
const ahead = service.ahead(passenger);
assert.ok(Array.isArray(ahead));
assert.equal(service.ahead(passenger), ahead, 'same-frame display queries share one list');
const tileVersion = service.ver;
plan();
assert.equal(service.ver, tileVersion, 'road replanning does not fetch fresh tiles');
await collected(before, 'the display releases a stale plan even before another call');
assert.notEqual(service.ahead(passenger), ahead, 'a replaced road plan invalidates the display');
assert.ok(service.run(passenger), 'a live trip survives replanning');

function detour() {
  const bus = launch();
  const route = service.passes[bus.krt];
  const outside = graph.edges.find(e => !e.dead && !route.seq.includes(e) && e.pts?.length > 2);
  assert.ok(outside);
  service.back(bus, outside);
  const run = service.run(bus);
  assert.equal(run.lost, outside, 'an off-route recovery was attempted');
  const retired = new WeakRef(service.passes);
  bus.active = false;
  bus.edge = null;
  service.clear();
  return retired;
}

for (let i = 0; i < 3; i++) {
  const retired = detour();
  await collected(retired, 'a parked detour agent cannot keep every route in its area');
}
assert.equal(pool.length, 4);
assert.ok(pool.slice(1).every(bus => !bus.active && service.run(bus) == null));
service.dispose?.();
console.log('Gangnam bus plans release search maps and retired schedules');
