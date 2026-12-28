import { copyStop, appendStop } from './plan.js';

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

const compare = (a, b) => a.total - b.total || a.start - b.start || a.from - b.from || a.to - b.to;

// Rank access to the stops, never an inferred travel time. Retain only the
// best eight. Do not expand all nationwide pairs or the reverse graph.
export function pairs(data, graph, origin, destination) {
  const { places, pages } = data;
  if (graph.v !== 1 || !Array.isArray(graph.links) || graph.links.length !== places.length ||
      JSON.stringify(graph.pages) !== JSON.stringify(pages)) throw Error('Stale coach links');
  return rankPairs(places, origin, destination, (from, visit) => {
    if (places[from][3]) visitLinks(graph.links[from], from, places.length, visit);
  });
}

export function rankPairs(places, origin, destination, destinations) {
  const a = copyStop(origin), b = copyStop(destination);
  const result = [];
  places.forEach(([, x, z], from) => {
    const start = Math.hypot(x - a[3], z - a[4]);
    if (start > RADIUS) return;
    destinations(from, to => {
      const [, tx, tz] = places[to];
      const end = Math.hypot(tx - b[3], tz - b[4]);
      if (end > RADIUS) return;
      const total = start + end;
      if (result.length === LIMIT && total > result[LIMIT - 1].total) return;
      const candidate = { from, to, start, end, total };
      const i = result.findIndex(other => compare(candidate, other) < 0);
      if (i < 0) result.push(candidate);
      else result.splice(i, 0, candidate);
      if (result.length > LIMIT) result.pop();
    });
  });
  return result;
}

// Insert only missing kerbs. Keep the original labels and island landing
// information where the player already selected a terminal as an endpoint.
export function insertRide(stops, leg, kerbs) {
  const result = stops.slice(0, leg + 1);
  const same = (a, b) => a[3] === b[3] && a[4] === b[4];
  if (!same(stops[leg], kerbs[0])) result.push(kerbs[0]);
  if (!same(stops[leg + 1], kerbs[1])) result.push(kerbs[1]);
  return result.concat(stops.slice(leg + 1)).reduce(appendStop, []);
}
