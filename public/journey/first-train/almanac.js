import { lines, places, walks, baths, sharedRide } from './network.js';
import { nights, wetMinutes } from './nights.js';
import { neighbors } from './neighbors.js';

// One row per departure rather than one per destination. A passenger
// may inspect a later departure without advancing the game clock.
export function departures(s, at = s.at) {
  const night = nights[s.id];
  const rows = [];
  for (const line of lines) {
    const index = line.calls.findIndex(([id]) => id === at);
    if (index < 0 || index === line.calls.length - 1) continue;
    const delay = line.type === 'train' ? 0 : night.delay;
    for (const [run, start] of line.starts.entries()) {
      const minute = start + line.calls[index][1] + delay;
      if (minute < s.minute || minute >= night.deadline) continue;
      const stops = line.calls.slice(index + 1).map(([id, offset]) => ({
        id, minute: start + delay + offset
      })).filter(stop => stop.minute <= night.deadline);
      if (!stops.length) continue;
      const discount = at === s.at && s.ticket && s.ticket.line !== line.id &&
        minute <= s.ticket.until ? Math.min(line.cost, 1000) : 0;
      rows.push({ line, run, at, minute, stops, discount, fare: line.cost - discount });
    }
  }
  return rows.sort((a, b) => a.minute - b.minute || a.fare - b.fare);
}

export function snapshot(s, at) {
  if (!Object.hasOwn(places, at)) throw new RangeError('Invalid stop');
  const night = nights[s.id];
  const byLine = new Map();
  for (const departure of departures(s, at)) {
    const id = departure.line.id;
    if (!byLine.has(id)) byLine.set(id, []);
    byLine.get(id).push(departure);
  }
  const paths = walks(at).map(path => ({
    ...path, wet: wetMinutes(night, s.minute, path.minutes),
    late: s.minute + path.minutes > night.deadline
  }));
  const requests = Object.entries(neighbors).filter(([id, item]) =>
    item.from === at && !s.done.includes(id) && !s.missed.includes(id) && id !== s.carry &&
    item.due > s.minute + 6);
  return {
    byLine, paths, requests,
    bath: baths.has(at) && !s.bathed && s.minute + 80 <= night.deadline,
    taxi: sharedRide(at, s.minute)
  };
}

// Find a sequence of ordinary board moves to wait for a later vehicle.
// A five-minute wait cannot land on every minute. Never offer to wait
// through the requested departure or a parcel deadline.
export function waitCount(s, row) {
  if (row.at !== s.at || row.minute < s.minute) return null;
  const count = Math.floor((row.minute - s.minute) / 5);
  const after = s.minute + count * 5;
  if (s.carry && after + 4 > neighbors[s.carry].due) return null;
  const first = departures({ ...s, minute: after }).find(d => d.line.id === row.line.id);
  if (first?.run !== row.run || first.minute !== row.minute) return null;
  return count;
}

// Clock intervals do not overlap. Include dry gaps so a player can
// deliberately start a bridge crossing as a shower passes.
export function forecast(s) {
  const night = nights[s.id];
  const periods = [];
  let cursor = s.minute;
  for (const [from, to] of night.showers) {
    if (to <= cursor || from >= night.deadline) continue;
    if (from > cursor) periods.push({ start: cursor, end: from, rain: false });
    cursor = Math.min(to, night.deadline);
    periods.push({ start: Math.max(from, s.minute), end: cursor, rain: true });
  }
  if (cursor < night.deadline) periods.push({ start: cursor, end: night.deadline, rain: false });
  return periods;
}

export function closestDry(s, minutes) {
  for (const interval of forecast(s)) {
    if (interval.rain) continue;
    const waits = Math.ceil((interval.start - s.minute) / 5);
    const start = s.minute + waits * 5;
    if (start + minutes > interval.end) continue;
    return { waits, start };
  }
  return null;
}
