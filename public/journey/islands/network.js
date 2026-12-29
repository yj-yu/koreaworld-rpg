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

export function distance(p, q) {
  if (!Number.isFinite(p?.lat) || !Number.isFinite(p?.lon) ||
      !Number.isFinite(q?.lat) || !Number.isFinite(q?.lon)) return Infinity;
  return Math.hypot((p.lat - q.lat) * 110950, (p.lon - q.lon) * 88237.38);
}

// Do not extend the boarding radius across the gap between the two stops.
export function meetingDistance(pos, pier) {
  const road = distance(pos, pier);
  return pier.hall ? Math.min(road, distance(pos, pier.hall)) : road;
}

export function nearest(pos) {
  let best = null;
  for (const id of graph.keys()) {
    const metres = meetingDistance(pos, piers[id]);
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

// Earliest arrival through a time-dependent network. Service is FIFO and
// one interval between arrivals and transfers is sufficient at every pier.
function search(origin, time, target, exitOnly, summary) {
  if (!graph.has(origin) || !Number.isFinite(time)) return [];
  const start = { to: origin, end: time, legs: summary ? 0 : [] };
  const trips = new Map([[origin, start]]);
  // Only unsettled piers compete for the next arrival. Update a better
  // route in place to retain discovery order when arrival times tie.
  const pending = new Set([start]);
  while (pending.size) {
    let current;
    for (const p of pending) {
      if (!current || current.end > p.end) current = p;
    }
    // Once settled, the requested return trip cannot be improved.
    if (current.to === target) return current.to === origin ? [] : [current];
    pending.delete(current);
    // The first mainland port ends a recovery trip. Do not let another
    // crossing displace a valid exit when searching for mainland ports.
    if (exitOnly && !piers[current.to].island) continue;
    for (const e of edges(current.to)) {
      const prior = trips.get(e.to);
      if (prior && prior.end <= current.end) continue;
      const slot = next(e, current.end + (current.to !== origin ? 15 : 0));
      if (prior && prior.end <= slot.end) continue;
      const legs = summary ? current.legs + 1 : [...current.legs, { ...e, ...slot }];
      if (prior) {
        prior.end = slot.end;
        prior.legs = legs;
      } else {
        const trip = { to: e.to, end: slot.end, legs };
        trips.set(e.to, trip);
        pending.add(trip);
      }
    }
  }
  if (target !== undefined) return [];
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
