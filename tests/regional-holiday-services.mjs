// Reconcile the rendered board with the national file independently of
// the city compiler. The holiday table and weekday estimator are separate.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { dayOf, EST, joinTiles } from '../public/traffic-ext/bus-net.js';
import { trips } from '../public/traffic-ext/bus-service.js';
import { holidayServices } from '../tools/regional-transit/holiday-services.mjs';
import { calendar, withCalendar } from '../public/phone/transit/calendar.js';
import { createPlanner } from '../public/app-ext/regional-transit/planner.js';

const read = file => readFileSync(new URL('../' + file, import.meta.url));
const source = gunzipSync(read('data/bus/official/routes.tsv.gz')).toString();
const rows = new Map(source.trimEnd().split('\n').map(line => {
  const fields = line.split('\t');
  return [fields[0], fields];
}));
const day = value => {
  const [first, last, count] = value.split(' ');
  return [first, last, Number(count)];
};
const minute = value => Number(value.slice(0, 2)) * 60 + Number(value.slice(3));
// Any fragment can be loaded first as the player moves. Verify each copy
// before joining, then replay the actual service cache across day changes.
const tiles = JSON.parse(read('public/bus/jeolla/index.json')).map(key =>
  JSON.parse(read('public/bus/jeolla/t_' + key + '.json')));
const fragments = Map.groupBy(tiles.flatMap(tile => tile.r), row => row[0]);
const routes = joinTiles(tiles);

const dates = ['2026-05-11', '2026-05-16', '2026-05-17', '2026-05-05'].map(date => calendar(date));
assert.deepEqual(dates.map(d => d.today), [1, 6, 0, 0]);

for (const [slug, county, variants, original, holiday] of [
  ['goheung', '고흥군', 38, 164, 97],
  ['yeongam', '영암군', 3, 19, 14]
]) {
  const input = JSON.parse(read('data/bus/routes/jeolla/' + slug + '.json'));
  const pack = JSON.parse(read('public/data/regional-transit/kr-jeolla-' + slug + '.json'));
  const days = dates.map(date => {
    const area = withCalendar(pack, date);
    return { area, planner: createPlanner(area), sunday: date.today === 0 };
  });
  let partial = 0, changed = 0, weekdays = 0, sundays = 0;
  for (const [index, line] of pack.routes.entries()) {
    const row = input.routes[index];
    assert.equal(line.id, slug + '-' + row.id);
    const { service } = line;
    assert.deepEqual(service.wd, row.wd);
    assert.deepEqual(service.sat, row.sat);
    if (!service.sun) {
      assert.deepEqual(service.est, row.est);
      continue;
    }

    const [, no, city, from, to, , , wd, sat, sun] = rows.get(row.id.slice(2));
    assert.equal(city, county);
    assert.equal(no, line.name);
    assert.equal(pack.stops[line.stops[0]].id, slug + '-' + from);
    assert.equal(pack.stops[line.stops.at(-1)].id, slug + '-' + to);
    assert.equal(sat, wd);
    assert.notEqual(sun, wd);
    const holidayOnly = !wd;
    if (holidayOnly) {
      assert.equal(slug, 'goheung');
      assert.equal(day(sun)[2], 1);
      assert.deepEqual(service.sun, [day(sun)[0]]);
      assert.deepEqual(service.est, ['stops', 'runs', 'hours']);
      assert.equal(row.wd.length, 1);
      partial++;
    } else {
      assert.deepEqual(service.sun, day(sun));
      assert.deepEqual(service.est, ['stops', 'hours']);
      weekdays += day(wd)[2];
      sundays += day(sun)[2];
      changed++;
    }
    const id = slug + ':' + row.id;
    const route = routes.get(id);
    assert.ok(route, id);
    const [start, end, count] = day(sun);
    for (const fragment of fragments.get(id)) {
      assert.deepEqual(fragment[9], [minute(start), minute(end), count], id);
      assert.equal(fragment[6], EST.stops | EST.hours | (holidayOnly ? EST.runs : 0), id);
      assert.equal(fragment[8], 0, id);
    }
    for (const [i, { area, planner, sunday }] of days.entries()) {
      const { yesterday, today, tomorrow } = dates[i];
      const timeline = trips(route, [yesterday, today, tomorrow]);
      const game = timeline.filter(t => t >= 0 && t < 1440).map(Math.round);
      assert.deepEqual(game, area.routes[index].departures, line.id);
      assert.equal(dayOf(route, today)[2], game.length, id);
      const [first, last, runs] = sunday ? day(sun) : holidayOnly ? [row.wd[0], row.wd[0], 1] : day(wd);
      const times = area.routes[index].departures;
      assert.equal(times.length, runs, line.id);
      assert.equal(times[0], minute(first));
      assert.equal(times.at(-1), minute(last));
      const board = t => planner.board(line.stops[0], t).find(e => e.route === index && e.index === 0);
      const opening = board(0);
      assert.equal(opening.depart, minute(first));
      assert.equal(opening.estimated, true);
      assert.equal(opening.last, minute(last));
      assert.equal(board(minute(last)).estimated, true);
      assert.equal(board(minute(last) + 1).ended, true);
    }
  }
  assert.equal(partial, slug === 'goheung' ? 5 : 0);
  assert.deepEqual([changed, weekdays, sundays], [variants, original, holiday]);
}

// A record with no runs can still make two route identities ambiguous.
// Compare the public number, both platforms and the existing working day.
const weekday = ['06:30', '20:20', 18];
const national = {
  id: '332000003', no: '100', city: '고흥군', fromId: 'A', toId: 'B',
  wd: weekday, sat: weekday, sun: ['08:00', '20:20', 9]
};
const line = { id: 'go332000003', no: '100', stops: [0, 1], wd: weekday, est: ['stops'] };
const compile = (changes, override, extra = []) => holidayServices('jeolla', 'goheung', {
  stops: [['A'], ['B']], routes: [{ ...line, ...changes }],
  sources: [{ url: 'https://www.data.go.kr/data/15150451/fileData.do' }]
}, [{ ...national, ...override }, ...extra]);
assert.deepEqual(compile().get(line.id), national.sun);
for (const changes of [{ no: '101' }, { stops: [1, 0] }, { est: ['runs'] }, { wd: ['06:30'] }, { sun: ['12:10'] }]) {
  assert.equal(compile(changes).size, 0);
}
for (const override of [
  { city: '영암군' }, { toId: 'C' }, { fromId: 'C' }, { sat: null }, { sun: null },
  { sun: ['08:00', '20:20', 1] }, { sun: ['20:20', '08:00', 2] }, { sun: ['08:00', '08:00', 0] }
]) assert.equal(compile({}, override).size, 0);
const sibling = { ...national, id: '332000004', no: '100-1', wd: null, sat: null, sun: null };
assert.equal(compile({}, {}, [sibling]).size, 0);
console.log('PASS Goheung and Yeongam, 41 complete and 5 holiday-only tables, 183 weekday and 111 holiday departures');
