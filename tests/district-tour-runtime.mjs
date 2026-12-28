import assert from 'node:assert/strict';
import { CITY_DATA } from '../public/journey/city-data.js';
import { createTourCore } from '../public/journey/tour-core.js';
import { circuitIndex, projectCircuit, resolveDistrict, filterCircuits } from '../public/journey/district-tour-core.js';
import { encode, decode } from '../public/journey/save-code.js';

const toXZ = (lat, lon) => [(lon - 126.978) * 88237.38, (37.5665 - lat) * 110950];
const cities = CITY_DATA.cities;
const position = { x: 0, z: 0 };
const index = circuitIndex(cities, position, toXZ, {});
const resolve = async id => resolveDistrict(id, cities, toXZ);
assert.ok(index.length >= 120);
assert.equal(new Set(index.map(x => x.province)).size, 9);
assert.equal(await resolve('district:없는 도시'), null);
assert.equal(await resolve('부산'), null);

const completed = {};
for (const [i, item] of index.entries()) {
  if (i) assert.ok(item.distance >= index[i - 1].distance);
  const route = projectCircuit(item.row, item.city, toXZ);
  const first = route.stops[0];
  assert.ok(filterCircuits(index, { query: first.name, province: item.province }, x => x).includes(item));
  assert.equal(item.distance, Math.hypot(first.x, first.z));
  const save = {};
  const core = createTourCore([], save);
  assert.equal(core.start(route.id, route), route);
  assert.equal(core.step(first.x + 130, first.z, 1), null);
  assert.equal(core.step(first.x, first.z, 2).done, false);
  assert.equal(core.step(first.x, first.z, 3), null);
  const draft = structuredClone(save);
  createTourCore([], draft);
  assert.deepEqual(draft, save, 'preparing an import must not discard the route');
  const restored = createTourCore([], draft, resolve);
  await restored.restore();
  assert.deepEqual(restored.got, [0]);
  assert.deepEqual(restored.next().stop, route.stops[1]);
  for (const stop of route.stops.slice(1).reverse()) {
    const event = restored.step(stop.x, stop.z, 4);
    assert.equal(event.done, stop === route.stops[1]);
  }
  assert.equal(restored.active, null);
  assert.equal(restored.next(), null);
  assert.equal(restored.saved.done[route.id], 4);
  assert.equal(restored.step(first.x, first.z, 5), null);
  if (i % 2 === 0) completed[route.id] = 4;
}
const sorted = circuitIndex(cities, position, toXZ, completed);
const done = filterCircuits(sorted, { query: '', status: 'done' }, x => x);
assert.equal(done.length, Object.keys(completed).length);
assert.ok(filterCircuits(sorted, { query: 'district name' }, x => x === sorted[0].city.id ? 'District-Name' : x).includes(sorted[0]));

const route = projectCircuit(index[0].row, index[0].city, toXZ);
const save = { tour: { active: { id: route.id, got: [1], order: route.stops.map(s => s.name) }, done: completed } };
const decoded = await decode(await encode(save));
assert.ok(JSON.stringify(decoded).includes(route.id));
const legacy = { id: '기존', stops: route.stops };
for (const action of ['stop', 'replace']) {
  let finish;
  const deferred = new Promise(resolve => { finish = resolve; });
  const core = createTourCore([legacy], structuredClone(save), () => deferred);
  const pending = core.restore();
  assert.ok(core.pending);
  assert.equal(core.startIfIdle(legacy.id), null);
  assert.equal(core.startIfIdle(route.id, route), null);
  assert.deepEqual(core.saved.active, save.tour.active);
  if (action === 'stop') core.stop();
  else core.start(legacy.id);
  finish(route);
  await pending;
  assert.equal(core.active, action === 'stop' ? null : legacy);
  assert.deepEqual(core.got, []);
}
const offline = createTourCore([legacy], structuredClone(save), async () => { throw Error('offline'); });
await offline.restore();
assert.equal(offline.active, null);
assert.deepEqual(offline.saved.active, save.tour.active);
assert.equal(offline.startIfIdle(legacy.id), null);
offline.stop();
assert.equal(offline.startIfIdle(legacy.id), legacy);
let retry = false;
const recover = createTourCore([legacy], structuredClone(save), async () => {
  if (!retry) throw Error('offline');
  return route;
});
await recover.restore();
retry = true;
await recover.restore();
assert.equal(recover.pending, null);
assert.equal(recover.active, route);
assert.deepEqual(recover.got, [1]);
assert.equal(recover.startIfIdle(legacy.id), null);
assert.deepEqual(recover.got, [1]);
console.log('[PASS] district circuits, navigation, completion, save restore and interrupted loading', index.length);
