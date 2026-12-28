import { gameNow } from '../../lib/game-day.js';
// Date and distance constraints for a string of voluntary market-day challenges.
// The delivery game remains available every day. No road or ferry timings are inferred.
import { dateString, marketCalendar } from './market-calendar.js';
import { distanceKm } from './market-rank.js';

const DAY = 86400000;
const OFFSET = 9 * 3600000;

function bounded(value, fallback, min, max, name, integer = false) {
  if (value === undefined) return fallback;
  if (!Number.isFinite(value) || value < min || value > max || (integer && !Number.isInteger(value))) {
    throw new RangeError('Invalid ' + name);
  }
  return value;
}

export function normalizeTripOptions(options) {
  const now = options.now ?? gameNow();
  if (!marketCalendar(now)) throw new RangeError('Invalid time');
  const position = options.lat !== undefined || options.lon !== undefined;
  if (position && (!Number.isFinite(options.lat) || !Number.isFinite(options.lon))) {
    throw new RangeError('Both starting coordinates are required');
  }
  return {
    now,
    position: position ? {
      lat: bounded(options.lat, null, 32, 40, 'latitude'),
      lon: bounded(options.lon, null, 123, 133, 'longitude'),
    } : null,
    startId: options.startId,
    region: options.region,
    days: bounded(options.days, 14, 1, 31, 'days', true),
    trips: bounded(options.trips, 3, 1, 5, 'trips', true),
    transferKm: bounded(options.transferKm, 25, 0, 60, 'transferKm'),
    totalKm: bounded(options.totalKm, 180, 1, 600, 'totalKm'),
    exclude: new Set(options.exclude ?? []),
    done: new Set(options.done ?? []),
  };
}

function eligible(job) {
  if (!job || typeof job.id !== 'string' || !job.id || job.stops?.length !== 2) return false;
  return job.stops.every(s => Array.isArray(s) && Number.isFinite(s[2]) && Number.isFinite(s[3]) &&
    s[2] > 33 && s[2] < 38.7 && s[3] > 124.5 && s[3] < 131 && Number.isInteger(s[4]) && s[4] >= 1 && s[4] <= 5);
}

// A plan spans at most 31 Korean dates. Share one five-cycle lookup
// across all pickup and delivery pairs, including the month boundary.
export function timetable(now, days) {
  const day0 = Math.floor((now + OFFSET) / DAY);
  const next = new Uint8Array((days + 1) * 5);
  next.fill(days);
  const labels = [];
  const slots = [];
  for (let i = days - 1; i >= 0; i--) {
    const day = new Date((day0 + i) * DAY).getUTCDate();
    const offset = i * 5;
    next.copyWithin(offset, offset + 5, offset + 10);
    next[offset + (day - 1) % 5] = i;
  }
  return function windowFor(index, a, b) {
    if (index >= days) return null;
    const first = next[index * 5 + a - 1];
    const key = first * 5 + b - 1;
    const last = next[key];
    if (last === days) return null;
    return slots[key] ??= {
      first, last,
      pickup: labels[first] ??= dateString(day0 + first),
      delivery: labels[last] ??= dateString(day0 + last),
    };
  };
}

export function prepareNodes(routes, options) {
  const nodes = [];
  const ids = new Set();
  for (const job of routes) {
    if (!eligible(job) || ids.has(job.id) || options.exclude.has(job.id)) continue;
    if (options.region && options.region !== job.region) continue;
    const [pickup, delivery] = job.stops;
    const km = distanceKm(pickup[2], pickup[3], delivery);
    if ((pickup[2] < 33.65) !== (delivery[2] < 33.65)) continue;
    if (km <= 0 || km > options.totalKm) continue;
    const approach = options.position
      ? distanceKm(options.position.lat, options.position.lon, pickup) : 0;
    ids.add(job.id);
    nodes.push({
      job, pickup, delivery, km, approach,
      repeated: options.done.has(job.id) ? 1 : 0,
      island: pickup[2] < 33.65,
    });
  }
  return nodes.sort((a, b) => a.job.id < b.job.id ? -1 : 1);
}

export function connections(nodes, maxKm) {
  const cache = new Map();
  return function from(node) {
    if (cache.has(node)) return cache.get(node);
    const choices = [];
    const end = node.delivery;
    for (const next of nodes) {
      if (next === node || next.island !== node.island) continue;
      // Across the validated latitude band (<38.7 degrees), longitude
      // spans at least 86 km per degree in distanceKm. Reject only
      // pairs outside this conservative ellipse before cos and hypot.
      const y = (next.pickup[2] - end[2]) * 111;
      if (Math.abs(y) > maxKm) continue;
      const x = (next.pickup[3] - end[3]) * 86;
      if (x*x + y*y > maxKm*maxKm) continue;
      const km = distanceKm(end[2], end[3], next.pickup);
      if (km <= maxKm) choices.push({ node: next, km });
    }
    // prepareNodes already supplies stable ID order. Rank complete legs, not gaps.
    cache.set(node, choices);
    return choices;
  };
}
