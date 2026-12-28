// Build-time adapter. A coach path contains many highway guide points that
// cannot be boarded. A single index row can have one or two baked directions.
// Only actual route IDs in the shipped tiles prove a direction is playable.
import { readFileSync } from 'node:fs';
import { COACH, EST, departures, joinCoach } from '../../public/traffic-ext/bus-net.js';
import { SPEED } from '../../public/traffic-ext/bus-service.js';

const read = file => JSON.parse(readFileSync(new URL('../../public/bus/coach/' + file, import.meta.url), 'utf8'));
const types = { highway: '고속', intercity: '시외', airport: '공항' };
const daily = 0b1111111;

function patterns(index) {
  const patterns = new Map();
  for (const key of index.t) {
    const tile = read('t_' + key + '.json');
    // Each fragment starts with the distance from its route origin. The
    // shared tile reader can recover it independently of the loading order.
    // Skip pure geometry so this bake retains only the passenger stops.
    tile.w = tile.w.filter(([path]) => path.some(i => tile.s[i][4] !== undefined));
    if (!tile.w.length) continue;
    for (const [id, part] of joinCoach(index, [tile])) {
      const route = patterns.get(id);
      if (route) {
        for (const s of part.stops) if (!s.via) route.stops.push(s);
      } else {
        part.stops = part.stops.filter(s => !s.via);
        patterns.set(id, part);
      }
    }
  }
  return patterns;
}

function offsets(index, route) {
  const { id, calls, stops, kind } = route;
  if (!COACH.has(kind) || calls.length < 2 || calls.length !== stops.length) {
    throw Error('Incomplete coach service ' + id);
  }
  stops.sort((a, b) => a.i - b.i);
  let previous = -1;
  return stops.map((s, i) => {
    if (s.name !== index.s[calls[i]]?.[0] || !Number.isFinite(s.d) ||
        (i ? s.i <= stops[i - 1].i || s.d < stops[i - 1].d : s.i !== 0 || s.d !== 0)) {
      throw Error('Invalid passenger call ' + i + ' on ' + id);
    }
    // The physical fleet uses metres per second including time at stops.
    // Keep consecutive bays distinct even when both round to one minute.
    previous = Math.max(previous + 1, Math.round(s.d / (60 * SPEED[kind])));
    return previous;
  });
}

export function buildCoach() {
  const index = read('index.json');
  const routes = patterns(index);
  const stops = index.s, trips = [];
  for (let direction = 0; direction < index.r.length * 2; direction++) {
    const route = routes.get('coach:' + direction);
    if (!route) {
      if ((direction & 1) && !routes.has('coach:' + (direction - 1))) {
        throw Error('Missing coach paths for row ' + (direction >> 1));
      }
      continue;
    }
    const times = offsets(index, route);
    const line = types[route.kind] + ' ' + route.no;
    const schedule = route.wd, runs = departures(schedule);
    if (!runs.length) throw Error('No operating times for ' + route.id);
    // Reverse runs reuse an outbound timetable, never an independent
    // observation. A count can establish both bounds, not any middle time.
    const uncertain = !!(direction & 1) || !!(route.est & EST.hours)
      || (runs.length === 1 && schedule[0] !== schedule[1]);
    for (const [i, time] of runs.entries()) {
      const origin = Math.round(time);
      if (!Number.isFinite(time) || time < 0 || time >= 2880) throw Error('Invalid coach departure ' + route.id);
      const departureEstimated = uncertain || (schedule.length === 3 && i > 0 && i < runs.length - 1);
      const calls = route.calls.map((stop, j) => [stop, origin + times[j], origin + times[j]]);
      trips.push({ line, days: daily, calls, estimated: true, departureEstimated, travelEstimated: true });
    }
  }
  const source = 'Korean Wikipedia terminal tables (CC BY-SA 4.0, data/bus/coach/pages.tsv), MOLIT stops 15067528, ' +
    'OpenStreetMap contributors (ODbL). Daily game service. Times between calls, reverse departures and ' +
    'interpolated departures are estimates. Terminal lists can be incomplete or outdated.';
  return { stops, trips, source };
}
