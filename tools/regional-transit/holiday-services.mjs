// scripts/bus/cities/jeolla-rural.mjs stores the working-day timetable.
// Recover a different holiday count only when the official table uniquely
// identifies the same service. Missing rows are not proof of no service.
import { officialRoutes } from '../../scripts/bus/lib.mjs';

const counties = new Map([['goheung', '고흥군'], ['yeongam', '영암군']]);
const equalDay = (a, b) => a?.length === 3 && b?.length === 3 && a.every((v, i) => v === b[i]);
const validTime = value => typeof value === 'string' && /^(?:[01]\d|2\d):[0-5]\d$/.test(value);
function validDay(day) {
  if (!Array.isArray(day) || day.length !== 3) return false;
  const [first, last, count] = day;
  if (!validTime(first) || !validTime(last) || !Number.isSafeInteger(count) || count < 1 || count > 2880) return false;
  return count === 1 ? first === last : first < last;
}

function weekday(day) {
  if (day?.length === 1 || day?.length === 2) return [day[0], day.at(-1), day.length];
  return day;
}

// The original importer can pool suffix variants with the same via stops.
// Even an untimed sibling with the same endpoints is grounds to abstain.
function group(row) {
  const family = row.no.replace(/\(.*?\)/g, '').replace(/(-\d+)+$/, '');
  return JSON.stringify([family, row.fromId, row.toId]);
}

let registry;
export function holidayServices(region, slug, input, rows) {
  const county = counties.get(slug);
  const result = new Map();
  if (region !== 'jeolla' || !county) return result;
  if (!input.sources.some(s => s.url?.endsWith('/15150451/fileData.do'))) {
    throw Error('Review timetable attribution for ' + slug);
  }
  const byId = new Map(), families = new Set(), ambiguous = new Set();
  for (const row of rows ?? (registry ??= officialRoutes())) {
    if (row.city !== county) continue;
    const key = group(row);
    if (families.has(key)) ambiguous.add(key);
    families.add(key);
    const id = slug.slice(0, 2) + row.id;
    if (byId.has(id)) throw Error('Duplicate timetable record ' + id);
    byId.set(id, row);
  }
  for (const route of input.routes) {
    const row = byId.get(route.id);
    if (!row || row.no !== route.no || ambiguous.has(group(row))) continue;
    if (route.sat != null || route.sun != null || route.est?.some(tag => tag !== 'stops')) continue;
    if (!row.fromId || !row.toId || input.stops[route.stops[0]][0] !== row.fromId ||
        input.stops[route.stops.at(-1)][0] !== row.toId) continue;
    if (!validDay(row.wd) || !validDay(row.sun) || !equalDay(row.wd, weekday(route.wd))) continue;
    if (!equalDay(row.sat, row.wd) || equalDay(row.sun, row.wd)) continue;
    // scripts/bus/official.mjs takes the earliest and latest times from
    // both termini. Counts are reported, but neither bound establishes an
    // origin departure. This caveat also applies to the old weekday row.
    result.set(route.id, row.sun);
  }
  return result;
}
