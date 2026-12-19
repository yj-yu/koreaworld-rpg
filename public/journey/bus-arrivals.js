// All times below are model estimates in game minutes. The published first
// and last times refer to the route origin, not every stop along the line.
const DAY = 1440;

function offsetsFor(route, stops) {
  const times = [0], seq = route.seq;
  let length = 0;
  for (let i = 1; i < seq.length; i++) {
    const a = stops[seq[i - 1]], b = stops[seq[i]];
    if (!a || !b) return null;
    length += Math.hypot(b.x - a.x, b.z - a.z);
    // A stop adds the equivalent of about 16 seconds at 18 km/h.
    times.push(length + 80 * i);
  }
  // Prefer the published duration. An empty field or an implausible
  // round trip (e.g. 1,190 min) falls back to 18 km/h, detour factor 1.2.
  const duration = route.duration > 0 && route.duration <= 480 ? route.duration : length * 1.2 / 300;
  const total = times.at(-1);
  // Treat the two halves of a late-night N bus loop as separate starts.
  // The midpoint is an estimate, not a surveyed turning point.
  const split = /^N\d\d$/.test(route.no) ? times.findIndex(t => t >= total / 2) : -1;
  const cumulative = times.map(t => Math.round(t / (total || 1) * duration));
  return { cumulative, split };
}

function departure(route, offset, minutes) {
  const none = { wait: null, following: null };
  if (![route.first, route.last, offset, minutes].every(Number.isFinite) || route.first < 0 || route.last < 0)
    return { ...none, status: 'unknown' };
  const first = route.first + offset, last = route.last + offset + (route.last < route.first ? DAY : 0);
  const span = last - first, elapsed = ((Math.floor(minutes) - first) % DAY + DAY) % DAY;
  if (span < 0 || span >= DAY) return { ...none, status: 'unknown' };
  if (elapsed > span) return { ...none, first, last, status: 'closed' };
  if (span === 0) return { first, last, wait: 0, following: null, status: 'last' };
  if (!(route.term > 0)) return { ...none, first, last, status: 'unknown' };
  // Fit whole departures between both endpoints. This prevents producing
  // a second bus just beyond the last run, even for overnight routes.
  const count = Math.max(1, Math.round(span / route.term));
  const n = Math.max(0, Math.ceil((elapsed - .5) * count / span));
  const wait = Math.round(n * span / count) - elapsed;
  const following = n < count ? Math.round((n + 1) * span / count) - elapsed : null;
  return { first, last, wait, following, status: n === count ? 'last' : 'active' };
}

// Keep both occurrences when a loop visits a platform in both directions.
// A last stop with no outbound leg cannot take on new passengers.
export function busArrivals(stops, near, hourly) {
  const offsets = new WeakMap();
  function timesOf(route) {
    if (!offsets.has(route)) offsets.set(route, offsetsFor(route, stops));
    return offsets.get(route);
  }
  // Both indices refer to positions in route.seq, not stop IDs. A rider can
  // alight at a night terminus but cannot continue on the next service.
  function rideMinutes(route, boardIndex, alightIndex) {
    if (!route?.seq || !Number.isInteger(boardIndex) || !Number.isInteger(alightIndex) ||
        boardIndex < 0 || boardIndex >= alightIndex || alightIndex >= route.seq.length) return null;
    const t = timesOf(route);
    if (!t || (boardIndex < t.split && alightIndex > t.split)) return null;
    const dt = t.cumulative[alightIndex] - t.cumulative[boardIndex];
    return Number.isFinite(dt) ? Math.max(1, dt) : null;
  }
  function arrivals(stop, minutes) {
    const rows = [];
    for (const route of stop?.routes || []) {
      const t = timesOf(route);
      if (!t) continue;
      for (let index = route.seq.indexOf(stop.i); index >= 0; index = route.seq.indexOf(stop.i, index + 1)) {
        const next = stops[route.seq[index + 1]];
        if (!next) continue;
        const offset = t.cumulative[index] - (t.split > 0 && index >= t.split ? t.cumulative[t.split] : 0);
        rows.push({ route, index, next, offset, ...departure(route, offset, minutes) });
      }
    }
    return rows.sort((a, b) => (a.wait ?? Infinity) - (b.wait ?? Infinity) || a.route.i - b.route.i || a.index - b.index);
  }

  // A shelter and a bus both face along the road. Prefer the next stop to
  // disambiguate opposite directions at the same interchange. Do not
  // substitute the opposite kerb if the nearest service is closed.
  function platform(x, z, tx, tz, minutes, radius = 30) {
    for (const [, stop] of near(x, z, radius)) {
      const all = arrivals(stop, minutes);
      const rows = tx || tz ? all.filter(({ next }) => {
        const dx = next.x - stop.x, dz = next.z - stop.z;
        return dx * tx + dz * tz >= -.1 * Math.hypot(dx, dz);
      }) : all;
      if (all.length && !rows.length) continue;
      const active = rows.filter(r => r.wait != null);
      const perHour = active.reduce((n, r) => n + (r.route.term > 0 ? 60 / r.route.term : 1), 0);
      const flow = hourly(stop, Math.floor(minutes / 60) % 24);
      // Expected queue for uniform arrivals over half a headway. Stop-wide
      // card counts cannot identify a specific passenger or bus.
      const queue = !active.length ? 0 : flow ? flow.on / (2 * perHour) : null;
      const exits = flow && perHour ? flow.off / perHour : null;
      return { stop, rows, active, queue, exits };
    }
    return null;
  }
  return { arrivals, platform, rideMinutes };
}
