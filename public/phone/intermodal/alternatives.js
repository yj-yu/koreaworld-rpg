import { search } from './route.js';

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
  // A platform can have service in just one direction. Count arrivals
  // independently of the boarding index, including final calls.
  const incoming = origin ? null : new Uint8Array(graph.n);
  if (incoming) {
    for (const { calls, base } of graph.rows) {
      for (let i = 3; i < calls.length; i += 3) incoming[base + calls[i]] = 1;
    }
  }
  for (let i = 0; i < graph.n; i++) {
    if (i === opposite) continue;
    if (origin ? graph.offset[i] === graph.offset[i + 1] : !incoming[i]) continue;
    const mode = i >= graph.rail ? 'rail' : 'coach';
    if (query.mode && query.mode !== 'any' && query.mode !== mode) continue;
    const [, sx, sz] = directory.stops[i];
    const distance = Math.hypot(sx - x, sz - z);
    if (distance <= radius) stops.push({ id: i, distance });
  }
  return stops.sort((a, b) => a.distance - b.distance ||
    Number(b.id === id) - Number(a.id === id) || a.id - b.id).slice(0, budget + 1);
}

function directCall({ offset, entries, rows }, from, to) {
  for (let i = 2 * offset[from]; i < 2 * offset[from + 1]; i += 2) {
    const { base, calls } = rows[entries[i]];
    for (let j = entries[i + 1] + 3; j < calls.length; j += 3) {
      if (base + calls[j] === to) return true;
    }
  }
  return false;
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
  return pairs.filter(({ from, to }) => sources[from] & landed[to]);
}

const displacement = pair => pair.fromMeters + pair.toMeters;

// Only called after an empty search. These are alternate endpoints, never
// implicit walks. The requested time applies at the alternate origin.
export function alternatives(directory, graph, query) {
  if (query.from === query.to) return [];
  const origins = candidates(directory, graph, query, true);
  const destinations = candidates(directory, graph, query, false);
  const pairs = [];
  for (const a of origins) {
    for (const b of destinations) {
      const from = a.id, to = b.id;
      if (from === to || (from === query.from && to === query.to)) continue;
      if ((query.transfers === 0 || query.maxWalk === 0) &&
          (from >= graph.rail) !== (to >= graph.rail)) continue;
      if (query.transfers === 0 && !directCall(graph, from, to)) continue;
      pairs.push({ from, to, fromMeters: Math.round(a.distance), toMeters: Math.round(b.distance) });
    }
  }
  pairs.sort((a, b) => displacement(a) - displacement(b));
  const shortlist = pairs.length > budget && query.transfers !== 0
    ? connectedPairs(graph, query, origins, pairs) : pairs;
  const found = [];
  for (const pair of shortlist.slice(0, budget)) {
    const [journey] = search(graph, { ...query, from: pair.from, to: pair.to });
    if (journey) found.push({ ...pair, journey });
  }
  return found.sort((a, b) => a.journey.arrive - b.journey.arrive ||
    displacement(a) - displacement(b) ||
    a.journey.transfers - b.journey.transfers ||
    a.journey.walking - b.journey.walking).slice(0, 3);
}
