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

function departures(route) {
  if (route.departures == null) return estimateService(route.kind);
  // Empty means the source explicitly has no runs for this service day.
  // A broken schedule must never turn into a frequent estimated route.
  if (!Array.isArray(route.departures) || !route.departures.every(validMinute)) {
    throw new RangeError('Invalid regional service departures');
  }
  // Published schedules are usually strictly increasing. Only pay for
  // sorting and de-duplication if the source actually needs repair.
  const times = route.departures;
  for (let i = 1; i < times.length; i++) {
    if (times[i] <= times[i - 1]) return Uint16Array.from(new Set(times)).sort();
  }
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
  let elapsed = 0;
  for (let i = 1; i < sequence.length; i++) {
    const a = sequence[i - 1], b = sequence[i], p = stops.positions;
    const meters = p ? segmentMeters(p[2 * a], p[2 * a + 1], p[2 * b], p[2 * b + 1])
      : metersBetween(stops[a], stops[b]);
    elapsed += Math.max(1, 0.33 + meters * 1.2 * 0.06 / speed);
    if (!Number.isFinite(elapsed) || Math.ceil(elapsed) >= DAY) {
      throw new RangeError('Regional trip exceeds one day');
    }
    // Widen once, before rounding a long trip past the byte boundary.
    if (elapsed > 255 && values instanceof Uint8Array) {
      const wide = new Uint16Array(sequence.length);
      wide.set(values);
      values = wide;
    }
    values[i] = Math.ceil(elapsed);
  }
  return values;
}

export function serviceFor(route, stops) {
  const times = departures(route);
  const elapsed = offsets(route, stops);
  const estimated = route.departures == null || route.departuresEstimated === true;
  const travelEstimated = route.offsets == null || route.offsetsEstimated === true;
  const previous = route.previousDepartures == null || route.previousDepartures === route.departures
    ? times : departures({ departures: route.previousDepartures });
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

export function boardEntry(route, index, service, minute) {
  const { elapsed, travelEstimated } = service;
  const origin = nextOrigin(service, index, minute);
  const ended = !Number.isFinite(origin);
  const last = latestOrigin(service, index, minute + DAY - 1, minute) + elapsed[index];
  return {
    route, index, ended, travelEstimated,
    estimated: originEstimated(service, origin) || (index > 0 && travelEstimated),
    depart: ended ? null : origin + elapsed[index],
    last: last >= 0 ? last : null
  };
}
