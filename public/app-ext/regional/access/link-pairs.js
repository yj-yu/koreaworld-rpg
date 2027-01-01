import { copyStop, appendStop, samePlace } from './plan.js';

const LIMIT = 8;
const RADIUS = 30000;

export function visitLinks(encoded, origin, count, visit) {
  if (typeof encoded !== 'string' || encoded.length > 2200) throw Error('Invalid links');
  const bytes = atob(encoded);
  let id = -1;
  for (let i = 0; i < bytes.length; i++) {
    let gap = bytes.charCodeAt(i);
    if (gap >= 128) {
      const low = bytes.charCodeAt(++i);
      if (gap === 128 || !(low < 128)) throw Error('Invalid stop gap');
      gap = (gap - 128) * 128 + low;
    }
    id += gap;
    if (!gap || id === origin || id >= count) throw Error('Invalid destination');
    visit(id);
  }
}

// Decode just the selected arrival's outgoing row. A missing or damaged
// optional row is not proof of a one-way trip. Keep the outward ride usable.
export function noDirectReturn(places, { from, to, returnRow }) {
  if (typeof returnRow !== 'string' || Boolean(returnRow) !== Boolean(places[to][3])) return false;
  let found = false;
  try {
    visitLinks(returnRow, to, places.length, id => { if (id === from) found = true; });
  } catch { return false; }
  return !found;
}

const compare = (a, b) => a.total - b.total || a.start - b.start || a.from - b.from || a.to - b.to;

// Rank access to the stops, never an inferred travel time. Retain only the
// best eight. Do not expand all nationwide pairs or the reverse graph.
function checkGraph(data, graph) {
  const { places, pages } = data;
  if (graph.v !== 1 || !Array.isArray(graph.links) || graph.links.length !== places.length ||
      !Array.isArray(graph.pages) || graph.pages.length !== pages.length) throw Error('Stale coach links');
  // Compare the directory as stored, without allocating two JSON strings per search.
  for (let i = 0; i < pages.length; i++) {
    const page = graph.pages[i], expected = pages[i];
    if (!Array.isArray(page) || page.length !== 2 || expected.length !== 2 ||
        page[0] !== expected[0] || page[1] !== expected[1]) throw Error('Stale coach links');
  }
}

export function pairs(data, graph, origin, destination) {
  checkGraph(data, graph);
  const { places } = data;
  return rankPairs(places, origin, destination, (from, visit) => {
    if (places[from][3]) visitLinks(graph.links[from], from, places.length, visit);
  });
}

// A terminal ID includes the side of the road. Do not join by label, or
// infer a reverse trip. Decode each shared interchange at most once and
// keep only onward calls in range of the destination.
export function transfers(data, graph, origin, destination) {
  return coachOptions(data, graph, origin, destination).changes;
}

// The guide offers both lists for a leg. Decode the nearby departures first
// so a terminal used as both departure and transfer is still read only once.
export function coachOptions(data, graph, origin, destination) {
  checkGraph(data, graph);
  const { places } = data;
  const a = copyStop(origin), b = copyStop(destination);
  const results = [], changes = [], starts = [];
  const ends = new Array(places.length), onward = new Array(places.length), empty = [];
  let minEnd = Infinity;
  const chord = (p, q) => Math.hypot(p[1] - q[1], p[2] - q[2]);
  function distance(dx, dz) {
    if (dx * dx + dz * dz > RADIUS * RADIUS) return Infinity;
    return Math.hypot(dx, dz);
  }
  // Bound endpoint distance work by the terminal count, independent of how
  // many incoming services share the same stop. No index outlives a search.
  const ax = a[3], az = a[4], bx = b[3], bz = b[4];
  for (let id = 0; id < places.length; id++) {
    const p = places[id], x = p[1], z = p[2];
    const end = distance(x - bx, z - bz);
    if (end <= RADIUS) {
      ends[id] = end;
      minEnd = Math.min(minEnd, end);
    }
    if (!p[3]) continue;
    const start = distance(x - ax, z - az);
    if (start <= RADIUS) starts.push({ from: id, start });
  }
  if (!starts.length) return { results, changes };
  // The directory already provides a checked, sparse ID lookup. Avoid
  // copying every shared timetable into a new Map for each search.
  const twins = data.twins;
  starts.sort((x, y) => x.start - y.start);
  for (const entry of starts) {
    const { from, start } = entry;
    const nearby = onward[from] = [], connections = entry.connections = [];
    visitLinks(graph.links[from], from, places.length, to => {
      if (places[to][3] || twins?.[to] !== undefined) connections.push(to);
      const end = ends[to];
      if (end === undefined) return;
      nearby.push(to);
      const total = start + end;
      if (results.length < LIMIT || total <= results[LIMIT - 1].total) {
        retain(results, { from, to, start, end, total }, compare);
      }
    });
  }
  // Validate departures even when no stop is within reach of the destination.
  if (minEnd === Infinity) return { results, changes };
  const direct = new Uint16Array(places.length);
  const rank = (x, y) => x.total - y.total || x.span - y.span || compare(x, y) || x.via - y.via;
  for (const { from, start, connections } of starts) {
    if (changes.length === LIMIT && start + minEnd > changes[LIMIT - 1].total) break;
    // The two boards of a shared terminal are distinct for departures,
    // but returning to either board leaves the rider where they started.
    const other = twins?.[from];
    if (other !== undefined) direct[other] = from + 1;
    // Only calls near the destination can rule out a one-change option.
    // Keep departures distinct. A call on either arrival board already
    // serves the destination when that call is inside the access radius.
    for (const to of onward[from]) {
      direct[to] = from + 1;
      const paired = twins?.[to];
      if (paired !== undefined) direct[paired] = from + 1;
    }
    for (const via of connections) {
      const targets = nearEnd(via);
      const twin = twins?.[via];
      if (targets.length) consider(from, start, via, via, targets, twin);
      // Do not duplicate a transfer when both IDs were on the incoming board.
      if (twin !== undefined && !connections.includes(twin)) {
        consider(from, start, via, twin, nearEnd(twin), twin);
      }
    }
  }
  return { results, changes };

  function sameHub(a, b) {
    return a === b || twins?.[a] === b;
  }

  function consider(from, start, via, boardAt, calls, other) {
    let first;
    for (const to of calls) {
      if (to === from || direct[to] === from + 1 || to === other) continue;
      if (via !== boardAt && onward[via].includes(to)) continue;
      const end = ends[to], total = start + end;
      if (changes.length === LIMIT && total > changes[LIMIT - 1].total) continue;
      first ??= chord(places[from], places[via]);
      const span = first + chord(places[via], places[to]);
      const last = changes[LIMIT - 1];
      if (last && total === last.total && span > last.span) continue;
      const option = { from, via, to, start, end, total, span };
      if (via !== boardAt) option.boardAt = boardAt;
      // Keep distinct arrival labels selectable. Only identical labels
      // at a shared destination can use the same detail lookup.
      // Deduplicate before truncation so another town can fill the slot.
      if (other !== undefined || twins?.[to] !== undefined) {
        const index = changes.findIndex(q => from === q.from &&
          sameHub(via, q.via) && sameHub(to, q.to) && places[to][0] === places[q.to][0]);
        if (index >= 0) {
          if (rank(option, changes[index]) >= 0) continue;
          changes.splice(index, 1);
        }
      }
      retain(changes, option, rank);
    }
  }

  function nearEnd(id) {
    if (onward[id]) return onward[id];
    let targets;
    visitLinks(graph.links[id], id, places.length, to => {
      if (ends[to] !== undefined) (targets ??= []).push(to);
    });
    onward[id] = targets ?? empty;
    return onward[id];
  }
}

function retain(list, option, order) {
  let i = list.length;
  while (i && order(option, list[i - 1]) < 0) i--;
  if (i === LIMIT) return;
  for (let j = Math.min(list.length, LIMIT - 1); j > i; j--) list[j] = list[j - 1];
  list[i] = option;
}

export function rankPairs(places, origin, destination, destinations) {
  // Coach graph coordinates represent terminals. Actual kerbs can differ
  // from them, so only apply slot constraints to exact station coordinates.
  return rankStationPairs(places, origin, destination, destinations, 2);
}

export function rankStationPairs(places, origin, destination, destinations, slots, reuse) {
  const a = copyStop(origin), b = copyStop(destination);
  const result = [];
  places.forEach(([, x, z], from) => {
    const dx = x - a[3], dz = z - a[4];
    if (Math.abs(dx) > RADIUS || Math.abs(dz) > RADIUS) return;
    // Timetable pins representing an existing station need no extra
    // slot. Coach graph points are approximate and supply no matcher.
    let start = Math.hypot(dx, dz);
    if (start && start <= 2 && reuse?.(places[from], a)) start = 0;
    if (start > RADIUS) return;
    destinations(from, to => {
      const [, tx, tz] = places[to];
      let end = Math.hypot(tx - b[3], tz - b[4]);
      if (end && end <= 2 && reuse?.(places[to], b)) end = 0;
      if (end > RADIUS) return;
      const total = start + end;
      if (result.length === LIMIT && total > result[LIMIT - 1].total &&
          (slots !== 1 || (start && end))) return;
      const candidate = { from, to, start, end, total };
      const i = result.findIndex(other => compare(candidate, other) < 0);
      if (i < 0) result.push(candidate);
      else result.splice(i, 0, candidate);
      if (result.length > LIMIT) {
        // A single free slot requires reusing either endpoint. Drop the
        // most distant two-pin option first. All remaining timetables stay
        // in distance order, including when none fit or the trip is full.
        let drop = LIMIT;
        if (slots === 1) {
          while (drop >= 0 && (!result[drop].start || !result[drop].end)) drop--;
        }
        if (drop < 0 || drop === LIMIT) result.pop();
        else result.splice(drop, 1);
      }
    });
  });
  return result;
}

// Insert only missing kerbs. Keep the original labels and island landing
// information where the player already selected a terminal as an endpoint.
export function insertRide(stops, leg, kerbs) {
  const result = stops.slice(0, leg + 1);
  const same = (a, b) => (a[3] === b[3] && a[4] === b[4]) ||
    (b[1] === '기차역' && samePlace(a, b));
  if (!same(stops[leg], kerbs[0])) result.push(kerbs[0]);
  if (!same(stops[leg + 1], kerbs[1])) result.push(kerbs[1]);
  return result.concat(stops.slice(leg + 1)).reduce(appendStop, []);
}
