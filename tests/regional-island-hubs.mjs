import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { piers } from '../public/journey/islands/piers.js';
import { preparePack } from '../public/phone/transit/catalog.js';
import { calendar, withCalendar } from '../public/phone/transit/calendar.js';
import { findStops } from '../public/phone/transit/directory.js';
import { connections, nearbyConnections } from '../public/phone/transit/connections.js';
import { createPlanner } from '../public/app-ext/regional-transit/planner.js';
import { attachIslandHubs } from '../tools/regional-transit/island-hubs.mjs';

const load = id => JSON.parse(readFileSync(new URL('../public/data/regional-transit/' + id + '.json', import.meta.url)));
const project = (lat, lon) => [(lon - 126.978) * 88237.38064104556, (37.5665 - lat) * 110950];
const found = new Set();
for (const { id } of load('index').regions) {
  const raw = load(id);
  const before = JSON.stringify(raw);
  const count = attachIslandHubs(raw);
  assert.equal(JSON.stringify(raw) === before, true, id + ' must rebuild deterministically');
  if (!count) continue;
  const base = preparePack(raw, id, project);
  const pack = id.startsWith('kr-') ? withCalendar(base, calendar('2026-05-11')) : base;
  const targets = connections(project, pack.hubs);
  const planner = createPlanner(pack);
  for (const [kind, name, lat, lon, code, limit] of pack.hubs) {
    if (kind !== 'port' || limit == null) continue;
    const pier = Object.values(piers).find(p => p.name === name);
    assert.deepEqual([lat, lon], [pier.lat, pier.lon]);
    assert.equal(limit, 350);
    assert.equal(pack.hubs.filter(h => h[4] === code).length, 1);
    assert(raw.hubSources.some(s => s.includes('ESA WorldCover')));
    const [x, z] = project(lat, lon);
    for (const role of ['board', 'exit']) {
      const stops = findStops(pack, { x, z }, name, s => s, (s, q) => s.replaceAll(' ', '').includes(q),
        'port', role, 360);
      assert(stops.some(([stop, distance]) => {
        if (distance > limit) return false;
        if (role === 'board' && !planner.board(stop.index, 360).some(row => !row.ended)) return false;
        return nearbyConnections(stop, targets).some(({ point }) => point.name === name && point.kind === 'port');
      }), name + ' ' + role);
    }
    found.add(name);
  }
}
for (const key of ['jeo', 'pohang', 'chuja', 'seong', 'paeng', 'yeosu', 'daebu', 'sammok', 'sinjin', 'hyang',
  'gaochi', 'junghwa', 'unjin', 'sani', 'singi']) assert(found.has(piers[key].name));

// Within an island recovery circle is insufficient. Reject a one-way
// terminal if that is the only nearby platform in the region.
const far = { ...piers.chuja, lat: piers.chuja.lat + 0.01 };
for (const stops of [[0, 1], [1, 0]]) {
  const pack = { hubs: [], stops: [piers.chuja, far], routes: [{ stops }] };
  assert.equal(attachIslandHubs(pack), 0);
}
console.log('PASS island bus access', [...found]);
