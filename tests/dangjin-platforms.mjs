// Compare the game timetable and its terminal boards with the registered
// directions. Janggohang and Yongmuchihang are distinct destinations.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { officialRoutes } from '../scripts/bus/lib.mjs';
import { createPlanner } from '../public/app-ext/regional-transit/planner.js';
import { withCalendar } from '../public/phone/transit/calendar.js';

const read = path => JSON.parse(readFileSync(new URL('../' + path, import.meta.url)));
const input = read('data/bus/routes/chungcheong/dangjin.json');
const pack = read('public/data/regional-transit/kr-chungcheong-dangjin.json');
const registered = new Map(officialRoutes().map(r => [r.id, r]));
const published = input.routes.filter(r => r.dailyId);
assert.equal(pack.routes.length, input.routes.length);
for (const [no, source] of [['142', '300000001'], ['143', '300000002'],
  ['147', '300000037'], ['523', '300000491']]) {
  assert(published.some(r => r.no === no && r.dailyId === source), 'Missing Dangjin ' + no);
}
const minute = text => {
  const [hour, min] = text.split(':').map(Number);
  return 60 * hour + min;
};
for (const today of [0, 2, 6]) {
  const db = withCalendar(pack, { today, yesterday: (today + 6) % 7, tomorrow: (today + 1) % 7 });
  const planner = createPlanner(db);
  const byId = new Map(db.routes.map(r => [r.id, r]));
  for (const line of published) {
    const source = registered.get(line.dailyId);
    const route = byId.get('dangjin-' + line.id);
    assert.equal(source.city, '당진시');
    assert.equal(source.no, line.no);
    assert(route.orderEstimated);
    const first = route.stops[0], last = route.stops.at(-1);
    assert.equal(db.stops[first].id, 'dangjin-' + source.fromId);
    assert.equal(db.stops[last].id, 'dangjin-' + source.toId);
    const [open, close, runs] = source.daily;
    assert.equal(route.departures.length, runs);
    assert.equal(route.departures[0], minute(open));
    assert.equal(route.departures.at(-1), minute(close));
    const board = t => planner.board(first, t, (r, i) => r === route && i === 0)[0];
    for (const time of route.departures) {
      const row = board(time);
      assert.equal(row.depart, time);
      assert.equal(row.last, minute(close));
      assert.equal(row.estimated, time !== minute(open) && time !== minute(close));
    }
    const closed = board(minute(close) + 1);
    assert.equal(closed.ended, true);
    assert.equal(closed.depart, null);
    assert.equal(closed.last, minute(close));
  }
}
console.log('Dangjin registered service checks', published.length);
