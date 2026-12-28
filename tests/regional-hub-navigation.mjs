import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { calendar, withCalendar } from '../public/phone/transit/calendar.js';
import { findStops } from '../public/phone/transit/directory.js';
import { connections, nearbyConnections } from '../public/phone/transit/connections.js';
import { preparePack } from '../public/phone/transit/catalog.js';
import { createPlanner } from '../public/app-ext/regional-transit/planner.js';
import { joinAreas } from '../public/phone/transit/network.js';
const xy = (lat, lon) => [(lon - 126.978) * 88237.38064104556, (37.5665 - lat) * 110950];
function city(id, day) {
  const raw = JSON.parse(readFileSync(new URL('../public/data/regional-transit/' + id + '.json', import.meta.url), 'utf8'));
  return withCalendar(preparePack(raw, id, xy), calendar('2026-12-27', day));
}
const match = (name, q) => name.toLowerCase().replace(/\s+/g, '').includes(q);
const search = (area, query, kind, role) => findStops(area, area.stops[0], query, s => s, match, kind, role);

// Arrival-only and departure-only platforms share a sign and are closer
// together than the ordinary boarding radius.
const mock = (id, name, lat) => ({
  id, name, source: 'fixture',
  stops: ['Port A', 'Port B', 'Port C'].map((label, i) => ({
    id: id + '-' + i, name: label, lat: lat + i * .0001, lon: 129
  })),
  routes: [{ name: 'F', stops: [0, 1, 2] }, { name: 'R', stops: [2, 0], departures: [] }],
  hubs: [['port', 'Pier', lat, 129]]
});
const prepare = p => preparePack(p, p.id, xy);
const left = prepare(mock('one', 'West', 36));
const right = prepare(mock('two', 'East', 36.01));
const joined = joinAreas(left, right);
const view = joined.views[1];
assert.deepEqual(search(view, 'pier', 'port', 'board').map(([s]) => s.index), [3, 4]);
assert.deepEqual(search(view, 'pier', 'port', 'exit').map(([s]) => s.index), [4, 5]);
assert.equal(search(view, 'two-0', '', 'exit').length, 0);
assert.equal(search(view, 'two-2', '', 'board').length, 0);
assert.equal(createPlanner(joined).plan(3, 5, 600).status, 'ok');
assert.equal(createPlanner(joined).plan(5, 3, 600).status, 'ended');

// Sunday has no departures. Saturday's late run can only be caught at
// the middle platform. The Monday 02:00 run appears in evening searches.
const overnight = { ...left, routes: [{
  stops: [0, 1, 2], offsets: [0, 15, 30], departures: [],
  previousDepartures: [360, 1430], nextDepartures: [120]
}] };
const available = (role, minute) => findStops(overnight, left.stops[0], '', s => s, match,
  'port', role, minute).map(([s]) => s.index);
assert.deepEqual(available('board', 5), [1]);
assert.deepEqual(available('exit', 5), [2]);
assert.deepEqual(available('board', 6), []);
assert.deepEqual(available('exit', 6), []);
assert.deepEqual(available('board', 720), []);
assert.deepEqual(available('board', 1259), []);
assert.deepEqual(available('board', 1260), [0, 1]);
assert.deepEqual(available('exit', 1260), [1, 2]);
assert.deepEqual(available('board', 6), []);

// A regular trip and yesterday's last bus share this pier. Repeated
// minute changes must retain the regular exit without rereading its line.
{
  let reads = 0;
  const line = { get stops() { reads++; return [0, 1]; } };
  const mixed = { ...left, routes: [line, ...overnight.routes] };
  const pier = (role, minute) => findStops(mixed, left.stops[0], 'pier', s => s, match,
    'port', role, minute).map(([s]) => s.index);
  assert.deepEqual(pier('', 5), [0, 1, 2]);
  assert.equal(reads, 0);
  assert.deepEqual(pier('board', 5), [0, 1]);
  assert.deepEqual(pier('exit', 5), [1, 2]);
  assert.deepEqual(pier('board', 6), [0]);
  assert.deepEqual(pier('exit', 6), [1]);
  assert.deepEqual(pier('', 6), [0, 1, 2]);
  assert.deepEqual(pier('exit', 1260), [1, 2]);
  assert.deepEqual(pier('board', 5), [0, 1]);
  assert.equal(reads, 1);
}

// Fourteen closer partial matches once made the village itself impossible
// to select even by typing its entire name.
{
  const area = city('kr-chungcheong-dangjin', 1);
  const results = search(area, '합 덕', '', 'exit');
  assert.equal(results.length, 14);
  const [village, distance] = results[0];
  assert.equal(village.id, 'dangjin-TSB300001693');
  assert.ok(results[1][1] < distance);
  assert.equal(createPlanner(area).plan(0, village.index, 375).arrive, 467);
  const translated = name => name === village.name ? 'Hapdeok' : 'Hapdeok road';
  const byDisplay = findStops(area, area.stops[0], 'HAP DEOK', translated, match, '', 'exit');
  assert.equal(byDisplay[0][0], village);
  assert.equal(new Set(byDisplay.map(([s]) => s)).size, 14);
  const codes = findStops(area, area.stops[0], village.id, () => village.id, match, '', 'exit');
  assert.equal(codes[0][0], village, 'an exact platform code wins over displayed names');
}

// A full municipal facility name need not be the name painted on the bay.
const jeju = city('kr-jeju-jeju', 1);
const matches = search(jeju, '제주항연안여객터미널', 'port', 'board');
assert(matches.some(([s]) => s.name === '제주연안여객터미널'));
assert.equal(search(jeju, '제주연안여객터미널', 'coach', 'board').length, 0);
assert(search(jeju, '성산포항', 'port', 'exit').some(([s]) => s.name === '성산항'));

// Query the planner with an actual directory hit under two service days.
for (const [day, expected] of [[1, 360], [0, 370]]) {
  const area = day === 1 ? jeju : city('kr-jeju-jeju', day);
  const ri = area.routes.findIndex(r => r.id === 'jeju-320-a');
  const route = area.routes[ri];
  const first = area.stops[route.stops[0]];
  const [[origin]] = search(area, first.id, '', 'board');
  assert.equal(origin, first);
  const board = createPlanner(area).board(origin.index, 300);
  assert.equal(board.find(entry => entry.route === ri && entry.index === 0).depart, expected);
}

// Two data sources for one rail station should retain its lines even when
// the station hall, rather than the schedule point, is nearest to the stop.
const gangneung = city('kr-gangwon-gangneung', 1);
assert(search(gangneung, '강릉역', 'rail', 'exit').some(([s]) => s.name === '강릉역건너편'));
const hall = gangneung.hubs.find(h => h[0] === 'station' && h[1] === '강릉');
const [x, z] = xy(hall[2], hall[3]);
const points = connections(xy, [hall, hall, ['station', '강릉역', hall[2] + .02, hall[3]]]);
assert.equal(points.filter(p => p.x === x && p.z === z && p.kind === 'station').length, 1);
const nearest = nearbyConnections({ x, z }, points).find(c => c.point.kind === 'station');
assert.equal(nearest.meters, 0);
assert(nearest.point.detail);
assert.equal(points.at(-1).detail, '');
assert.equal(nearbyConnections({ x: NaN, z }, points).length, 0);
console.log('PASS directional hub search, joined IDs, Jeju calendar, ferry aliases and station lines');
