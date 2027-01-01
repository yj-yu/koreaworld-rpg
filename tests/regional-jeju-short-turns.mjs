// Quantify what the additional departures change without conflating
// departures on a branch with through service on its parent.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createPlanner } from '../public/app-ext/regional-transit/planner.js';
import { calendar, withCalendar } from '../public/phone/transit/calendar.js';
import { preparePack } from '../public/phone/transit/catalog.js';
import { listPage } from '../public/phone/transit/directory.js';
import { joinAreas } from '../public/phone/transit/network.js';
import { expandShortTurns } from '../public/phone/transit/short-turns.js';
import { jejuShortTurns } from '../tools/regional-transit/jeju-short-turns.mjs';

const pack = JSON.parse(readFileSync(new URL('../public/data/regional-transit/kr-jeju-jeju.json', import.meta.url)));
const day = calendar('2026-05-11');
const { shortTurns, extensions, ...base } = pack;
function dated(input) {
  const project = (lat, lon) => [(lon - 126.978) * 88237.38, (37.5665 - lat) * 110950];
  return withCalendar(preparePack(input, input.id, project), day);
}
const active = dated({ ...base, shortTurns });
// Typed slices must still produce text on the phone and use the
// combined network's platform numbers after changing operators.
const local = active.routes.at(-1);
assert.equal(local.stops.buffer, active.routes[shortTurns.at(-1)[1]].stops.buffer);
const joined = joinAreas({ id: 'test', stops: [{ id: 'left', index: 0 }], routes: [] }, active);
assert.deepEqual(joined.routes.at(-1).stops, Array.from(local.stops, i => i + 1));
const segment = local.stops.slice(0, 10);
const label = i => '[' + active.stops[i].name + ']';
assert.equal(listPage(segment, 0, label), Array.from(segment, label).join(''));
const fixture = { routes: [{ id: 'a', stops: [0, 1, 2] }], stops: [{}, {}, {}] };
for (const row of [['a', 0, 0, 2], ['b', 1, 0, 2], ['b', 0, 0, 1],
  ['b', 0, -1, 3], ['b', 0, 1, 3], ['b', 0, 0.5, 2]]) {
  assert.throws(() => expandShortTurns({ ...fixture, shortTurns: [[...row, {}]] }), RangeError);
}
const before = createPlanner(dated(base));
const after = createPlanner(active);
let queries = 0, recovered = 0, earlier = 0, halfHour = 0;
const direct = { maxTransfers: 0 };
for (const [id] of shortTurns) {
  const route = active.routes.find(r => r.id === id);
  const from = route.stops[0], to = route.stops.at(-1);
  for (const time of route.departures) {
    const old = before.plan(from, to, time, direct);
    const current = after.plan(from, to, time, direct);
    queries++;
    assert.equal(current.status, 'ok');
    if (old.status !== 'ok') recovered++;
    else {
      assert(current.arrive <= old.arrive, id);
      if (current.arrive < old.arrive) earlier++;
      if (current.arrive + 30 <= old.arrive) halfHour++;
    }
    if (id === 'jeju-102-a1') {
      assert.equal(old.status, 'ended');
      assert.equal(current.legs.length, 1);
      assert.equal(active.routes[current.legs[0].route].id, id);
      assert.equal(current.legs[0].depart, time);
      // The 102-a1 bus terminates at Gosan. It cannot carry passengers
      // to the next stop of the longer 102-a service.
      const parent = active.routes.find(r => r.id === 'jeju-102-a');
      const beyond = after.plan(from, parent.stops[route.stops.length], time, direct);
      assert(!beyond.legs.some(leg => active.routes[leg.route].id === id));
    }
  }
}
assert.equal(queries, 192);
assert(recovered > 0 && earlier > 0 && halfHour > 0);
console.log('Jeju weekday direct trips', { queries, recovered, earlier, halfHour });

// The last two calls of the university extension are beyond the
// regular 342 terminus. The earlier boarding time belongs only to it.
const complete = dated(pack);
const extended = createPlanner(complete);
const university = complete.routes.find(r => r.id === 'jeju-342-a1');
const trip = extended.plan(university.stops[0], university.stops.at(-1), 400, direct);
assert.equal(trip.status, 'ok');
assert.equal(complete.routes[trip.legs[0].route].id, university.id);
assert.equal(trip.legs[0].depart, 400);
assert.equal(trip.estimated, true);
assert.equal(extensions.length, 11);
for (const [id] of extensions) {
  const route = complete.routes.find(r => r.id === id);
  const index = complete.routes.indexOf(route);
  for (const time of route.departures) {
    const first = extended.board(route.stops[0], time).find(b => b.route === index && b.index === 0);
    assert.equal(first.depart, time);
  }
}
for (const row of [['a', 0, true, [0]], ['b', 1, false, [0]], ['b', 0, 0, [0]],
  ['b', 0, false, []], ['b', 0, true, [3]], ['b', 0, true, [-1]]]) {
  assert.throws(() => expandShortTurns({ ...fixture, extensions: [[...row, { wd: ['09:00'] }]] }), RangeError);
}

// Same number alone does not establish a shared platform pattern.
const parent = { id: 'jeju-1', name: '1', kind: 'bus', stops: [4, 1, 4, 3], service: { wd: ['09:00'] } };
const child = { id: '1-a', no: '1', kind: 'city', stops: [0, 1], est: ['stops'], wd: ['07:00', '07:00', 1] };
const compile = overrides => jejuShortTurns([parent], [{ ...child, ...overrides }], new Map([[0, 4], [1, 3]]), day => day);
assert.deepEqual(compile({}), [['jeju-1-a', 0, 2, 2, { wd: child.wd }]]);
assert.deepEqual(compile({ no: '2' }), []);
assert.deepEqual(compile({ kind: 'express' }), []);
assert.deepEqual(compile({ stops: [1, 0] }), []);
assert.deepEqual(compile({ est: ['stops', 'hours'] }), []);
assert.throws(() => compile({ wd: ['09:00', '09:00', 1] }), /Duplicate/);
assert.throws(() => compile({ wd: ['06:00', '08:00', 3] }), /infer/);
assert.throws(() => compile({ wd: ['06:00', '08:00', 1] }), /infer/);
assert.throws(() => compile({ wd: ['06:00', '06:00', 2] }), /infer/);
