import { previousRun } from './service.js';
import { prepare, ride, CHANGE, walkMinutes } from './route.js';

export { prepare };

// A reverse label records the latest time we can board the next vehicle.
// Put each interchange walk immediately after alighting in the itinerary.
function journey(label) {
  const legs = [];
  let walking = 0, transfers = -1;
  for (let at = label; at.next; at = at.next) {
    if (at.leg) {
      legs.push(at.leg);
      transfers++;
    } else {
      const depart = legs.at(-1).arrive;
      walking += at.meters;
      legs.push({ mode: 'walk', from: at.id, to: at.next.id, meters: at.meters,
        depart, arrive: depart + walkMinutes(at.meters), estimated: true });
    }
  }
  return { depart: label.time, arrive: legs.at(-1).arrive, walking, transfers, legs };
}

export function arrivals(data, tables, query) {
  return latest(prepare(data, tables, true), query);
}

export function latest(graph, query) {
  return scan(graph, query).map(journey);
}

function validate(n, { from, to, weekday, minute, mode = 'any', transfers = 2, maxWalk = 750 }) {
  for (const [v, max] of [[from, n - 1], [to, n - 1], [weekday, 6], [minute, 1439], [transfers, 3], [maxWalk, 750]]) {
    if (!Number.isInteger(v) || v < 0 || v > max) throw RangeError('Invalid journey');
  }
  if (!['coach', 'rail', 'any'].includes(mode)) throw RangeError('Invalid mode');
}

// Nearby endpoints share a scan per destination. The single-origin cutoff
// is unsafe there: a later departure at one station says nothing about another.
function scan(graph, query, origins, boarding) {
  const { n, paths, offset, entries, rowAt, rail } = graph;
  validate(n, query);
  const { from, to, weekday, minute, mode = 'any', transfers = 2, maxWalk = 750 } = query;
  if (!origins && from === to) return [];
  const floor = minute - 1440, results = [];
  // Separate labels prevent consecutive walks. Only a vehicle can begin
  // or end a journey, and only a vehicle can precede another walk.
  const best = new Float64Array(n).fill(-Infinity);
  best[to] = minute;
  const onward = best.slice();
  let front = new Map([[to, { id: to, time: minute }]]);
  for (let round = 0; round <= transfers && front.size; round++) {
    const last = round === transfers;
    const rides = new Map();
    for (const [id, next] of front) {
      const kind = id >= rail ? 'rail' : 'coach';
      if (mode !== 'any' && mode !== kind) continue;
      const deadline = next.time - (round ? CHANGE : 0);
      if (deadline < floor || (!origins && deadline <= best[from])) continue;
      for (let k = offset[id] * 2; k < offset[id + 1] * 2; k += 2) {
        if (last && boarding && !boarding[entries[k]]) continue;
        const row = rowAt(entries[k]), j = entries[k + 1], { calls, base } = row;
        let i = j - 3;
        if (last) {
          if (origins) {
            while (i >= 0 && !origins.has(base + calls[i])) i -= 3;
          } else {
            while (i >= 0 && base + calls[i] !== from) i -= 3;
          }
          if (i < 0) continue;
        }
        const start = previousRun(row, weekday, floor - calls[i + 2], deadline - calls[j + 1]);
        for (; i >= 0; i -= 3) {
          const time = start + calls[i + 2], origin = base + calls[i];
          if (time < floor || (!origins && time <= best[from])) break;
          if (time <= best[origin] || (last && origins && !origins.has(origin))) continue;
          best[origin] = time;
          rides.set(origin, { id: origin, time, next, leg: ride(row, i, j, start, kind) });
        }
      }
    }
    if (origins) {
      for (const [id, label] of rides) if (origins.has(id)) results.push(label);
    } else if (rides.has(from)) results.push(rides.get(from));
    if (round === transfers) break;
    front = new Map();
    for (const [id, at] of rides) {
      if (!origins && at.time <= best[from]) continue;
      if (at.time > onward[id]) {
        onward[id] = at.time;
        front.set(id, at);
      }
      if (!maxWalk || mode !== 'any') continue;
      for (const [other, meters] of paths[id]) {
        if ((!origins && other === from) || meters > maxWalk) continue;
        const time = at.time - walkMinutes(meters);
        if (time <= onward[other]) continue;
        onward[other] = time;
        front.set(other, { id: other, time, meters, next: at });
      }
    }
  }
  return results.reverse();
}

// A direct alternative only needs the incoming calls of each destination.
// Keep the latest occurrence per origin, then build legs for the three
// winners without allocating station-wide labels or rescanning the route.
function directOptions({ offset, entries, rowAt, rail }, query, origins, targets) {
  const { weekday, minute } = query, floor = minute - 1440;
  const best = new Map(), options = [];
  for (const [to, toMeters] of targets) {
    best.clear();
    for (let k = offset[to] * 2; k < offset[to + 1] * 2; k += 2) {
      const row = rowAt(entries[k]), j = entries[k + 1], { calls, base } = row;
      let start;
      for (let i = j - 3; i >= 0; i -= 3) {
        const from = base + calls[i];
        if (!origins.has(from) || from === to || (from === query.from && to === query.to)) continue;
        // The latest service meeting the deadline is shared by all
        // earlier calls. Avoid a calendar lookup on unrelated lines.
        start ??= previousRun(row, weekday, floor - calls[i + 2], minute - calls[j + 1]);
        const depart = start + calls[i + 2];
        if (depart < floor) break;
        const prior = best.get(from);
        if (prior && prior.depart >= depart) continue;
        best.set(from, { from, to, fromMeters: origins.get(from), toMeters, depart, row, i, j, start });
      }
    }
    // Match the reverse scan's order for exact departure and distance ties.
    if (!best.size) continue;
    options.push(...Array.from(best.values()).reverse());
    options.sort(rank);
    if (options.length > 3) options.length = 3;
  }
  return options.map(({ from, to, fromMeters, toMeters, depart, row, i, j, start }) => {
    const leg = ride(row, i, j, start, to >= rail ? 'rail' : 'coach');
    return { from, to, fromMeters, toMeters,
      journey: { depart, arrive: leg.arrive, walking: 0, transfers: 0, legs: [leg] } };
  });
}

const distance = p => p.fromMeters + p.toMeters;
const rank = (a, b) => b.depart - a.depart || distance(a) - distance(b);

// On a dense destination search, share a boarding filter across the final
// reverse rounds. The packed index can mark lines without decoding runs or
// allocating timetable views for every service passing an interchange.
function boardingLines(graph, origins) {
  const lines = new Uint8Array(graph.rows.length);
  const eligible = new Uint8Array(graph.n);
  for (const stop of origins.keys()) eligible[stop] = 1;
  graph.visit(0, (stop, id) => {
    if (eligible[stop]) lines[id] = 1;
  });
  return lines;
}

// As with departure alternatives, the deadline applies at the substitute
// terminal. Distances to the requested stops are shown separately.
export function nearbyDeadlines(data, graph, query) {
  validate(graph.n, query);
  if (query.from === query.to) return [];
  function nearby(id, opposite) {
    const [, x, z] = data.stops[id];
    const found = new Map();
    data.stops.forEach(([, sx, sz], i) => {
      // Overlapping catchments must not turn a trip around by boarding
      // at the requested destination or alighting back at the origin.
      if (i === opposite) return;
      if (query.mode && query.mode !== 'any' && query.mode !== (i >= graph.rail ? 'rail' : 'coach')) return;
      const meters = Math.hypot(x - sx, z - sz);
      if (meters <= 5000) found.set(i, Math.round(meters));
    });
    return found;
  }
  const origins = nearby(query.from, query.to), options = [];
  if (!origins.size) return options;
  const targets = [...nearby(query.to, query.from)].filter(([id]) => graph.offset[id] < graph.offset[id + 1])
    .sort((a, b) => a[1] - b[1] || Number(b[0] === query.to) - Number(a[0] === query.to));
  if (query.transfers === 0) return directOptions(graph, query, origins, targets);
  const boarding = targets.length > 8 ? boardingLines(graph, origins) : null;
  for (const [to, toMeters] of targets) {
    const seen = new Set();
    for (const label of scan(graph, { ...query, to }, origins, boarding)) {
      const from = label.id;
      if (seen.has(from) || (from === query.from && to === query.to)) continue;
      seen.add(from);
      options.push({ from, to, fromMeters: origins.get(from), toMeters, depart: label.time });
    }
  }
  options.sort(rank);
  // Reconstruct only the shortlist. A shared scan can include a walk
  // back to the chosen origin or select a different equal-time connection.
  const found = [];
  for (const { from, to, fromMeters, toMeters, depart } of options.slice(0, 8)) {
    if (found.length >= 3 && depart < found[2].journey.depart) break;
    const [trip] = latest(graph, { ...query, from, to });
    if (!trip) continue;
    found.push({ from, to, fromMeters, toMeters, journey: trip });
    found.sort((a, b) => b.journey.depart - a.journey.depart ||
      distance(a) - distance(b) || a.journey.transfers - b.journey.transfers);
    if (found.length > 3) found.pop();
  }
  return found;
}
