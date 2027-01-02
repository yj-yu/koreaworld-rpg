// Weekday belongs to the first train's service day.
export const MIN_CHANGE = 10;
export const MAX_CHANGE = 120;
const DAY = 1440;
const WINDOW = 120;
const WINDOWS = DAY / WINDOW;

// At busy interchanges the same arrival list is searched by hundreds of
// trains. Group by clock time only. Keep absolute minutes for service-day
// checks and keep input order for otherwise equal journeys.
function byClock(calls) {
  const bins = new Array(WINDOWS);
  for (let j = 0; j < calls.length; j += 2) {
    const at = calls[j + 1];
    const slot = Math.floor((at % DAY) / WINDOW);
    (bins[slot] ??= []).push(calls[j], at);
  }
  return bins;
}
// Validated coordinates have |z| <= 510000 and |x| <= 450000.
// The stride exceeds the entire z range and the key fits in a safe integer.
const coordinate = p => p[1] * 1048576 + p[2];

function prefer(arrive, leave, wait, old) {
  return !old || arrive < old.arrive ||
    (arrive === old.arrive && (leave > old.leave ||
      (leave === old.leave && wait < old.wait)));
}

const duration = item => item.arrive - item.leave;
const earliest = (a, b) => a.arrive - b.arrive || b.leave - a.leave || a.via - b.via;

// Service-day offset of the second train relative to the first. This
// also covers a call after midnight on the preceding service. A second
// day ahead would always arrive outside the two-day timetable.
export function connectionShift(trip, at, next, start, end) {
  const delta = start - at;
  const shift = delta < MIN_CHANGE ? 1 : delta > MAX_CHANGE ? -1 : 0;
  const wait = delta + shift * DAY;
  if (wait < MIN_CHANGE || wait > MAX_CHANGE) return null;
  if (trip[1] === next[1] && trip[2] === next[2]) return null;
  const arrive = end + shift * DAY;
  return arrive < DAY * 2 && arrive > trip[3] ? shift : null;
}

// The itinerary guide only needs earliest arrivals.
export function connections(out, incoming, day) {
  return connectionChoices(out, incoming, day, false)[0];
}

// Keep at most three examples per interchange in one timetable pass.
// Different rankings can share the same immutable journey.
export function connectionChoices(out, incoming, day, alternatives = true, after = -Infinity) {
  if (!Number.isInteger(day) || day < 0 || day > 6 || coordinate(out.from) === coordinate(incoming.from)) {
    throw Error('Invalid transfer endpoints');
  }
  const ids = new Map();
  for (let i = 0; i < out.places.length; i++) ids.set(coordinate(out.places[i]), i);
  // The two boards list calls away from their anchors. Once either train
  // calls at the opposite endpoint, every later candidate on that board
  // would take the passenger back through an endpoint. Only actual calls
  // count: an express may skip a station served by a local on the same line.
  const destination = ids.get(coordinate(incoming.from));
  const origin = coordinate(out.from);
  let backToOrigin = -1;
  // Only store first-leg calls for stations that also serve the destination.
  const arrivals = new Array(out.places.length);
  let matches = 0;
  const shared = incoming.places.map((p, i) => {
    const key = coordinate(p);
    if (key === origin) backToOrigin = i;
    const id = ids.get(key);
    if (id === undefined || out.places[id][0] !== p[0]) return -1;
    arrivals[id] = [];
    matches++;
    return id;
  });
  if (!matches) return alternatives ? [[], [], []] : [[]];
  for (const trip of out.trips) {
    if (!(trip[0] & (1 << day)) || trip[3] < after) continue;
    for (let i = 4; i < trip.length; i += 2) {
      const id = trip[i];
      if (id === destination) break;
      arrivals[id]?.push(trip, trip[i + 1]);
    }
  }
  const best = new Array(out.places.length);
  const fastest = alternatives && [], latest = alternatives && [];
  const windows = [];
  for (const next of incoming.trips) {
    const end = 2879 - next[3];
    for (let i = 4; i < next.length; i += 2) {
      if (next[i] === backToOrigin) break;
      const via = shared[next[i]];
      if (via < 0) continue;
      const all = arrivals[via];
      if (!all?.length) continue;
      const start = 2879 - next[i + 1];
      // A small station is cheaper to scan directly. Index the others only
      // when a connecting train actually calls there.
      if (all.length <= 64) consider(all, via, start, end, next);
      else {
        const bins = windows[via] ??= byClock(all);
        const first = Math.floor((start + DAY - MAX_CHANGE) / WINDOW);
        const last = Math.floor((start + DAY - MIN_CHANGE) / WINDOW);
        for (let slot = first; slot <= last; slot++) {
          const calls = bins[slot % WINDOWS];
          if (calls) consider(calls, via, start, end, next);
        }
      }
    }
  }
  function consider(calls, via, start, end, next) {
    for (let j = 0; j < calls.length; j += 2) {
      const trip = calls[j], at = calls[j + 1];
      const shift = connectionShift(trip, at, next, start, end);
      if (shift === null || !(next[0] & (1 << ((day + shift + 7) % 7)))) continue;
      const change = start + shift * DAY, wait = change - at;
      const arrive = end + shift * DAY;
      const leave = trip[3], elapsed = arrive - leave;
      const early = prefer(arrive, leave, wait, best[via]);
      const fast = alternatives && (!fastest[via] || elapsed < duration(fastest[via]) ||
        (elapsed === duration(fastest[via]) && prefer(arrive, leave, wait, fastest[via])));
      const late = alternatives && (!latest[via] || leave > latest[via].leave ||
        (leave === latest[via].leave && prefer(arrive, leave, wait, latest[via])));
      if (!early && !fast && !late) continue;
      const item = {
        via, leave, at, change, arrive, wait,
        firstType: trip[1], firstNo: trip[2], secondType: next[1], secondNo: next[2],
        // Keep service-day information for the UI: a +1 arrival is a real
        // post-midnight connection, not a clock-time sort artifact.
        crossesMidnight: arrive >= DAY,
        lateDeparture: leave % DAY >= 23 * 60,
        serviceDay: day
      };
      if (early) best[via] = item;
      if (fast) fastest[via] = item;
      if (late) latest[via] = item;
    }
  }
  const lists = [best.filter(Boolean).sort(earliest)];
  if (alternatives) lists.push(
    fastest.filter(Boolean).sort((a, b) => duration(a) - duration(b) || earliest(a, b)),
    latest.filter(Boolean).sort((a, b) => b.leave - a.leave || earliest(a, b))
  );
  return lists;
}
