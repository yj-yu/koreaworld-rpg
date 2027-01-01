// Ministry of Oceans and Fisheries, 바다내비 여객선 운항항로, 2026-06-07
// https://www.data.go.kr/data/15134237/fileData.do (unrestricted)
// KOMSA, 여객선 항해정보, 2026-05-26
// https://www.data.go.kr/data/15042771/fileData.do (unrestricted)
// Each row is a game link between known calls. A route can make other stops.
// Vehicle type is evidence of a ship on the route, not permission to take a car.
// Minutes and frequency below are game estimates. Never interpolate between
// these stops: several source waypoints are rounded to hundredths of a degree.
import { piers } from './piers.js';

const links = [
  // from, to, minutes, interval, vessel (source keys in scripts/audit-island-routes.py)
  ['incheon', 'deok', 90, 150, 'mixed'],
  ['daebu', 'deok', 110, 240, 'car'],
  ['sammok', 'jangbong', 40, 60, 'car'],
  ['gudo', 'gopa', 35, 180, 'car'],
  ['sinjin', 'gaui', 30, 180, 'car'],
  ['daecheon', 'janggo', 70, 180, 'car'],
  ['hyang', 'songi', 95, 240, 'car'],
  ['hyang', 'nak', 80, 180, 'car'],
  ['docho', 'ui', 70, 240, 'car'],
  ['mokpo', 'docho', 130, 180, 'car'],
  ['mokpo', 'hong', 150, 240, 'foot'],
  ['mokpo', 'jeju', 270, 360, 'car'],
  ['wando', 'cheong', 50, 90, 'car'],
  ['wando', 'jeju', 160, 240, 'car'],
  ['wando', 'chuja', 90, 300, 'unknown'],
  ['chuja', 'jeju', 75, 300, 'unknown'],
  ['paeng', 'chang', 40, 100, 'unknown'],
  ['chang', 'gwan', 45, 180, 'unknown'],
  ['nok', 'jeju', 220, 360, 'car'],
  ['nok', 'geo', 180, 300, 'car'],
  ['yeosu', 'geo', 130, 240, 'foot'],
  ['tong', 'somae', 90, 180, 'unknown'],
  ['jeogu', 'somae', 50, 120, 'foot'],
  ['tong', 'dang', 85, 180, 'mixed'],
  ['gunsan', 'eocheong', 150, 300, 'car'],
  ['jangja', 'mal', 55, 180, 'car'],
  ['pohang', 'jeo', 180, 300, 'mixed'],
  ['gang', 'jeo', 195, 360, 'foot'],
  // Selected calls from Yeosu City's guide in ../regional-pass/ferry.js.
  // Estimated bidirectional game hops, not a real timetable or a vehicle
  // guarantee. Retain the direct Yeosu to Geomundo option and its saved id.
  ['nangdo', 'sado', 12, 45, 'unknown'],
  ['sado', 'chudo', 8, 45, 'unknown'],
  ['chudo', 'sanghwa', 18, 45, 'unknown'],
  ['sanghwa', 'hahwa', 10, 45, 'unknown'],
  ['yeosu', 'jedo', 55, 60, 'unknown'],
  ['jedo', 'gaedo', 12, 60, 'unknown'],
  ['gaedo', 'jabong', 10, 60, 'unknown'],
  ['jabong', 'songgo', 25, 60, 'unknown'],
  ['songgo', 'hamgumi', 12, 60, 'unknown'],
  ['yeocheon', 'yusong', 10, 45, 'unknown'],
  ['yusong', 'uhak', 15, 45, 'unknown'],
  ['uhak', 'ando', 20, 45, 'unknown'],
  ['ando', 'seogoji', 10, 45, 'unknown'],
  ['seogoji', 'yeokpo', 16, 45, 'unknown'],
  ['yeosu', 'sonjuk', 85, 120, 'unknown'],
  ['sonjuk', 'daedong', 35, 120, 'unknown'],
  ['daedong', 'dongdo', 65, 120, 'unknown'],
  ['dongdo', 'seodo', 10, 120, 'unknown'],
  ['seodo', 'geo', 15, 120, 'unknown'],
  // Selected calls in regional-pass/port-yeosu.json and port-courses.mjs.
  // Sonjuk is the mainland connection via Yeosu. Skip the Pyeongdo call.
  ['baegya', 'yeoseok', 20, 60, 'unknown'],
  ['yeoseok', 'mojeon', 8, 60, 'unknown'],
  ['mojeon', 'dunbyeong', 35, 60, 'unknown'],
  ['gunnae', 'dsongdo', 10, 60, 'unknown'],
  ['dsongdo', 'wolho', 18, 60, 'unknown'],
  ['wolho', 'dokjeong', 10, 60, 'unknown'],
  ['daedura', 'nabal', 8, 60, 'unknown'],
  ['nabal', 'woljeon', 12, 60, 'unknown'],
  ['woljeon', 'hoenggan', 12, 60, 'unknown'],
  ['sonjuk', 'sogeomun', 15, 120, 'unknown'],
  ['sogeomun', 'gwangdo', 45, 120, 'unknown'],
  // Visit Jeju, CNTS_300000000014703: the Udo endpoints vary by sailing.
  ['seong', 'udo', 15, 30, 'restricted'],
  ['seong', 'udo2', 15, 30, 'restricted'],
  ['gaochi', 'saryang', 45, 120, 'car'],
  ['unjin', 'mara', 35, 90, 'foot'],
  ['sani', 'mara', 30, 80, 'foot'],
  ['songgong', 'heuksan', 155, 240, 'car'],
  ['singi', 'yeocheon', 30, 90, 'car'],
  ['hwaheung', 'soan', 60, 120, 'car'],
  ['junghwa', 'yokji', 65, 150, 'car'],
  ['tong', 'dumi', 95, 240, 'car'],
  ['mukho', 'sadong', 190, 360, 'foot'],
];

export const sailings = links.map(([a, b, minutes, interval, vessel]) => ({
  a, b, minutes, interval, vessel, id: a + '/' + b, schedule: 'estimate',
}));

// On-island connections require a real change of pier. They never board a ship.
const land = [
  ['songgo', 'yeocheon', 30], // change piers on Geumodo
  ['gaedo', 'yeoseok', 25],
  ['dokjeong', 'woljeon', 20],
  ['udo', 'udo2', 30],
  ['jeju', 'seong', 100],
  ['jeo', 'sadong', 25],
  ['jeju', 'unjin', 100],
  ['unjin', 'sani', 20],
].map(([a, b, minutes]) => ({ a, b, minutes, id: a + '/' + b, land: true }));

const graph = new Map(Object.keys(piers).map(id => [id, []]));
for (const line of [...sailings, ...land]) {
  for (const [from, to] of [[line.a, line.b], [line.b, line.a]]) {
    graph.get(from).push({ ...line, from, to });
  }
}

export const edges = id => graph.get(id) || [];
export const leg = (from, to) => edges(from).find(e => e.to === to);

function boundedDistance(p, q, limit) {
  if (!Number.isFinite(p?.lat) || !Number.isFinite(p?.lon) ||
      !Number.isFinite(q?.lat) || !Number.isFinite(q?.lon)) return Infinity;
  const z = (p.lat - q.lat) * 110950;
  if (Math.abs(z) > limit) return Infinity;
  const x = (p.lon - q.lon) * 88237.38;
  return Math.abs(x) > limit ? Infinity : Math.hypot(z, x);
}

export function distance(p, q) {
  return boundedDistance(p, q, Infinity);
}

// Do not extend the boarding radius across the gap between the two stops.
export function meetingDistance(pos, pier, limit = Infinity) {
  const road = boundedDistance(pos, pier, limit);
  const best = pier.hall ? Math.min(road, boundedDistance(pos, pier.hall, limit)) : road;
  return best <= limit ? best : Infinity;
}

export function nearest(pos) {
  if (!Number.isFinite(pos?.lat) || !Number.isFinite(pos?.lon)) return null;
  let best = null;
  for (const id of graph.keys()) {
    const pier = piers[id];
    // Most added stops lie along a few short chains. Keep the alternate
    // terminal entrance eligible even if the road point is out of range.
    if (!pier.hall && Math.abs(pos.lat - pier.lat) * 110950 > 180) continue;
    const metres = meetingDistance(pos, pier, 180);
    if (metres <= 180 && (!best || metres < best.metres)) best = { id, metres };
  }
  return best;
}

export function hold(weather) {
  const w = weather?.liveData;
  if (weather?.liveOn || weather?.climOn) {
    if (w?.windSpeedMs >= 11 || (weather.liveOn && w?.waveM > 3)) return 'wind';
    if (weather.foggy || (weather.liveOn && w?.visM != null && w.visM < 1000)) return 'fog';
  } else if (weather?.mode === 'wind') return 'wind';
  return null;
}

export const minute = d => d.getHours() * 60 + d.getMinutes();

// Keep the daily service bounds shared by the forward and reverse planners.
const close = 18 * 60;
const opening = line => 390 + (line.from === line.b ? 15 : 0);

// Callers decide whether the deadline applies to departure or arrival.
export function lastDeparture(line, cutoff) {
  if (cutoff < 0) return null;
  if (line.land) return next(line, cutoff);
  const first = opening(line);
  if (cutoff < first) return null;
  const intervals = Math.floor((Math.min(close, cutoff) - first) / line.interval);
  const start = first + intervals * line.interval;
  return { start, end: start + line.minutes };
}

export function next(leg, time) {
  if (leg.land) return { start: time, end: time + leg.minutes };
  // In-game interpolation only. No live departure data in the route sources.
  const base = Math.floor(time / 1440) * 1440;
  const first = opening(leg);
  let departure = first + Math.max(0, Math.ceil((time - base - first) / leg.interval)) * leg.interval;
  if (departure > close) departure = 1440 + first;
  return { start: base + departure, end: base + departure + leg.minutes };
}

// An earlier arrival at a transfer is not always a better journey. A
// slower direct boat may catch the same onward service as two fast hops.
// Expand all routes with n legs before extending any route with n + 1.
// A new layer only needs ports reached strictly earlier than all shorter
// paths. Service is FIFO, so a discarded arrival can never win downstream.
function search(origin, time, target, exitOnly, summary) {
  if (!graph.has(origin) || !Number.isFinite(time) || origin === target) return [];
  // A single destination only needs the winning itinerary. Keep one
  // incoming crossing per queued stop until the search is finished.
  const single = target !== undefined;
  const compact = single || summary;
  const start = { to: origin, end: time, legs: compact ? 0 : [] };
  const trips = new Map([[origin, start]]);
  const queue = [start];
  let limit = Infinity;
  for (let i = 0; i < queue.length; i++) {
    const current = queue[i];
    // An older layer must still be expanded if a longer path has already
    // improved its arrival. Its shorter prefix may save a change later.
    const ready = current.end + (current === start ? 0 : 15);
    if (ready >= limit || (exitOnly && !piers[current.to].island)) continue;
    const count = (compact ? current.legs : current.legs.length) + 1;
    for (const e of edges(current.to)) {
      const prior = trips.get(e.to);
      if (prior && prior.end <= ready + e.minutes) continue;
      const slot = next(e, ready);
      if (slot.end >= limit || (prior && prior.end <= slot.end)) continue;
      const legs = compact ? count : [...current.legs, { ...e, ...slot }];
      if (e.to === target) limit = slot.end;
      let trip = prior;
      if (prior && (compact ? prior.legs : prior.legs.length) === count) {
        // This layer has not started yet. Reuse its queue entry.
        prior.end = slot.end;
        prior.legs = legs;
      } else {
        trip = { to: e.to, end: slot.end, legs };
        trips.set(e.to, trip);
        queue.push(trip);
      }
      if (single) {
        trip.previous = current;
        trip.edge = e;
        trip.departure = slot.start;
      }
    }
  }
  if (single) {
    const result = trips.get(target);
    if (!result) return [];
    const legs = new Array(result.legs);
    for (let step = result; step !== start; step = step.previous) {
      legs[step.legs - 1] = { ...step.edge, start: step.departure, end: step.end };
    }
    return [{ to: target, end: result.end, legs }];
  }
  trips.delete(origin);
  if (summary) return trips.values();
  return [...trips.values()].sort((a, b) => a.end - b.end);
}

export function itineraries(origin, time, { target, exitOnly } = {}) {
  return search(origin, time, target, exitOnly, false);
}

// The journal only needs arrival times and leg counts. Avoid allocating
// full paths or sorting them before rendering the visible cards.
export function arrivalSummaries(origin, time) {
  return search(origin, time, undefined, false, true);
}
