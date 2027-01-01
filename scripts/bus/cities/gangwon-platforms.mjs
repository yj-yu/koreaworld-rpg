// Match the agency route ID before looking up the two national stop IDs.
// These are the ends of the complete run, not the headsign at its turn.
// Only these two feeds import 15150451 with its original route ID.
import { nationalStops, officialRoutes } from '../lib.mjs';

const cities = new Map([['taebaek', '태백시'], ['hongcheon', '홍천군']]);
const terminal = name => name === '태백시외버스터미널' ? '태백터미널' : name;
const distance = (a, b) => Math.hypot((a.lat - b.lat) * 110950, (a.lon - b.lon) * 88237.38);

function unique(rows, ids) {
  const found = new Map();
  for (const row of rows) {
    if (ids.has(row.id)) found.set(row.id, found.has(row.id) ? null : row);
  }
  return found;
}

function endpoint(point, name, current, city) {
  return point && point.city.endsWith(city) && point.name === name &&
    terminal(current.name) === name && distance(point, current) <= 120;
}

function align(route, record, stops, city) {
  if (!record || record.city !== city || record.no !== route.no ||
      !route.est?.includes('stops') || record.fromId === record.toId) return route;
  const first = stops.get(record.fromId), last = stops.get(record.toId);
  const old = route.stops;
  if (old.length < 2 || !endpoint(first, record.from, old[0], city) ||
      !endpoint(last, record.to, old.at(-1), city)) return route;
  if (first.id === old[0].id && last.id === old.at(-1).id) return route;

  // A name-based match sometimes prepended the intercity building before
  // the actual first stop. Collapse only an adjacent duplicate at an end.
  // Preserve interior calls even on a loop revisiting the same terminal.
  const start = old[1].id === first.id ? 1 : 0;
  const end = old.length - 1 - Number(old.at(-2).id === last.id);
  const turn = route.turn;
  if (start >= end || (turn != null && (turn <= start || turn >= end))) return route;
  const sequence = [first, ...old.slice(start + 1, end), last];
  return {
    ...route, from: first.name, to: turn == null ? last.name : route.to,
    ...(turn == null ? {} : { turn: turn - start }), stops: sequence
  };
}

export function platformRoutes(slug, routes, registry, platforms) {
  const city = cities.get(slug);
  if (!city) return routes;
  const idsInFeed = new Set(routes.map(r => r.id));
  if (idsInFeed.size !== routes.length) throw Error('Duplicate route IDs in ' + slug);
  const byRoute = unique(registry ?? officialRoutes(), idsInFeed);
  const ids = new Set();
  for (const row of byRoute.values()) {
    if (row?.city !== city) continue;
    ids.add(row.fromId);
    ids.add(row.toId);
  }
  const byStop = unique(platforms ?? nationalStops(), ids);
  return routes.map(route => align(route, byRoute.get(route.id), byStop, city));
}
