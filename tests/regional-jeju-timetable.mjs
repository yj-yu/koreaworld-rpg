import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { calendar, scheduledDay, withCalendar } from '../public/phone/transit/calendar.js';
import { preparePack } from '../public/phone/transit/catalog.js';
import { createPlanner } from '../public/app-ext/regional-transit/planner.js';

const read = path => readFileSync(new URL('../' + path, import.meta.url));
const feed = JSON.parse(read('data/bus/routes/jeju/jeju.json'));
const bytes = read('public/data/regional-transit/kr-jeju-jeju.json');
const pack = JSON.parse(bytes);
assert(bytes.length <= 582838 && gzipSync(bytes).length <= 124896, 'Preserve previous peak area sizes');
const original = feed.routes.filter(r => typeof r.wd[2] !== 'number');
assert.equal(original.length, 360);
assert.deepEqual(pack.routes.slice(0, original.length).map(r => r.id), original.map(r => 'jeju-' + r.id));
const additions = pack.routes.slice(original.length);
assert.equal(additions.length, 127);
assert.equal(additions.filter(r => r.orderEstimated).length, 96);
assert.equal(additions.filter(r => r.kind === 'rural').length, 37);
assert.equal(additions.filter(r => r.kind === 'night').length, 27);
assert.deepEqual(new Set(pack.routes.map(r => r.name)), new Set(feed.routes.map(r => r.no)));
assert.deepEqual(new Set(pack.stops.map(s => s.id)), new Set(feed.stops.map(s => 'jeju-' + s[0])));
const area = preparePack(pack, pack.id, (lat, lon) => [(lon - 126.978) * 88237.38, (37.5665 - lat) * 110950]);
const byId = new Map(area.routes.map(r => [r.id, r]));
assert.equal(area.routes.length, 634);
assert.equal(byId.size, area.routes.length);
assert.equal(pack.shortTurns.length, 147);
const index = JSON.parse(read('public/data/regional-transit/index.json')).regions.find(r => r.id === pack.id);
assert.equal(index.shortTurns, pack.shortTurns.length);
assert.equal(index.routes + index.shortTurns, area.routes.length);
const native = new Map(pack.stops.map((s, i) => [s.id, i]));
const sequence = row => row.stops.map(i => native.get('jeju-' + feed.stops[i][0]));
for (const [id, parent, start, length] of pack.shortTurns) {
  const row = feed.routes.find(r => 'jeju-' + r.id === id);
  const child = byId.get(id);
  assert.deepEqual(row.est, ['stops']);
  assert.equal(child.name, row.no);
  assert.equal(child.kind, row.kind === 'city' ? 'bus' : row.kind);
  assert.equal(child.orderEstimated, true);
  assert.deepEqual(Array.from(child.stops), sequence(row));
  for (const day of ['wd', 'sat', 'sun']) assert.deepEqual(child.service[day], row[day]);
  assert(parent < pack.routes.length);
  assert.equal(child.stops.length, length);
  const full = area.routes[parent].stops;
  assert.equal(child.stops.buffer, full.buffer);
  assert.equal(child.stops.byteOffset, full.byteOffset + start * full.BYTES_PER_ELEMENT);
}
const excluded = feed.routes.filter(r => !byId.has('jeju-' + r.id));
assert.equal(excluded.length, pack.coverage.excluded.estimatedVariants);
for (const row of excluded) {
  const calls = sequence(row);
  assert(!pack.routes.some(r => r.name === row.no && r.stops.some((_, i) =>
    calls.every((stop, j) => r.stops[i + j] === stop))), row.id);
  assert(row.est.includes('stops') && row.wd[2] > 0);
  assert(!['rural', 'village', 'night'].includes(row.kind));
}

// Decode the official source independently of the planner. Each short table
// is exactly zero, one or two known departures. Never add interpolated runs.
function times(day) {
  if (typeof day[2] === 'number') {
    assert([0, 1, 2].includes(day[2]));
    if (day[2] === 1) assert.equal(day[0], day[1]);
    day = day.slice(0, day[2]);
  }
  return day.map(time => {
    const [h, m] = time.split(':').map(Number);
    return h * 60 + m;
  });
}
for (const [day, field, expected] of [[1, 'wd', 144 + 192], [6, 'sat', 383 + 188], [0, 'sun', 380 + 188]]) {
  const seen = new Set();
  let count = 0;
  for (const row of feed.routes) {
    const route = byId.get('jeju-' + row.id);
    if (!route) continue;
    const published = times(row[field] ?? row.wd);
    assert.deepEqual(scheduledDay(route.service, day), { departures: published, estimated: false });
    if (typeof row.wd[2] === 'number') count += published.length;
    for (const t of published) {
      const key = [route.name, route.stops[0], t].join('/');
      assert(!seen.has(key), 'Duplicate departure ' + key);
      seen.add(key);
    }
  }
  assert.equal(count, expected);
}

function board(day) {
  const planner = createPlanner(withCalendar(area, calendar('2026-12-27', day)));
  return (id, minute) => {
    const index = area.routes.findIndex(r => r.id === 'jeju-' + id);
    return planner.board(area.routes[index].stops[0], minute).find(r => r.route === index && r.index === 0);
  };
}
const weekday = board(1);
assert.equal(weekday('1100-a', 360).ended, true);
assert.equal(board(6)('1100-a', 360).depart, 550);
assert.equal(weekday('701-2-a1', 390).depart, 395);
assert.equal(weekday('3001-a2', 1430).depart, 1465);
assert.equal(weekday('3001-a2', 0).depart, 25);
assert.equal(weekday('102-a1', 1287).depart, 1287);
assert.equal(weekday('102-a1', 1288).depart, 1326);
assert.equal(weekday('102-a1', 1327).ended, true);
assert.equal(board(6)('291-a1', 0).ended, true);
assert.equal(board(0)('302-a3', 1303).depart, 1322);
console.log('PASS Jeju regional timetables and overnight service');
