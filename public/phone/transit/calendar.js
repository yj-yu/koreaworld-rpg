import { gameDay } from '../../lib/game-day.js';
import { tableWeekday } from '../../lib/kr-holidays.js';
import { dayOf, minuteAt } from '../../traffic-ext/bus-net.js';
import { platformRef, resolvePlatform } from './resume.js';

export function calendar(date = gameDay(), override = globalThis.__game?.weekday) {
  const noon = Date.parse(date + 'T12:00:00+09:00');
  if (!Number.isFinite(noon) || new Date(noon).toISOString().slice(0, 10) !== date) throw Error('Invalid service day');
  const pinned = Number.isInteger(override) && override >= 0 && override < 7;
  return {
    date, today: pinned ? override : tableWeekday(noon),
    yesterday: pinned ? (override + 6) % 7 : tableWeekday(noon - 86400000),
    tomorrow: pinned ? (override + 1) % 7 : tableWeekday(noon + 86400000)
  };
}

function minute(value) {
  if (typeof value !== 'string' || !/^[0-9]{1,2}:[0-5][0-9]$/.test(value)) throw Error('Invalid departure');
  // Municipal schedules contain thousands of validated times. Read
  // their digits without allocating two arrays and substrings per run.
  const colon = value.length - 3;
  const hours = (colon === 2 ? (value.charCodeAt(0) - 48) * 10 : 0) + value.charCodeAt(colon - 1) - 48;
  const minutes = (value.charCodeAt(colon + 1) - 48) * 10 + value.charCodeAt(colon + 2) - 48;
  if (hours >= 48) throw Error('Invalid departure hour');
  return 60 * hours + minutes;
}

// The base regional feed uses wd as the default for missing weekend
// overrides. A weekend-only feed has no such default. Only the explicitly
// listed service days can have runs.
const CLOSED = Object.freeze([]);
function runList(service, weekday) {
  if (service.wd != null) return dayOf(service, weekday);
  if (!Array.isArray(service.sat) && !Array.isArray(service.sun)) throw Error('Missing run list');
  if (weekday === 0) return service.sun ?? CLOSED;
  if (weekday === 6) return service.sat ?? CLOSED;
  return CLOSED;
}

export function scheduledDay(service, weekday) {
  if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6) throw Error('Invalid weekday');
  const values = runList(service, weekday);
  if (!Array.isArray(values)) throw Error('Missing run list');
  const tag = service.est || [];
  const inferred = tag.includes('hours') || tag.includes('runs');
  // Three explicit times are strings. A numeric final value encodes a count.
  if (values.length === 3 && typeof values[2] === 'number') {
    const [start, end, count] = values;
    if (!Number.isInteger(count) || count < 0 || count > 2880) throw Error('Invalid run count');
    const a = minute(start), b = minute(end);
    if (b < a) throw Error('Unmarked midnight crossing');
    // Some single-run tables give two different boundaries (e.g. Buyeo).
    // Keep the one fallback departure but flag that inconsistent source.
    const ambiguous = count === 1 && a !== b;
    // Round directly into the service-day array. Keep the same interpolation
    // as the traffic simulation without allocating a second list of runs.
    const span = [a, b, count];
    const runs = new Array(count);
    for (let i = 0; i < count; i++) runs[i] = Math.round(minuteAt(span, i));
    return { departures: runs, estimated: inferred || count > 2 || ambiguous };
  }
  return { departures: values.map(minute), estimated: inferred };
}

// Tomorrow's early departures can be connections from today's late runs.
// Use a 03:00 search boundary for new services, not for 24:xx or later
// times explicitly assigned to today's timetable. No next morning rollover.
// The day descriptor remains shared until it actually needs expansion.
const NIGHT_END = 180;
function overnight(values, expanded) {
  // A repeated day was validated and converted already. Explicit
  // departures need not be sorted, but interpolated spans always are.
  if (expanded) {
    const runs = expanded.departures;
    if (typeof values[2] === 'number') return runs.length > 0 && runs[0] < NIGHT_END;
    return runs.some(t => t < NIGHT_END);
  }
  if (!values?.length) return false;
  if (typeof values[2] === 'number') return values[2] > 0 && minute(values[0]) < NIGHT_END;
  return values.some(t => typeof t === 'string' && /^(?:0?[012]):/.test(t));
}

// In a [first, last, count] table the middle runs are interpolated.
// The two boundaries are published unless the source also inferred hours.
// Store only exceptions to the day flag, on the planner's query-day axis.
// Yesterday's 23:50 can still serve downstream stops after midnight.
// A cutoff at 03:00 must never promote an intermediate run to last bus.
function addPublished(result, values, day, shift) {
  if (!day.estimated || !day.departures.length || typeof values[2] !== 'number') return;
  if (values[2] === 1 && minute(values[0]) !== minute(values[1])) return;
  const first = day.departures[0], last = day.departures[day.departures.length - 1];
  const cutoff = shift > 0 ? NIGHT_END : Infinity;
  if (first >= cutoff) return;
  const published = result.publishedOrigins ??= [];
  published.push(shift + first);
  if (first !== last && last < cutoff) published.push(shift + last);
}

// Weekend and holiday tables often repeat a complete list of strings
// even after one JSON parse. Compare the source entries before expanding
// them so a count and an explicit list never share provenance.
function sameRuns(a, b) {
  if (a === b) return true;
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

// Yesterday or tomorrow may be a holiday even if today is a normal weekday.
// The usual case is a single run list shared across all three days. Keep
// that identity across the worker boundary instead of tripling its size.
export function withCalendar(pack, dates = calendar()) {
  const routes = pack.routes.map(route => {
    const { service, ...line } = route;
    const today = runList(service, dates.today);
    const yesterday = runList(service, dates.yesterday);
    const current = scheduledDay(service, dates.today);
    const previous = sameRuns(yesterday, today) ? current : scheduledDay(service, dates.yesterday);
    const result = {
      ...line, departures: current.departures, departuresEstimated: current.estimated,
      previousDepartures: previous.departures, previousEstimated: previous.estimated
    };
    const knownHours = !service.est?.includes('hours');
    // Repeated daily windows publish both boundaries on both days.
    // Allocate the exact list once instead of growing it one minute at a time.
    if (knownHours && current === previous && current.estimated && current.departures.length > 2 &&
        typeof today[2] === 'number' && result.publishedOrigins == null) {
      const runs = current.departures, first = runs[0], last = runs[runs.length - 1];
      result.publishedOrigins = first === last ? [first, first - 1440] : [first, last, first - 1440, last - 1440];
    } else if (knownHours) {
      addPublished(result, today, current, 0);
      addPublished(result, yesterday, previous, -1440);
    }
    if (dates.tomorrow != null) {
      const tomorrow = runList(service, dates.tomorrow);
      const expanded = tomorrow === today ? current : tomorrow === yesterday ? previous : null;
      if (overnight(tomorrow, expanded)) {
        const next = sameRuns(tomorrow, today) ? current
          : sameRuns(tomorrow, yesterday) ? previous : scheduledDay(service, dates.tomorrow);
        result.nextDepartures = next.departures.filter(t => t < NIGHT_END);
        result.nextEstimated = next.estimated;
        if (knownHours) addPublished(result, tomorrow, next, 1440);
      }
    }
    return result;
  });
  return { ...pack, routes, serviceDate: dates.date, serviceDays: dayPattern(dates), municipal: true };
}

// An override may change yesterday's overnight service even when today's
// effective weekday is still the same. Compare all three service days.
function dayPattern({ yesterday, today, tomorrow }) {
  return yesterday * 100 + today * 10 + tomorrow;
}

export function currentService(pack, dates = calendar()) {
  const current = part => !part.municipal ||
    (part.serviceDate === dates.date && part.serviceDays === dayPattern(dates));
  return pack.parts ? pack.parts.every(current) : current(pack);
}

// Hold only stable references while replacing a stale pack. A new release
// can reorder platforms between fetches. Never remap by name or row number.
export function serviceSelection(state) {
  const { pack, originArea, targetArea, screen } = state;
  return {
    areas: (pack.parts || [pack]).map(p => p.id),
    originArea, targetArea, origin: platformRef(pack, originArea, state.origin),
    dest: screen === 'plan' || screen === 'loading'
      ? platformRef(pack, targetArea || originArea, state.dest) : null,
    destination: ['neighbors', 'connecting', 'destination'].includes(screen)
  };
}

export function restoreSelection(pack, saved) {
  const locate = (area, key) => resolvePlatform(pack, area, key)?.index ?? null;
  const origin = locate(saved.originArea, saved.origin);
  const dest = locate(saved.targetArea || saved.originArea, saved.dest);
  return {
    origin, dest, originArea: saved.originArea, targetArea: saved.targetArea,
    expired: !!((saved.origin && origin == null) || (saved.dest && dest == null))
  };
}
