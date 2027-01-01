// A service number alone is not a route ID. Test both directions with
// registry rows and actual timetable, passenger and traffic consumers.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { nationalStops, officialRoutes } from '../scripts/bus/lib.mjs';
import { withCalendar } from '../public/phone/transit/calendar.js';
import { createPlanner } from '../public/app-ext/regional-transit/planner.js';
import { joinTiles, dayOf, departures } from '../public/traffic-ext/bus-net.js';
import { xz } from '../scripts/lib/korea-cells.mjs';
import { placeStop } from '../scripts/lib/bus-place.mjs';

const read = path => JSON.parse(readFileSync(new URL('../' + path + '.json', import.meta.url)));
const source = new Map(officialRoutes().map(row => [row.id, row]));
const platforms = new Map(nationalStops().map(stop => [stop.id, stop]));
const dir = 'public/bus/gyeongbuk/';
const traffic = joinTiles(read(dir + 'index').map(key => read(dir + 't_' + key)));
const cases = {
  sangju: ['358000123', '358000287'],
  uiseong: ['362000027', '362000031', '362000067', '362000152', '362000125', '362000127']
};

function verify(stop, packed, road) {
  assert(packed.id.endsWith('-' + stop.id));
  assert.deepEqual([packed.name, packed.lat, packed.lon], [stop.name, stop.lat, stop.lon]);
  const [x, z] = xz(stop.lon, stop.lat);
  const p = placeStop(x, z), pos = typeof p === 'string' ? { x, z } : p;
  assert.equal(road.name, stop.name);
  assert(Math.hypot(pos.x - road.x, pos.z - road.z) < 0.08, stop.id);
}

for (const [slug, ids] of Object.entries(cases)) {
  const input = read('data/bus/routes/gyeongbuk/' + slug);
  const data = read('public/data/regional-transit/kr-gyeongbuk-' + slug);
  assert.equal(input.routes.length, data.routes.length);
  const lines = new Map(input.routes.filter(r => r.dailyId).map(r => [r.dailyId, r]));
  for (const id of ids) assert(lines.has(id), 'No daily service ' + id);
  for (const day of [0, 2, 6]) {
    const pack = withCalendar(data, { yesterday: (day + 6) % 7, today: day, tomorrow: (day + 1) % 7 });
    const planner = createPlanner(pack);
    const trips = new Map();
    for (const [id, line] of lines) {
      const official = source.get(id);
      const route = pack.routes.find(r => r.id === slug + '-' + line.id);
      const road = traffic.get(slug + ':' + line.id);
      assert.equal(line.no, official.no);
      assert.equal(road.no, official.no);
      assert(route.orderEstimated);
      assert.deepEqual(route.departures, departures(dayOf(road, day)).map(Math.round));
      assert.equal(route.departures.length, official.daily[2]);
      if (day === 2) {
        verify(platforms.get(official.fromId), pack.stops[route.stops[0]], road.stops[0]);
        verify(platforms.get(official.toId), pack.stops[route.stops.at(-1)], road.stops.at(-1));
      }
      if (!ids.includes(id)) continue;
      const start = route.stops[0], end = route.stops.at(-1);
      const minute = route.departures[0];
      const board = planner.board(start, minute, (r, i) => r.id === route.id && i === 0);
      assert.equal(board[0].depart, minute);
      trips.set(id, { start, end, minute, route });
    }
    if (slug === 'sangju') {
      const out = trips.get('358000123'), back = trips.get('358000287');
      assert.equal(out.end, back.start);
      assert.equal(pack.stops[out.end].id, 'sangju-TSB358000034');
      assert.equal(out.minute, 750);
      assert.equal(back.minute, 840);
      for (const leg of [out, back]) {
        const trip = planner.plan(leg.start, leg.end, leg.minute, { maxTransfers: 0 });
        assert.equal(trip.status, 'ok');
        assert.equal(pack.routes[trip.legs[0].route].id, leg.route.id);
        if (leg === out) assert(trip.arrive < back.minute);
      }
    } else {
      assert.equal(trips.get('362000152').end, trips.get('362000067').start);
      assert.equal(pack.stops[trips.get('362000067').start].id, 'uiseong-TSB362000110');
    }
  }
  console.log(slug, lines.size, 'daily routes verified');
}
