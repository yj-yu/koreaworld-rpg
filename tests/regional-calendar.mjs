import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { calendar, scheduledDay, withCalendar } from '../public/phone/transit/calendar.js';
import { createPlanner } from '../public/app-ext/regional-transit/planner.js';

const sample = {
  wd: ['05:10', '07:15', '21:00'], sat: ['09:00', '11:00', 4], sun: ['23:40', '24:25']
};
assert.deepEqual(scheduledDay(sample, 3), { departures: [310, 435, 1260], estimated: false });
assert.deepEqual(scheduledDay(sample, 6), { departures: [540, 580, 620, 660], estimated: true });
assert.deepEqual(scheduledDay(sample, 0), { departures: [1420, 1465], estimated: false });
assert.equal(scheduledDay({ ...sample, est: ['hours'] }, 0).estimated, true);
assert.throws(() => scheduledDay({ wd: ['25:60'] }, 1));
assert.throws(() => scheduledDay({ wd: ['08:10', '09:20', -1] }, 1));
assert.equal(calendar('2026-05-05').today, 0);
assert.equal(calendar('2026-05-06').yesterday, 0);
assert.equal(calendar('2026-05-05', 2).today, 2);

const noService = ['06:00', '06:00', 0];
const pack = {
  stops: [{}, {}, {}],
  routes: [{ service: { ...sample, wd: noService }, stops: [0, 1, 2], offsets: [0, 20, 30] }]
};
const afterHoliday = createPlanner(withCalendar(pack, calendar('2026-05-06')));
assert.equal(afterHoliday.board(0, 5)[0].depart, 25);
assert.equal(afterHoliday.board(1, 1)[0].depart, 45);
assert.equal(afterHoliday.plan(0, 2, 5).arrive, 55);
assert.equal(afterHoliday.plan(0, 2, 26).status, 'ended');
assert.equal(createPlanner(withCalendar(pack, calendar('2026-05-07'))).plan(0, 2, 5).status, 'ended');

// The source distinguishes uncertain counts from uncertain operating
// hours. Only the latter disqualify both published boundaries.
for (const [est, expected] of [
  [[], [false, true, false]],
  [['runs'], [false, true, false]],
  [['hours'], [true, true, true]],
  [['runs', 'hours'], [true, true, true]]
]) {
  const service = { wd: ['08:00', '10:00', 3], est };
  const line = { ...pack.routes[0], service };
  const day = withCalendar({ ...pack, routes: [line] }, calendar('2026-05-07'));
  const planner = createPlanner(day);
  assert.deepEqual([480, 540, 600].map(t => planner.board(0, t)[0].estimated), expected);
  const guessed = createPlanner({ ...day, routes: [{ ...day.routes[0], offsetsEstimated: true }] });
  assert.equal(guessed.board(0, 480)[0].estimated, expected[0]);
  assert.equal(guessed.board(1, 500)[0].estimated, true);
  assert.equal(guessed.plan(0, 2, 480).estimated, true);
}

// Conflicting bounds for one trip cannot both be a published departure.
// Do not make a phantom second trip from the conflicting end time.
{
  const line = { ...pack.routes[0], service: { wd: ['15:50', '16:30', 1] } };
  const planner = createPlanner(withCalendar({ ...pack, routes: [line] }, calendar('2026-05-07')));
  const [row] = planner.board(0, 950);
  assert.equal(row.depart, 950);
  assert.equal(row.estimated, true);
  assert.equal(planner.board(0, 951)[0].ended, true);
  assert.deepEqual(scheduledDay({ wd: ['15:50', '15:50', 1] }, 1), { departures: [950], estimated: false });
}

// Gwangju and Jeju ship separate Saturday and Sunday arrays. Reuse
// one expansion without confusing interpolation with an explicit time.
{
  const sunday = { today: 0, yesterday: 6, tomorrow: 1 };
  const line = (sat, sun) => withCalendar({ routes: [{ service: { wd: [], sat, sun } }] }, sunday).routes[0];
  for (const times of [[], ['00:20', '07:30', '24:10'], ['05:00', '09:00', 5]]) {
    const result = line(times, times.slice());
    assert.equal(result.departures, result.previousDepartures);
  }
  const changed = line(['06:00', '06:40', '07:00'], ['06:00', '06:30', '07:00']);
  assert.deepEqual(changed.previousDepartures, [360, 400, 420]);
  assert.deepEqual(changed.departures, [360, 390, 420]);
  const mixed = line(['06:00', '07:00', 3], ['06:00', '06:30', '07:00']);
  assert.deepEqual(mixed.departures, mixed.previousDepartures);
  assert.equal(mixed.previousEstimated, true);
  assert.equal(mixed.departuresEstimated, false);
}

const load = id => JSON.parse(readFileSync(new URL('../public/data/regional-transit/' + id + '.json', import.meta.url)));
let variants = 0;
for (const item of load('index').regions.filter(r => r.id.startsWith('kr-'))) {
  const area = load(item.id);
  for (const day of [0, 1, 6]) {
    const materialized = withCalendar(area, calendar('2026-05-05', day));
    const planner = createPlanner(materialized);
    for (const [index, route] of materialized.routes.entries()) {
      const entry = planner.board(route.stops[0], 0).find(e => e.route === index && e.index === 0);
      assert.ok(entry && (entry.ended || entry.depart >= 0));
    }
  }
  variants += area.routes.length;
}
assert.ok(variants > 0);
console.log('PASS municipal schedules, three service days, midnight, holidays and closed days', variants);

{
  const dates = { yesterday: 6, today: 0, tomorrow: 1 };
  const line = service => withCalendar({ routes: [{ service }] }, dates).routes[0];
  // A repeated daily span publishes its boundaries on both service days.
  // Only the first of tomorrow's two boundaries falls before 03:00.
  const span = ['02:50', '03:10', 5];
  const repeated = line({ wd: span, sat: [...span], sun: [...span] });
  assert.deepEqual(repeated.publishedOrigins, [170, 190, -1270, -1250, 1610]);
  assert.deepEqual(line({ wd: ['07:00', '07:00', 3] }).publishedOrigins, [420, -1020]);
  assert.equal(line({ wd: span, est: ['hours'] }).publishedOrigins, undefined);
  assert.equal(line({ wd: ['07:00', '08:00', '09:00'], est: ['runs'] }).publishedOrigins, undefined);
  const changed = line({ wd: ['05:00'], sat: ['06:00', '07:00', 3], sun: span });
  assert.deepEqual(changed.publishedOrigins, [170, 190, -1080, -1020]);
  // An unsorted explicit table can contain an early run anywhere.
  assert.deepEqual(line({ wd: ['12:00', '02:59', '03:00', '00:01'] }).nextDepartures, [179, 1]);
  assert.deepEqual(line({ wd: ['02:50', '03:10', 5] }).nextDepartures, [170, 175]);
  assert.equal(line({ wd: ['00:00', '00:00', 0] }).nextDepartures, undefined);
  assert.equal(line({ wd: ['03:00', '10:00', 4] }).nextDepartures, undefined);
  const different = line({ wd: ['01:10'], sun: ['06:00'] });
  assert.deepEqual(different.nextDepartures, [70]);
  assert.deepEqual(different.departures, [360]);
}
