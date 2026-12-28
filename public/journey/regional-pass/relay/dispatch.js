import { distanceKm, routeKm, validPosition } from './dispatch/distance.js';
import { pickupArea, rankId, shortlist } from './dispatch/selection.js';
export { tripStats } from './dispatch/distance.js';

// The caller supplies a Korean calendar date. No local clock, location
// request, storage read or network request is needed to open the board.
export function recommend(routes, { done, limit = 6, origin, mode = 'near', day } = {}) {
  if (!Array.isArray(routes) || !Number.isFinite(limit)) return [];
  const count = Math.min(routes.length, Math.floor(limit));
  if (count < 1) return [];
  const near = mode === 'near' && validPosition(origin?.[0], origin?.[1]);
  const daily = mode === 'daily' || (mode === 'near' && !near && !!day);
  const seed = daily ? rankId(day || '') : 0;
  const fresh = shortlist(count, daily), replay = shortlist(count, daily);
  for (const route of routes) {
    if (typeof route?.id !== 'string' || !route.id) continue;
    const km = routeKm(route);
    if (!Number.isFinite(km)) continue;
    const first = route.stops[0];
    const rank = near ? distanceKm(origin[0], origin[1], first[2], first[3])
      : daily ? rankId(route.id, seed) : km;
    (done?.has(route.id) ? replay : fresh).add(route, rank);
  }
  const result = [];
  fresh.appendTo(result);
  replay.appendTo(result);
  return result;
}

// Replays use the same stamp. Obsolete saves are harmless and a repeated
// route in an overlapping district catalogue counts only once.
export function serviceRecord(routes, done) {
  const ids = new Set(), served = new Set();
  let completed = 0, km = 0;
  for (const route of routes || []) {
    if (typeof route?.id !== 'string' || !route.id || ids.has(route.id)) continue;
    const length = routeKm(route);
    if (!Number.isFinite(length)) continue;
    ids.add(route.id);
    if (!done?.has(route.id)) continue;
    completed++;
    km += length;
    if (route.district) served.add(route.district);
  }
  return { completed, total: ids.size, km, districts: served.size };
}

// loadRegion has verified the coordinates and unique IDs in this pack.
// The directory only displays delivered distance, so skip unearned legs
// and avoid building a second set of all route IDs and districts.
export function packProgress(routes, done) {
  let completed = 0, km = 0;
  if (done.size) {
    for (const route of routes) {
      if (!done.has(route.id)) continue;
      completed++;
      km += routeKm(route);
    }
  }
  return { completed, total: routes.length, km };
}

// The paged directory needs every row, unlike a six-item shortlist.
// Sort once per mode change and keep only the ordered routes between pages.
export function orderPack(routes, {done, origin, day, mode}) {
  const near = mode === 'near' && validPosition(origin?.[0], origin?.[1]);
  const daily = mode === 'daily' || (mode === 'near' && !near && !!day);
  const seed = daily ? rankId(day) : 0;
  const rows = routes.map(route => {
    const first = route.stops[0];
    const rank = near ? distanceKm(origin[0], origin[1], first[2], first[3])
      : daily ? rankId(route.id, seed) : routeKm(route);
    return {route, rank, replay:done.has(route.id)};
  });
  rows.sort((a,b) => a.replay - b.replay || a.rank - b.rank ||
    (a.route.id < b.route.id ? -1 : Number(a.route.id !== b.route.id)));
  if (!daily) return rows.map(row => row.route);

  // Give each pickup area one slot before repeating it. Finish the
  // unfinished group (including repeats) before showing replays.
  const result = [], seen = new Set(), repeats = [];
  let replay = false;
  for (const row of rows) {
    if (row.replay !== replay) {
      result.push(...repeats);
      repeats.length = 0;
      seen.clear();
      replay = row.replay;
    }
    const area = pickupArea(row.route.stops[0]);
    if (seen.has(area)) repeats.push(row.route);
    else {
      seen.add(area);
      result.push(row.route);
    }
  }
  return result.concat(repeats);
}
