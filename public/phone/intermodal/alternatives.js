import { nextRun } from './service.js';
import { search, CHANGE, walkMinutes } from './route.js';

const radius = 5000;
const budget = 8;

// When transfers or walks are off, the two networks are disjoint. Check
// only the in-memory coordinates before offering a second timetable download.
export function otherNetwork({ stops, modes }, { from, to, mode, transfers, maxWalk }) {
  const rail = modes[1].base;
  if (from === to || (transfers !== 0 && maxWalk !== 0)) return;
  const isRail = from >= rail;
  if ((to >= rail) !== isRail || mode !== (isRail ? 'rail' : 'coach')) return;
  const [, ax, az] = stops[from], [, bx, bz] = stops[to];
  let first = -1, last = -1;
  for (let i = isRail ? 0 : rail, end = isRail ? rail : stops.length; i < end; i++) {
    const [, x, z] = stops[i];
    if (Math.hypot(x - ax, z - az) <= radius) {
      if (last !== -1 && last !== i) return isRail ? 'coach' : 'rail';
      if (first === -1) first = i;
    }
    if (Math.hypot(x - bx, z - bz) <= radius) {
      if (first !== -1 && first !== i) return isRail ? 'coach' : 'rail';
      if (last === -1) last = i;
    }
  }
}

function candidates(directory, graph, query, origin) {
  const id = origin ? query.from : query.to;
  const opposite = origin ? query.to : query.from;
  const [, x, z] = directory.stops[id];
  const stops = [];
  // Filter arrivals independently of departures. A terminal may only
  // have incoming service. Restrict calendar checks to nearby platforms
  // and stop checking each platform after its first usable arrival.
  const incoming = origin || query.transfers === 0 ? null : new Uint8Array(graph.n);
  for (let i = 0; i < graph.n; i++) {
    if (i === opposite) continue;
    if (origin && graph.offset[i] === graph.offset[i + 1]) continue;
    const mode = i >= graph.rail ? 'rail' : 'coach';
    if (query.mode && query.mode !== 'any' && query.mode !== mode) continue;
    const [, sx, sz] = directory.stops[i];
    const distance = Math.hypot(sx - x, sz - z);
    if (distance > radius) continue;
    if (origin && query.transfers !== 0 && !canBoard(graph, i, query)) continue;
    if (incoming) incoming[i] = 1;
    stops.push({ id: i, distance });
  }
  if (incoming && stops.length) {
    let remaining = stops.length;
    outer: for (const row of graph.rows) {
      const { calls, base } = row;
      for (let j = 3; j < calls.length; j += 3) {
        const dest = base + calls[j];
        if (incoming[dest] !== 1 || !operates(row, j - 3, j, query)) continue;
        incoming[dest] = 2;
        if (!--remaining) break outer;
      }
    }
    for (let i = stops.length - 1; i >= 0; i--) {
      if (incoming[stops[i].id] !== 2) stops.splice(i, 1);
    }
  }
  stops.sort((a, b) => a.distance - b.distance ||
    Number(b.id === id) - Number(a.id === id) || a.id - b.id);
  return query.transfers === 0 ? stops : stops.slice(0, budget + 1);
}

// A usable journey must include its first and last adjacent segments
// inside the same 24-hour window as search(). Use first-stop times so
// a run from the previous service day can still call after midnight.
function operates(row, start, end, { weekday, minute }) {
  return nextRun(row, weekday, minute - row.calls[start + 2],
    minute + 1440 - row.calls[end + 1]) !== Infinity;
}

function canBoard({ offset, entries, rows }, from, query) {
  for (let i = 2 * offset[from]; i < 2 * offset[from + 1]; i += 2) {
    const j = entries[i + 1];
    if (operates(rows[entries[i]], j, j + 3, query)) return true;
  }
  return false;
}

// Share the timetable scan across nearby destinations. Direct searches
// visit all nearby origins. One-change searches reuse the same scan
// from platforms reached by a first ride and at most one walk.
function nearbyArrivals({ offset, entries, rows }, from, query, targets, paths) {
  const { minute, weekday, mode = 'any', maxWalk = 750 } = query;
  const arrivals = new Map(), changes = paths && new Map();
  function offer(map, id, time) {
    if (time < (map.get(id) ?? Infinity)) map.set(id, time);
  }
  function scan(id, ready, first) {
    for (let i = 2 * offset[id]; i < 2 * offset[id + 1]; i += 2) {
      const row = rows[entries[i]], j = entries[i + 1], { base, calls } = row;
      const start = nextRun(row, weekday, ready - calls[j + 2], minute + 1440 - calls[j + 4]);
      for (let p = j + 3; p < calls.length; p += 3) {
        const arrive = start + calls[p + 1], to = base + calls[p];
        if (arrive > minute + 1440) break;
        if (to === from || to === id) continue;
        if (targets.has(to)) offer(arrivals, to, arrive);
        if (first) offer(changes, to, arrive + CHANGE);
      }
    }
  }
  scan(from, minute, !!changes);
  if (!changes) return arrivals;
  // Only vehicle arrivals can initiate a walk. Snapshot before adding
  // walked platforms so a second short walk cannot extend the radius.
  if (mode === 'any' && maxWalk) {
    for (const [id, time] of [...changes]) {
      for (const [to, meters] of paths[id]) {
        if (to !== from && meters <= maxWalk) offer(changes, to, time + walkMinutes(meters));
      }
    }
  }
  for (const [id, time] of changes) scan(id, time, false);
  return arrivals;
}

// One bit per nearby origin (at most nine). Traverse only reachable
// boarding entries. Timetable searches still check service days, departure
// times and interchange margins for the surviving pairs.
function connectedPairs(graph, query, origins, pairs) {
  const { n, rows, paths, offset, entries } = graph;
  const { transfers = 2, mode = 'any', maxWalk = 750 } = query;
  if (!Number.isInteger(transfers) || transfers < 0 || transfers > 3) throw RangeError('Invalid journey');
  const sources = new Uint16Array(n);
  origins.forEach(({ id }, index) => { sources[id] = 1 << index; });
  const board = sources.slice();
  const landed = new Uint16Array(n);
  for (let round = 0; round <= transfers; round++) {
    for (let id = 0; id < n; id++) {
      const mask = board[id];
      if (!mask) continue;
      for (let k = 2 * offset[id]; k < 2 * offset[id + 1]; k += 2) {
        const { base, calls } = rows[entries[k]];
        for (let j = entries[k + 1] + 3; j < calls.length; j += 3) {
          landed[base + calls[j]] |= mask;
        }
      }
    }
    if (round === transfers) break;
    // Origins are mode-filtered. Only a single walk between vehicles
    // may change modes. Never propagate a walk from another walk.
    board.set(landed);
    if (!maxWalk || mode !== 'any') continue;
    for (let id = 0; id < n; id++) {
      if (!landed[id]) continue;
      for (const [next, meters] of paths[id]) {
        if (meters <= maxWalk) board[next] |= landed[id];
      }
    }
  }
  const possible = pairs.filter(({ from, to }) => sources[from] & landed[to]);
  if (transfers !== 1 || possible.length <= budget) return possible;
  // Topology alone cannot distinguish a missed last bus from a viable
  // connection. Share a timetable scan across destinations per origin
  // before allocating the eight full journey searches.
  const targets = new Set(possible.map(p => p.to)), byOrigin = new Map();
  for (const pair of possible) {
    if (!byOrigin.has(pair.from)) byOrigin.set(pair.from, nearbyArrivals(graph, pair.from, query, targets, paths));
    pair.arrival = byOrigin.get(pair.from).get(pair.to) ?? Infinity;
  }
  return possible.filter(p => Number.isFinite(p.arrival)).sort(rank);
}

const displacement = pair => pair.fromMeters + pair.toMeters;
const rank = (a, b) => a.arrival - b.arrival || displacement(a) - displacement(b);

// Only called after an empty search. These are alternate endpoints, never
// implicit walks. The requested time applies at the alternate origin.
export function alternatives(directory, graph, query) {
  if (query.from === query.to) return [];
  if (!Number.isInteger(query.weekday) || query.weekday < 0 || query.weekday > 6 ||
      !Number.isInteger(query.minute) || query.minute < 0 || query.minute >= 1440) throw RangeError('Invalid journey');
  const origins = candidates(directory, graph, query, true);
  if (!origins.length) return [];
  const destinations = candidates(directory, graph, query, false);
  if (!destinations.length) return [];
  const targets = query.transfers === 0 && new Set(destinations.map(b => b.id));
  const pairs = [];
  for (const a of origins) {
    const times = targets && nearbyArrivals(graph, a.id, query, targets);
    for (const b of destinations) {
      const from = a.id, to = b.id;
      if (from === to || (from === query.from && to === query.to)) continue;
      if ((query.transfers === 0 || query.maxWalk === 0) &&
          (from >= graph.rail) !== (to >= graph.rail)) continue;
      if (times && !times.has(to)) continue;
      const pair = { arrival: times ? times.get(to) : 0, from, to,
        fromMeters: Math.round(a.distance), toMeters: Math.round(b.distance) };
      if (!times) pairs.push(pair);
      else {
        // Keep the direct shortlist bounded even in a dense station area.
        let i = pairs.length;
        while (i && rank(pair, pairs[i - 1]) < 0) i--;
        if (i >= budget) continue;
        pairs.splice(i, 0, pair);
        if (pairs.length > budget) pairs.pop();
      }
    }
  }
  if (!targets) pairs.sort(rank);
  const shortlist = pairs.length > budget && query.transfers !== 0
    ? connectedPairs(graph, query, origins, pairs) : pairs;
  const found = [];
  for (const pair of shortlist.slice(0, budget)) {
    const [journey] = search(graph, { ...query, from: pair.from, to: pair.to });
    if (journey) {
      const { from, to, fromMeters, toMeters } = pair;
      found.push({ from, to, fromMeters, toMeters, journey });
    }
  }
  return found.sort((a, b) => a.journey.arrive - b.journey.arrive ||
    displacement(a) - displacement(b) ||
    a.journey.transfers - b.journey.transfers ||
    a.journey.walking - b.journey.walking).slice(0, 3);
}
