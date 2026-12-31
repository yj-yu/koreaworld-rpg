// The full-run destination in the registry is not the turnaround label.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { nationalStops, officialRoutes } from '../scripts/bus/lib.mjs';
import { placeStop } from '../scripts/lib/bus-place.mjs';
import { xz } from '../scripts/lib/korea-cells.mjs';
import { joinTiles } from '../public/traffic-ext/bus-net.js';
import { withCalendar } from '../public/phone/transit/calendar.js';
import { createPlanner } from '../public/app-ext/regional-transit/planner.js';

const json = file => JSON.parse(readFileSync(new URL('../' + file + '.json', import.meta.url)));
const routes = new Map(officialRoutes().map(r => [r.id, r]));
const stops = new Map(nationalStops().map(s => [s.id, s]));
const dir = 'public/bus/gangwon/';
const traffic = joinTiles(json(dir + 'index').map(key => json(dir + 't_' + key)));

function checkPlatform(expected, source, point, kerb) {
  const { id, name, lat, lon } = stops.get(expected);
  assert.deepEqual(source, [id, name, lat, lon]);
  assert(point.id.endsWith('-' + id));
  assert.deepEqual([point.name, point.lat, point.lon], [name, lat, lon]);
  const [x, z] = xz(lon, lat), placed = placeStop(x, z);
  const position = typeof placed === 'string' ? { x, z } : placed;
  assert.equal(kerb.name, name);
  assert(Math.hypot(kerb.x - position.x, kerb.z - position.z) < 0.08, name);
}

for (const slug of ['taebaek', 'hongcheon']) {
  const local = json('data/bus/routes/gangwon/' + slug);
  const phone = json('public/data/regional-transit/kr-gangwon-' + slug);
  const pack = withCalendar(phone, { yesterday: 1, today: 2, tomorrow: 3 });
  const planner = createPlanner(pack);
  let count = 0;
  for (const line of local.routes) {
    const registered = routes.get(line.id);
    if (!registered) continue;
    const trip = phone.routes.find(r => r.id === slug + '-' + line.id);
    const run = traffic.get(slug + ':' + line.id);
    if (line.id === '254000020') {
      // The checked-in 13-5 only describes the outward leg to Panmun-ri.
      // Do not invent a return to the registry's full-run destination.
      assert.equal(phone.stops[trip.stops.at(-1)].name, '판문리마을회관');
      assert.equal(run.stops.at(-1).name, '판문리마을회관');
      continue;
    }
    assert.equal(registered.no, line.no);
    checkPlatform(registered.fromId, local.stops[line.stops[0]], phone.stops[trip.stops[0]], run.stops[0]);
    checkPlatform(registered.toId, local.stops[line.stops.at(-1)], phone.stops[trip.stops.at(-1)], run.stops.at(-1));
    const atOrigin = stop => planner.board(stop, 0, (r, i) => r.id === trip.id && i === 0);
    assert.equal(atOrigin(trip.stops[0]).length, 1);
    assert.equal(atOrigin(trip.stops.at(-1)).length, 0);
    assert(!trip.stops.some((s, i) => i && s === trip.stops[i - 1]));
    if (line.turn != null) {
      assert.equal(phone.stops[trip.stops[trip.turn]].name, local.stops[line.stops[line.turn]][1]);
      assert.equal(run.stops[run.turn].name, phone.stops[trip.stops[trip.turn]].name);
    }
    count++;
  }
  assert.equal(count, slug === 'taebaek' ? 22 : 13);
  console.log(slug, count, 'registered routes agree across source, traffic and phone');
}
