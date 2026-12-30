// Check real trips through the same dated planner and departure board
// used by the phone. Published origin times do not verify travel times.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createPlanner } from '../public/app-ext/regional-transit/planner.js';
import { calendar, withCalendar } from '../public/phone/transit/calendar.js';
import { keyForArea } from '../public/phone/transit/identity.js';

const load = id => JSON.parse(readFileSync(new URL('../public/data/regional-transit/' + id + '.json', import.meta.url)));
const monday = calendar('2026-05-11');
const saturday = calendar('2026-05-16');

function journey(pack, number, start, end, minute, departure) {
  const planner = createPlanner(withCalendar(pack, monday));
  const index = pack.routes.findIndex(r => r.name === number);
  const line = pack.routes[index];
  assert.equal(line.orderEstimated, false);
  const from = line.stops[0], to = line.stops[line.turn];
  assert.equal(pack.stops[from].name, start);
  assert.equal(pack.stops[to].name, end);
  const result = planner.plan(from, to, minute, { maxTransfers: 0 });
  assert.equal(result.status, 'ok');
  assert.equal(result.legs.length, 1);
  assert.equal(result.legs[0].route, index);
  assert.equal(result.legs[0].depart, departure);
  assert.equal(result.estimated, true);
  function board(time, service = planner) {
    return service.board(from, time).find(entry => entry.route === index && entry.index === 0);
  }
  assert.equal(board(minute).estimated, false);
  assert.equal(board(minute).travelEstimated, true);
  return { board, result };
}

const busan = load('kr-gyeongnam-busan');
const night = journey(busan, '183(심야)', '청강리공영차고지', '동래역', 1400, 1415);
assert(night.result.arrive > 1440);
assert.equal(night.board(1416).ended, true);
assert(busan.hubs.some(([kind, name]) => kind === 'port' && name === '부산항 국제여객터미널'));
const express = busan.routes.findIndex(r => r.name === '1003(심야)');
const planner = createPlanner(withCalendar(busan, monday));
const departure = t => planner.board(busan.routes[express].stops[0], t).find(row => row.route === express);
assert.equal(departure(1360).estimated, false);
assert.equal(departure(1361).estimated, true);
assert.equal(departure(1425).estimated, false);

const namyangju = load('kr-gyeonggi-north-namyangju');
assert(!namyangju.routes.some(r => r.name === '6-6'));
const weekday = journey(namyangju, '2000-1', '진벌리차고지', '강남역9번출구', 382, 382);
assert.equal(weekday.board(383).depart, 402);
assert.equal(weekday.board(382, createPlanner(withCalendar(namyangju, saturday))).last, null);

const gwangju = load('kr-gyeonggi-south-gwangju');
const rural = journey(gwangju, '36-8B', '삼합리.고개', '곤지암도서관', 410, 410);
assert.equal(rural.board(411).ended, true);
const station = gwangju.stops.find(s => s.id.endsWith('-GGB234000466'));
assert.equal(keyForArea(gwangju.id)(station), 'GGB234000466');
assert.equal(keyForArea('kr-jeolla-gwangju')(station), null);
assert.equal(keyForArea(gwangju.id)({ id: 'gwangju-GGB234000466' }), null);
console.log('PASS published regional service boundaries, weekend closures and Gwangju identity');
