// The heavy timetable and stop index stay in the worker. Walking distances
// allow for corners. Wait, transfer and weather costs are model estimates.
import { WALK_M_PER_MIN } from './daily-life.js';
import { crowdLevel } from '../journey/seoul-transit-core.js';

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const walk = (a, b) => dist(a, b) * 1.2 / WALK_M_PER_MIN;
const byCost = (a, b) => a.cost - b.cost;
const duration = legs => legs.reduce((sum, leg) => sum + leg.wait + leg.minutes, 0);
const walkLeg = (from, to) => ({ mode: 'walk', wait: 0, minutes: walk(from, to), points: [from, to] });
const label = name => /역$/.test(name) ? name : name + '역';

// Seoul bus offsets use the fixed origin from scripts/build-seoul-transit-real.mjs.
// Only geographic coordinates cross the worker boundary.
const kx = 88237.38064104556, kz = 110950;
const point = ({lat, lon, label, id}) => ({lat, lon, label, id, x: (lon - 126.978) * kx, z: (37.5665 - lat) * kz});
const busPoint = s => ({ x: s.x, z: s.z, lat: 37.5665 - s.z / kz, lon: 126.978 + s.x / kx, label: s.name, stop: s.i });
const publicPoint = ({lat, lon, label, id, stop}) => ({lat, lon, label, id, stop});

export function createCommutePlanner(rail, bus, timetable) {
  const entry = new Map(), centers = new Map();
  for (const [id, s] of rail?.stations || []) {
    const name = label(s.name);
    const center = point({ ...s, label: name });
    centers.set(id, center);
    // Match the station model's placement before choosing the closest exit.
    // Leave survey coordinates intact for line assignment and signage.
    entry.set(id, s.exits?.length ? s.exits.map(([lat, lon], i) => {
      const pin = s.site?.pins?.[i];
      if (pin) { lat -= pin[1] / kz; lon += pin[0] / kx; }
      return point({lat, lon, id, label: name});
    }) : [center]);
  }
  const nearest = (id, target) => entry.get(id).reduce((a, b) => dist(a, target) <= dist(b, target) ? a : b);

  function platforms(p, radius = 1700) {
    if (!rail) return [];
    if (p.id) return centers.has(p.id) ? [p] : [];
    return rail.near(p.lat, p.lon, 7, radius + 360).map(({station}) => nearest(station.id, p))
      .filter(a => dist(a, p) <= radius).sort((a, b) => dist(a, p) - dist(b, p));
  }

  // Consider a real, ordered pair of stops, never the first two matching names.
  // The callback also lets a short initial ride feed a station outside walk range.
  function buses(from, minute, visit) {
    if (!bus || from.id) return;
    const starts = from.stop != null ? [[0, bus.stops[from.stop]]] : bus.near(from.x, from.z, 550).slice(0, 14);
    for (const [, s] of starts) {
      if (!s) continue;
      const a = busPoint(s), approach = walkLeg(from, a), ready = minute + approach.minutes;
      for (const row of bus.arrivals(s, Math.ceil(ready))) {
        if (row.wait == null || row.wait > 40) continue;
        const {route, index} = row, wait = Math.ceil(ready) - ready + row.wait;
        for (let j = index + 1; j < route.seq.length; j++) {
          const minutes = bus.rideMinutes(route, index, j);
          if (minutes == null || minutes > 120) break;
          const stop = bus.stops[route.seq[j]];
          if (!stop || minutes <= 0) continue;
          visit(stop, approach.minutes + wait + minutes, () => [approach, {
            mode: 'bus', line: route.no, wait, minutes,
            points: route.seq.slice(index, j + 1).map(i => busPoint(bus.stops[i])),
            offsets: Array.from({ length: j - index + 1 }, (_, k) => k ? bus.rideMinutes(route, index, index + k) : 0),
          }]);
        }
      }
    }
  }
  return function plan({from: start, to: end, minute, day, rain}) {
    if (![start?.lat, start?.lon, end?.lat, end?.lon, minute].every(Number.isFinite) || (!rail && !bus)) return null;
    const from = { ...point(start), stop: start.stop }, to = point(end);
    const direct = dist(from, to), walkWeight = rain ? 1.55 : 1.15;
    let best;
    function consider(legs, penalty = 0) {
      const minutes = duration(legs), rides = legs.filter(l => l.mode !== 'walk');
      const walking = duration(legs.filter(l => l.mode === 'walk')), transfers = Math.max(0, rides.length - 1);
      const cost = minutes + (walkWeight - 1) * walking + transfers * 2 + penalty;
      if (Number.isFinite(cost) && (!best || cost < best.cost)) best = { legs, minutes, transfers, cost };
    }
    // An uncovered endpoint needs the old local fallback. A known service gap
    // can still be walked. Do not invent a bus outside its operating hours.
    const arrivals = platforms(to).slice(0, 2);
    const departures = from.stop != null ? [] : platforms(from).slice(0, 2);
    const covered = (arrivals.length || bus?.near(to.x, to.z, 750).length)
      && (departures.length || bus?.near(from.x, from.z, 750).length);
    if (!covered) return null;
    consider([walkLeg(from, to)]);
    if (direct > 350) {
      const approaches = departures.map(a => ({ a, legs: [walkLeg(from, a)] }));
      const feed = new Map();
      // Only build the small transfer index for a long walk to a station.
      const long = !departures.length || dist(from, departures[0]) > 500;
      if (long && rail && bus && !from.id) {
        for (const {station} of rail.near(from.lat, from.lon, 12, 3700)) {
          const center = centers.get(station.id);
          for (const [, s] of bus.near(center.x, center.z, 420)) {
            const bp = busPoint(s), a = nearest(station.id, bp);
            if (dist(a, bp) > 220 || dist(a, from) <= 500) continue;
            // A stop can serve entrances to two different stations.
            if (!feed.has(s.i)) feed.set(s.i, []);
            feed.get(s.i).push(a);
          }
        }
      }
      const feeders = new Map();
      buses(from, minute, (s, elapsed, make) => {
        if (dist(to, s) <= 550 && elapsed < best.cost) consider([...make(), walkLeg(busPoint(s), to)]);
        const entries = feed.get(s.i);
        if (!entries || elapsed > 35) return;
        for (const a of entries) {
          const cost = elapsed + walk(s, a) + dist(a, to) / 500;
          if (cost < (feeders.get(a.id)?.cost ?? Infinity))
            feeders.set(a.id, { cost, a, legs: [...make(), walkLeg(busPoint(s), a)] });
        }
      });
      approaches.push(...[...feeders.values()].sort(byCost).slice(0, 2));
      for (const { a, legs } of approaches) for (const b of arrivals) {
        if (a.id === b.id) continue;
        const ready = minute + duration(legs);
        const result = rail.route(a.id, b.id, { minute: ready, day });
        if (!result?.legs.length) continue;
        const travel = result.legs.map(leg => ({
          mode: 'rail', line: rail.lines.get(leg.line)?.name || leg.line, wait: leg.wait, minutes: leg.minutes,
          points: leg.ids.map(id => centers.get(id)), offsets: leg.offsets,
        }));
        travel[0].points[0] = a;
        travel.at(-1).points[travel.at(-1).points.length - 1] = b;
        const name = rail.stations.get(a.id).name;
        const pressure = timetable && crowdLevel(timetable.hourAt([result.legs[0].line], name, Math.floor(ready / 60) % 24), timetable.q);
        consider([...legs, ...travel, walkLeg(b, to)], pressure === 3 ? 3 : 0);
      }
    }
    for (const leg of best.legs) leg.points = leg.points.map(publicPoint);
    return { ...best, minute, estimated: true };
  };
}
