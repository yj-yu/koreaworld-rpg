import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { candidates, attachCoachHubs } from '../tools/regional-transit/coach-hubs.mjs';
import { connections, nearbyConnections } from '../public/phone/transit/connections.js';
import { calendar, withCalendar } from '../public/phone/transit/calendar.js';
import { preparePack } from '../public/phone/transit/catalog.js';
import { findStops } from '../public/phone/transit/directory.js';
import { createPlanner } from '../public/app-ext/regional-transit/planner.js';

const kx = 88237.38064104556, kz = 110950;
const project = (lat, lon) => [(lon - 126.978) * kx, (37.5665 - lat) * kz];
const loc = (x, z) => [37.5665 - z / kz, 126.978 + x / kx];
const read = path => JSON.parse(readFileSync(new URL('../public/' + path + '.json', import.meta.url)));
const sample = ['Town', 50000, 50000, 1];
const source = ['T:Town Terminal', 'Town', ...loc(50000, 50000)];
const service = [9, '1', 50010, 50001, [[1, 40000, 40000]], 0];
const choose = (row, places = [source]) => candidates([sample], [[row]], places);
assert.equal(choose(service)[0].x, 50010);
assert.deepEqual(choose(service, [source, source]), []);
assert.deepEqual(choose(service, [['other', 'Town', ...loc(50070, 50000)]]), []);
assert.deepEqual(choose([6, ...service.slice(1)]), []);
assert.deepEqual(choose([...service.slice(0, 5), 1]), []);
assert.deepEqual(choose([9, '1', 50040, 50000, [], 0]), []);
assert.deepEqual(choose([9, '1', 50051, 50000, service[4], 0]), []);
assert.deepEqual(candidates([sample, sample], [[service], [service]], [source]), []);
assert.throws(() => candidates([sample], [[]], [source]), /Stale/);

const marker = choose(service)[0];
const stub = () => ({
  hubs: [], routes: [{ stops: [0, 1] }],
  stops: [0, 100].map(dx => {
    const [lat, lon] = loc(marker.x + dx, marker.z);
    return { lat, lon };
  })
});
const fixture = stub();
assert.equal(attachCoachHubs(fixture, [marker]), 1);
const once = structuredClone(fixture);
attachCoachHubs(fixture, [marker]);
assert.deepEqual(fixture, once);
const blocked = stub();
blocked.hubs.push(['coach', 'Other label', ...loc(marker.x + 320, marker.z), 1]);
assert.equal(attachCoachHubs(blocked, [marker]), 0);
const oneWay = stub();
oneWay.stops[1].lat += 0.01;
assert.equal(attachCoachHubs(oneWay, [marker]), 0);

const { pages } = read('korea/coach-links/index');
const boards = pages.flatMap(([, page]) => read('korea/coach-links/' + page));
const kerbs = new Set();
for (const rows of boards) {
  for (const [type, , x, z, onward, estimate] of rows) {
    if ([8, 9].includes(type) && onward.length && !estimate) kerbs.add(x + ',' + z);
  }
}
const text = s => s.toLowerCase().replace(/\s/g, '');
function search(area, origin, query, role) {
  return findStops(area, origin, query, s => s, (name, q) => text(name).includes(q), 'coach', role, 360);
}

// Directly check both the real schedule's morning service and its search
// result. An area's nearest platform need not serve both directions.
let pairs = 0, areas = 0, playable = 0;
const names = new Set();
for (const { id } of read('data/regional-transit/index').regions) {
  const raw = read('data/regional-transit/' + id);
  const added = raw.hubs.filter(h => h.length === 6 && h[0] === 'coach');
  if (!added.length) continue;
  areas++;
  assert(raw.hubSources.some(s => s.includes('15067528') && s.includes('CC BY-SA')));
  const base = preparePack(raw, id, project);
  const pack = id.startsWith('kr-') ? withCalendar(base, calendar('2026-05-11')) : base;
  const planner = createPlanner(pack);
  const points = connections(project, pack.hubs);
  for (const [kind, name, lat, lon, key, radius] of added) {
    pairs++;
    names.add(name);
    assert.equal(kind, 'coach');
    assert.equal(radius, 180);
    assert(!/공항|휴게소/.test(name));
    const [x, z] = project(lat, lon);
    assert(kerbs.has(Math.round(x) + ',' + Math.round(z)), name);
    for (const [type, , la, lo, other] of raw.hubs) {
      if (type !== 'coach' || key === other) continue;
      const [a, b] = project(la, lo);
      assert(Math.hypot(x - a, z - b) > 350);
    }
    const near = stop => Math.hypot(x - stop.x, z - stop.z) <= 180;
    const exits = search(pack, { x, z }, name, 'exit').map(([s]) => s).filter(near);
    const boarding = search(pack, { x, z }, name, 'board').map(([s]) => s).filter(near);
    assert(exits.length && boarding.length, name + ' in ' + pack.name);
    const choice = nearbyConnections(exits[0], points).find(c => c.point.kind === 'coach');
    assert.equal(choice.point.name, name);
    const justBeyond = { x: x + 180.1, z };
    assert(!nearbyConnections(justBeyond, [choice.point]).length);
    if (boarding.some(s => planner.board(s.index, 360).some(row => row.depart != null))) playable++;
  }
}
for (const name of ['포항시외버스터미널', '영덕버스터미널', '울진종합버스터미널', '진보시외버스터미널']) {
  assert(names.has(name));
}
assert.equal(playable, pairs);
console.log('PASS regional coach access', { areas, pairs, playable });
