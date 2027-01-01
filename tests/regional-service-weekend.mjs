// Sunday, holiday and closed-day service for sparse regional variants.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { calendar, scheduledDay, withCalendar } from '../public/phone/transit/calendar.js';
import { createPlanner } from '../public/app-ext/regional-transit/planner.js';

const closed = { departures: [], estimated: false };
assert.deepEqual(scheduledDay({ sat: ['07:15'] }, 1), closed);
assert.deepEqual(scheduledDay({ sat: ['07:15'] }, 0), closed);
assert.deepEqual(scheduledDay({ sun: ['07:15'] }, 6), closed);
assert.deepEqual(scheduledDay({ sat: ['07:15'] }, 6).departures, [435]);
assert.deepEqual(scheduledDay({ sun: ['07:15'] }, 0).departures, [435]);
// Existing feeds use weekday defaults and weekend overrides.
assert.deepEqual(scheduledDay({ wd: ['07:15'] }, 6).departures, [435]);
assert.deepEqual(scheduledDay({ wd: ['07:15'], sat: ['10:10'] }, 0).departures, [610]);
assert.throws(() => scheduledDay({}, 1), /Missing run list/);
assert.throws(() => scheduledDay({ sun: ['25:61'] }, 0), /Invalid departure/);

const stops = [{ lat: 36, lon: 128 }, { lat: 36.03, lon: 128 }, { lat: 36.05, lon: 128 }];
function schedule(service, date) {
  const pack = { stops, routes: [{ service, stops: [0, 1, 2], offsets: [0, 20, 40] }] };
  return createPlanner(withCalendar(pack, calendar(date)));
}
{
  const service = { sun: ['23:45', '24:30'] };
  const monday = schedule(service, '2026-05-11');
  assert.equal(monday.board(0, 0)[0].depart, 30);
  assert.equal(monday.board(1, 0)[0].depart, 5);
  assert.equal(monday.plan(1, 2, 5).arrive, 25);
  assert.equal(monday.plan(1, 2, 6).arrive, 70);
  assert.equal(monday.plan(1, 2, 51).status, 'ended');
  assert.equal(monday.plan(0, 2, 600).status, 'ended');
  assert.equal(monday.board(0, 700)[0].last, 30);
  assert.equal(schedule(service, '2026-05-12').board(0, 0)[0].last, null);
  assert.equal(schedule(service, '2026-05-09').plan(0, 2, 1420).status, 'ended');
}

{
  const service = { sun: ['00:15', '06:00'] };
  const friday = schedule(service, '2026-05-08');
  const saturday = schedule(service, '2026-05-09');
  assert.equal(friday.plan(0, 2, 1430).status, 'ended');
  assert.equal(saturday.plan(0, 2, 1430).arrive, 1495);
  assert.equal(saturday.plan(0, 2, 1456).status, 'ended', 'do not bridge into Sunday morning');
}

// Exercise each source variant separately so an overlapping weekday line
// cannot mask a phantom departure for a closed variant.
const read = path => JSON.parse(readFileSync(new URL('../' + path, import.meta.url), 'utf8'));
const { routes } = read('data/bus/routes/gyeongnam/miryang.json');
const holiday = routes.filter(r => r.wd == null && (r.sun || r.sat));
assert.equal(holiday.length, 12);
const area = read('public/data/regional-transit/kr-gyeongnam-miryang.json');
const sunday = createPlanner(withCalendar(area, calendar('2026-05-10')));
const weekday = createPlanner(withCalendar(area, calendar('2026-05-11')));
let count = 0;
for (const { id, sat, sun } of holiday) {
  const service = { sat, sun };
  const route = area.routes.findIndex(r => r.id === 'miryang-' + id);
  assert.ok(route >= 0, id);
  const variant = area.routes[route];
  assert.deepEqual(variant.service, service, id);
  const isOrigin = entry => entry.route === route && entry.index === 0;
  const station = variant.stops[0];
  assert.equal(weekday.board(station, 0).find(isOrigin).ended, true, id);
  assert.equal(sat[2], 0);
  count += sun[2];
  for (const date of ['2026-05-04', '2026-05-06', '2026-05-07', '2026-05-08', '2026-05-09']) {
    const planner = schedule(service, date);
    const [entry] = planner.board(0, 0);
    assert.equal(entry.ended, true, id);
    assert.equal(entry.depart, null, id);
    assert.equal(entry.last, null, id);
    assert.equal(planner.plan(0, 2, 0).status, 'ended', id);
  }
  const [first, last] = sun.slice(0, 2).map(t => {
    const [h, m] = t.split(':').map(Number);
    return 60 * h + m;
  });
  const origin = sunday.board(station, 0).find(isOrigin);
  assert.equal(origin.depart, first, id);
  assert.equal(origin.last, last, id);
  for (const date of ['2026-05-05', '2026-05-10']) {
    const planner = schedule(service, date);
    const [entry] = planner.board(0, 0);
    assert.equal(entry.depart, first, id);
    assert.equal(entry.last, last, id);
    assert.equal(planner.plan(0, 2, first).arrive, first + 40, id);
    assert.equal(planner.plan(0, 2, last + 1).status, 'ended', id);
  }
}
assert.equal(count, 13);
console.log('[PASS] Miryang holiday-only variants, closed weekdays, late and overnight service');
