import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setImmediate as settle } from 'node:timers/promises';
import { createBusService, SPEED } from '../public/traffic-ext/bus-service.js';
import { KINDS } from '../public/traffic-ext/bus-net.js';
import { applyTimes, decodeIndex, decodeRoutes, ridIndex } from '../public/traffic-ext/coach-real-core.js';

const read = path => JSON.parse(readFileSync(new URL('../public/' + path, import.meta.url)));
const { origin } = read('chunks/manifest.json');
const db = decodeIndex(read('data/coach-real/index.json'));
const ix = read('bus/coach/index.json');

async function checkDeparture(from, to, departure) {
  const source = db.byName.get(from);
  const schedules = decodeRoutes(read('data/coach-real/' + source.slug + '.json'));
  const route = schedules.find(r => r.from === source.i && r.to === db.byName.get(to).i);
  assert.deepEqual(route.deps, [departure]);
  const [rid] = route.rids;
  const [, kind, ids, est, wd, km] = ix.r[rid >> 1];
  const calls = rid & 1 ? ids.slice().reverse() : ids;
  const [, x, z] = ix.s[calls[0]];
  const [, tx, tz] = ix.s[calls.at(-1)];
  const r = { id: 'coach:' + rid, coach: 1, kind: KINDS[kind], from, to, est, wd, km, calls,
    stops: [{ i: 0, name: ix.s[calls[0]][0] }] };
  assert.equal(applyTimes(r, db, ridIndex(schedules)), true);
  // A single loaded approach to the published terminal. Keep the rest
  // of the coach route outside the current tile as in a streamed visit.
  const edge = { L: 200, stopS: 100, pts: [x - 100, z, x + 100, z], cumLen: [0, 200] };
  const call = { a: 100, d: 0, i: 0, e: edge, k: 0 };
  const pass = { r, id: r.id, coach: true, v: SPEED[r.kind], seq: [edge], arc: [0], end: 0,
    calls: [call], stop: new Map([[edge, call]]) };
  const service = createBusService({ origin, get: path => path === 'bus/coach/index.json' ? { ...ix, t: [] } : [] });
  const tick = hour => service.tick({ real: true, x, z, hour, dt: 0, fleet: [], want: edge });
  const hour = (departure + 20) / 60;
  tick(hour);
  await settle();
  service.passes.push(pass);
  assert.deepEqual(service.due(edge), [], 'unselected distant coaches stay off the board');
  const local = { ...pass, id: 'test:local', coach: false, r: { wd: [departure, departure, 1] } };
  service.passes.push(local);
  assert.equal(service.due(edge)[0].pass, local, 'preserve the rural bus fallback');
  service.passes.pop();
  service.select(to, { x: tx + 10000, z: tz });
  assert.deepEqual(service.due(edge), [], 'a namesake terminal must not match');
  service.select(to, { x: tx, z: tz });
  r.tago = 0;
  assert.deepEqual(service.due(edge), [], 'estimated service cannot justify an overnight skip');
  r.tago = 1;
  const next = service.due(edge);
  assert.equal(next.length, 1, from + ' → ' + to);
  assert.equal(next[0].min, 1420);
  assert.equal(service.due(edge, [], 1)[0].min, next[0].min);
  const sooner = departure + 30;
  const other = { ...pass, id: 'test:nearby', r: { ...r, wd: [sooner, sooner, 1] } };
  service.passes.push(other);
  service.select(to, { x: tx, z: tz }); // Rebuild destination matches for this two-route fixture.
  assert.deepEqual(service.due(edge).map(d => d.min), [10], 'ordinary departures take priority');
  service.passes.reverse();
  assert.deepEqual(service.due(edge).map(d => d.min), [10], 'independent of pass order');
  service.passes.shift();
  service.select(to, { x: tx, z: tz });
  service.skip(next[0].min - 1.5);
  tick(hour);
  assert.equal(service.minute, 1440 + departure - 1.5);
  assert.equal(service.due(edge)[0].min, 1.5);
  service.skip(1.5);
  tick(hour);
  const bus = { kind: 'coach', spawnN: 0, active: true, motion: [0] };
  const location = service.start(bus, true);
  assert.equal(location.e, edge);
  assert.equal(location.s, edge.stopS);
  bus.edge = edge;
  bus.motion[0] = location.s;
  bus.spawnN++;
  assert.equal(service.due(edge, [bus])[0].bus, bus, 'the skipped trip actually arrives');
  assert.deepEqual(service.due(edge), [], 'no invented day beyond the cached timetable');
  service.dispose();
}

await checkDeparture('목포', '순천', 760);
await checkDeparture('여수', '대전', 630);
await checkDeparture('창원', '원주', 460);
console.log('[PASS] Selected, verified coaches after the last departure and overnight skip');
