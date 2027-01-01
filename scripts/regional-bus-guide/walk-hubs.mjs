// Additional search hints for opposite bays. Never replace a shared-stop
// hint or infer a timetable. The phone still resolves both legs, including
// operating days, against the current route tiles for the actual endpoints.
import { dayOf } from '../../public/traffic-ext/bus-net.js';
import { cell } from '../../public/app-ext/regional/access/local-hubs.js';

function serviceDays(route) {
  let mask = 0;
  for (const day of [1, 6, 0]) {
    const schedule = dayOf(route, day);
    const runs = schedule && (schedule.length === 3 ? schedule[2] > 0 : schedule.some(m => m >= 0 && m <= 2879));
    mask = mask * 2 + Number(!!runs);
  }
  return mask;
}

// Use the scheduled line, direction and stop name together. A junction
// can have several stop names at identical rounded coordinates.
function stopsByName(routes) {
  const names = new Map();
  for (const route of routes) {
    const { no, turn, stops } = route;
    const days = serviceDays(route);
    if (!days || !no) continue;
    const path = stops.map(({ x, z, name }) => {
      x = Math.round(x);
      z = Math.round(z);
      if (!name?.trim()) return null;
      if (!names.has(name)) names.set(name, []);
      const group = names.get(name);
      let point = group.find(p => p.x === x && p.z === z);
      if (!point) {
        point = { x, z, incoming: new Map(), outgoing: new Map() };
        group.push(point);
      }
      return point;
    });
    // A route fragment with missing calls is not evidence of a through
    // ride. A turnaround can be a destination or a boarding point.
    for (const step of [1, -1]) {
      const seen = new Set();
      let prev;
      for (let i = step > 0 ? 0 : path.length - 1; i >= 0 && i < path.length; i += step) {
        const point = path[i], index = stops[i].i;
        if (prev !== index - step) seen.clear();
        prev = index;
        if (!point) {
          seen.clear();
          continue;
        }
        const links = step === 1 ? point.incoming : point.outgoing;
        for (const tile of seen) {
          if (!links.has(tile)) links.set(tile, new Map());
          const lines = links.get(tile);
          lines.set(no, (lines.get(no) || 0) | days);
        }
        if (turn > 0 && index === turn) seen.clear();
        seen.add(cell(point.x, point.z));
      }
    }
  }
  return names;
}

function combinations(incoming, outgoing) {
  let count = 0;
  for (const [a, first] of incoming) for (const [b, second] of outgoing) {
    if (a !== b && (first & second)) count++;
  }
  return count;
}

export function walkingHints(routes, hints, walks, clear) {
  for (const group of stopsByName(routes).values()) {
    if (group.length < 2) continue;
    for (const a of group) for (const b of group) {
      if (a === b) continue;
      const gap = Math.hypot(a.x - b.x, a.z - b.z);
      if (gap > 100) continue;
      let open;
      for (const [start, incoming] of a.incoming) {
        for (const [end, outgoing] of b.outgoing) {
          if (start === end || hints.get(start)?.has(end)) continue;
          const current = walks.get(start)?.get(end);
          // Give a single retry to the stop serving the most compatible
          // line pairs, then prefer the shorter walk.
          const score = combinations(incoming, outgoing);
          if (!score || current && (current.score > score || current.score === score && current.gap <= gap)) continue;
          open ??= clear(a, b);
          if (!open) break;
          if (!walks.has(start)) walks.set(start, new Map());
          walks.get(start).set(end, { x: a.x, z: a.z, score, gap });
        }
        if (open === false) break;
      }
    }
  }
}
