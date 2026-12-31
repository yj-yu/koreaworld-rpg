import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createPlanner } from '../public/app-ext/regional-transit/planner.js';
import { withCalendar } from '../public/phone/transit/calendar.js';

const stops = [0, 1000, 1170, 2000, 1100, 1120, 4000].map(x => ({ x, z: 0 }));
const line = (stops, departure, offsets, extra = {}) => ({ stops, departures: [departure], offsets, ...extra });
const feeder = line([0, 1], 600, [0, 10]);
const onward = line([2, 3], 630, [0, 10]);
const routesOf = trip => trip.legs.map(l => l.route ?? l.type);
function plan(routes, bays = stops) {
  return createPlanner({ stops: bays, routes }).plan(0, 3, 600, { maxTransfers: 1 });
}

test('a later feeder can eliminate the walk even if the earlier bus wins the platform label', () => {
  const alternative = line([0, 2], 618, [0, 10]);
  const planner = createPlanner({ stops, routes: [feeder, onward, alternative] });
  const board = planner.board(0, 600);
  const result = planner.plan(0, 3, 600);
  assert.deepEqual(routesOf(result), [2, 1]);
  assert.deepEqual(result.legs.map(l => [l.from, l.to, l.depart, l.arrive]),
    [[0, 2, 618, 628], [2, 3, 630, 640]]);
  assert.equal(result.estimated, false);
  assert.equal(planner.plan(0, 1, 600).arrive, 610);
  assert.deepEqual(planner.board(0, 600), board);
  assert.equal(planner.plan(0, 3, 600, { maxTransfers: 0 }).status, 'unreachable');
});

test('preserve the connection, owner, boarding signs and reliability of each source', () => {
  for (const other of [
    line([0, 2], 619, [0, 10]),
    line([0, 2], 614, [0, 14]),
    line([0, 2], 618, [0, 10], { areaId: 'neighbor' }),
    line([0, 2], 618, [0, 10], { departuresEstimated: true }),
    line([0, 2], 618, [0, 10], { offsetsEstimated: true }),
    line([0, 2], 618, [0, 10], { orderEstimated: true })
  ]) assert.deepEqual(routesOf(plan([feeder, onward, other])), [0, 'walk', 1]);
  const alternative = line([0, 2], 618, [0, 10]);
  const bays = stops.map((s, i) => i === 2 ? { ...s, name: 'A (승차전용)' } : s);
  assert.deepEqual(routesOf(plan([feeder, onward, alternative], bays)), [0, 'walk', 1]);
  const cross = { ...onward, areaId: 'neighbor' };
  assert.deepEqual(routesOf(plan([feeder, cross, alternative])), [0, 'walk', 1]);
});

test('keep the same run across midnight and use the second visit of a circular service', () => {
  const routes = [
    line([0, 1], 1430, [0, 10]),
    line([2, 3], 1460, [0, 10]),
    line([0, 6, 0, 2], 1410, [0, 10, 38, 48])
  ];
  const result = createPlanner({ stops, routes }).plan(0, 3, 1430);
  assert.deepEqual(routesOf(result), [2, 1]);
  assert.deepEqual([result.legs[0].start, result.legs[0].depart, result.arrive], [2, 1448, 1470]);
});

test('shorten a crossing from both ends while retaining the two runs', () => {
  const first = line([0, 1, 4], 600, [0, 10, 15]);
  const second = line([5, 2, 3], 625, [0, 5, 15]);
  const result = plan([first, second]);
  assert.deepEqual(result.legs.map(l => [l.from, l.to, l.depart, l.arrive]),
    [[0, 4, 600, 615], [4, 5, 615, 616], [5, 3, 625, 640]]);
  assert.equal(result.legs[1].meters, 20);
  assert.equal(result.estimated, true);
  const tight = plan([first, line([5, 2, 3], 613, [0, 17, 27])]);
  assert.equal(tight.legs[1].meters, 70);
  assert.equal(tight.legs[1].to, 2);
});

test('Boryeong weekday service keeps the final arrival and both remaining rides', () => {
  const file = new URL('../public/data/regional-transit/kr-chungcheong-boryeong.json', import.meta.url);
  const pack = withCalendar(JSON.parse(readFileSync(file)), { yesterday: 0, today: 1, tomorrow: 2 });
  const trip = createPlanner(pack).plan(346, 515, 415);
  assert.deepEqual(trip.legs.map(l => [l.from, l.to, l.depart, l.arrive]),
    [[346, 54, 463, 496], [54, 445, 549, 605], [445, 515, 611, 651]]);
  assert.equal(trip.estimated, true);
});

test('worker stop columns and phone shelters agree on a shorter walk', () => {
  const routes = [line([0, 1, 4], 600, [0, 10, 15]), onward];
  const worker = { length: stops.length, positions: Float64Array.from(stops.flatMap(s => [s.x, s.z])) };
  const typed = routes.map(r => ({ ...r, stops: Uint16Array.from(r.stops) }));
  const trip = plan(typed, worker);
  assert.deepEqual(trip, plan(routes));
  assert.equal(trip.legs[1].meters, 70);
  const restricted = stops.map((s, i) => i === 4 ? { ...s, name: 'B (승차전용)' } : s);
  assert.equal(plan(routes, restricted).legs[1].meters, 170);
});

test('a resumed passenger can catch the same run closer, but never before the current clock', () => {
  const routes = [line([5, 2, 3], 625, [0, 5, 15])];
  const planner = createPlanner({ routes, stops });
  const resume = minute => planner.plan(1, 3, minute, { transferArrival: 610, maxTransfers: 0 });
  assert.equal(resume(625).legs[0].meters, 120);
  assert.equal(resume(626).legs[0].meters, 170);
  assert.equal(resume(626).legs[1].depart, 630);
  assert.equal(resume(631).status, 'ended');
});
