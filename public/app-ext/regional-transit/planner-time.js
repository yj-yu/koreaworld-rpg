import { metersBetween, segmentMeters } from './planner-walk.js';

const DAY = 1440;

// Only routes without a timetable use these game estimates. Share the small
// departure arrays across variants. The first run follows the regional day
// fleet's 05:30 start. These are not observations of a particular operator.
function frequency(first, last, headway) {
  const times = [];
  for (let time = first; time <= last; time += headway) times.push(time);
  return Uint16Array.from(times);
}
const CITY = frequency(330, 1350, 15);
const BRANCH = frequency(360, 1320, 30);
const RURAL = frequency(360, 1200, 60);
function estimateService(kind) {
  if (kind === 'rural' || kind === '농어촌') return RURAL;
  if (kind === 'branch' || kind === 'village' || kind === '지선') return BRANCH;
  return CITY;
}

function validMinute(value) {
  return Number.isInteger(value) && value >= 0 && value < 2 * DAY;
}

function departures(route, worker) {
  if (route.departures == null) return estimateService(route.kind);
  // Empty means the source explicitly has no runs for this service day.
  // A broken schedule must never turn into a frequent estimated route.
  // Only the worker owns transferred views. The phone accepts ordinary
  // arrays and keeps private copies even when the feed is sorted.
  const owned = worker && route.departures instanceof Uint16Array;
  if (!owned && !Array.isArray(route.departures)) {
    throw new RangeError('Invalid regional service departures');
  }
  // Published schedules are usually strictly increasing. Only pay for
  // sorting and de-duplication if the source actually needs repair.
  const times = route.departures;
  let sorted = true;
  for (let i = 0; i < times.length; i++) {
    if (!validMinute(times[i])) throw new RangeError('Invalid regional service departures');
    if (i && times[i] <= times[i - 1]) sorted = false;
  }
  if (!sorted) return Uint16Array.from(new Set(times)).sort();
  if (owned) return times;
  // Up to four runs are common on rural lines. A private array literal
  // costs less than a typed view and buffer for such short timetables.
  if (times.length === 1) return [times[0]];
  if (times.length === 2) return [times[0], times[1]];
  if (times.length === 3) return [times[0], times[1], times[2]];
  if (times.length === 4) return [times[0], times[1], times[2], times[3]];
  return Uint16Array.from(times);
}

function offsets(route, stops) {
  const { offsets: times, stops: sequence } = route;
  if (times != null) {
    if (!Array.isArray(times) || times.length !== sequence.length || times[0] !== 0 ||
        !times.every((t, i) => validMinute(t) && (!i || t >= times[i - 1]))) {
      throw new RangeError('Invalid regional stop offsets');
    }
    // The validated offsets never decrease. Only the final minute determines width.
    return times[times.length - 1] <= 255 ? Uint8Array.from(times) : Uint16Array.from(times);
  }
  // Estimate from consecutive stops at 24 km/h (32 outside towns), with a
  // short dwell time and a detour factor. Round cumulative travel time to
  // avoid charging a full minute of rounding at every stop.
  const speed = route.kind === 'rural' || route.kind === '농어촌' ? 32 : 24;
  let values = new Uint8Array(sequence.length);
  const p = stops.positions;
  let elapsed = 0;
  for (let i = 1; i < sequence.length; i++) {
    const a = sequence[i - 1], b = sequence[i];
    const meters = p ? segmentMeters(p[2 * a], p[2 * a + 1], p[2 * b], p[2 * b + 1])
      : metersBetween(stops[a], stops[b]);
    elapsed += Math.max(1, 0.33 + meters * 1.2 * 0.06 / speed);
    // Reject non-finite distances and a rounded trip of 24 hours or more.
    if (!(elapsed <= DAY - 1)) {
      throw new RangeError('Regional trip exceeds one day');
    }
    // Widen once, before rounding a long trip past the byte boundary.
    if (elapsed > 255 && values.BYTES_PER_ELEMENT === 1) {
      const wide = new Uint16Array(sequence.length);
      wide.set(values);
      values = wide;
    }
    values[i] = Math.ceil(elapsed);
  }
  return values;
}

// A slot remembers one previous line, never a platform key or a copy
// of its calls. On collision compare every visit, including loops.
// Larger networks may still match the first 65535 recorded variants.
export function matchingRun(routes, recent, i) {
  const route = routes[i], seq = route.stops;
  const slot = (seq[0] * 31 + seq.length) % recent.length;
  const j = recent[slot] - 1;
  if (i < 65535) recent[slot] = i + 1;
  if (j < 0 || routes[j].kind !== route.kind) return -1;
  const prior = routes[j].stops;
  if (prior.length !== seq.length) return -1;
  for (let k = 0; k < seq.length; k++) if (prior[k] !== seq[k]) return -1;
  return j;
}

// Explicit offsets always go through their own validation. Two services
// with the same calls still have independent calendars and departure times.
export function servicesFor(routes, stops) {
  const services = new Array(routes.length);
  const recent = new Uint16Array(Math.min(routes.length, 512));
  for (let i = 0; i < routes.length; i++) {
    const route = routes[i];
    const j = route.offsets == null ? matchingRun(routes, recent, i) : -1;
    services[i] = makeService(route, stops, j < 0 ? null : services[j].elapsed);
  }
  return services;
}

export function serviceFor(route, stops) {
  return makeService(route, stops);
}

function makeService(route, stops, shared) {
  const worker = !!stops?.positions;
  const times = departures(route, worker);
  const elapsed = shared ?? offsets(route, stops);
  const estimated = route.departures == null || route.departuresEstimated === true;
  const travelEstimated = route.offsets == null || route.offsetsEstimated === true;
  const previous = route.previousDepartures == null || route.previousDepartures === route.departures
    ? times : departures({ departures: route.previousDepartures }, worker);
  const next = route.nextDepartures?.length ? departures({ departures: route.nextDepartures }) : null;
  return {
    times, previous, next, elapsed, estimated, travelEstimated,
    publishedOrigins: route.publishedOrigins,
    previousEstimated: route.previousEstimated ?? estimated,
    nextEstimated: route.nextEstimated ?? estimated
  };
}

// Search sorted, local service times in place. Don't allocate expanded
// cross-day copies of every route when the user opens an area.
function lowerBound(times, value) {
  let lo = 0, hi = times.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (times[mid] < value) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

function firstAtLeast(times, value) {
  if (!times.length || value > times[times.length - 1]) return Infinity;
  return times[lowerBound(times, value)];
}

function lastAtMost(times, value) {
  if (!times.length || value < times[0]) return -Infinity;
  if (value >= times[times.length - 1]) return times[times.length - 1];
  return times[lowerBound(times, Math.floor(value) + 1) - 1];
}

// A departure at yesterday's 24:25 is today's +25, just as today's 24:25
// is +1465. Its sign alone cannot identify its source timetable. When two
// tables agree on the same minute prefer the documented time.
export function originEstimated(service, origin) {
  const { times, previous, next, estimated, previousEstimated, nextEstimated } = service;
  if (!Number.isFinite(origin)) return estimated;
  if (service.publishedOrigins?.includes(origin)) return false;
  if (estimated === previousEstimated && (!next || estimated === nextEstimated)) return estimated;
  if (!estimated && firstAtLeast(times, origin) === origin) return false;
  if (!previousEstimated && firstAtLeast(previous, origin + DAY) === origin + DAY) return false;
  if (next && !nextEstimated && firstAtLeast(next, origin - DAY) === origin - DAY) return false;
  return true;
}

// Keep departures on the query day's axis. The horizon is fixed for the
// whole journey, so even a chain of transfers cannot wait a day for a bus.
// Only import the next date's early runs for evening or overnight searches.
// This symmetric window around midnight avoids offering a 23-hour wait for
// a missed 00:xx bus. Explicit 24:xx entries remain part of today's table.
const evening = query => query >= 21 * 60;

export function nextOrigin(service, index, ready, query = ready) {
  const limit = query + DAY;
  if (!Number.isFinite(ready) || ready >= limit) return Infinity;
  const { times, elapsed, previous = times, next } = service;
  const earliest = ready - elapsed[index];
  let origin = Math.min(firstAtLeast(times, earliest), firstAtLeast(previous, earliest + DAY) - DAY);
  if (next && evening(query) && origin >= DAY) origin = Math.min(origin, firstAtLeast(next, earliest - DAY) + DAY);
  return origin + elapsed[index] < limit ? origin : Infinity;
}

export function latestOrigin(service, index, deadline, query) {
  const { times, elapsed, previous = times, next } = service;
  const latest = deadline - elapsed[index];
  let origin = Math.max(lastAtMost(times, latest), lastAtMost(previous, latest + DAY) - DAY);
  if (next && evening(query) && latest >= DAY) origin = Math.max(origin, lastAtMost(next, latest - DAY) + DAY);
  return origin;
}

// An interpolated departure can hide a documented run on the same line.
// Search only fully published tables and the first/last exceptions. Keep
// the calendar on the query axis, including yesterday's overnight service.
export function latestPublishedOrigin(service, index, deadline, query) {
  const { times, previous, next, publishedOrigins, elapsed } = service;
  const limit = deadline - elapsed[index];
  let best = service.estimated ? -Infinity : lastAtMost(times, limit);
  if (!service.previousEstimated) best = Math.max(best, lastAtMost(previous, limit + DAY) - DAY);
  if (next && !service.nextEstimated && evening(query) && limit >= DAY) {
    best = Math.max(best, lastAtMost(next, limit - DAY) + DAY);
  }
  if (publishedOrigins) {
    for (let j = 0; j < publishedOrigins.length; j++) {
      const time = publishedOrigins[j];
      if (time > best && time <= limit &&
          latestOrigin(service, index, time + elapsed[index], query) === time) best = time;
    }
  }
  return best;
}

export function boardEntry(route, index, service, minute) {
  const { elapsed, travelEstimated, times, previous, next } = service;
  const offset = elapsed[index];
  const ready = minute - offset;
  // If yesterday's last trip has already passed and tomorrow isn't
  // available, both the next and last departures are in today's list.
  const lastTime = times[times.length - 1];
  let origin, last;
  if (!next && previous === times && ready >= 0 && lastTime < DAY) {
    origin = firstAtLeast(times, ready);
    last = lastTime + offset;
  } else {
    origin = nextOrigin(service, index, minute);
    last = latestOrigin(service, index, minute + DAY - 1, minute) + offset;
  }
  const ended = !Number.isFinite(origin);
  return {
    route, index, ended, travelEstimated,
    estimated: originEstimated(service, origin) || (index > 0 && travelEstimated),
    depart: ended ? null : origin + offset,
    last: last >= 0 ? last : null
  };
}
