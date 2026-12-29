// Distances are measured on the game map. They match points, not footpaths.
// Never use the town centre, a route's display number, or its destination text
// to infer that a bus passes a particular stop.
import { EST, dayOf, departures } from '../../public/traffic-ext/bus-net.js';

export const radii = { terminal: 280, station: 280, airport: 500, park: 200, rail: 360, market: 350, heritage: 400, ferry: 500 };
const distance = (a,b) => Math.hypot(a.x-b.x, a.z-b.z);
const cell = 500;

export function pointLookup(points, distances = radii) {
  const grid = new Map();
  for (const point of points) {
    const key = Math.floor(point.x/cell)*65536 + Math.floor(point.z/cell);
    if (!grid.has(key)) grid.set(key, []);
    grid.get(key).push(point);
  }
  return stopsNear(grid,distances);
}

function stopsNear(grid,radii) {
  return stop => {
    const hits = [];
    const x = Math.floor(stop.x/cell), z = Math.floor(stop.z/cell);
    for (let i=x-1; i<=x+1; i++) for (let j=z-1; j<=z+1; j++) {
      const points = grid.get(i*65536+j);
      if (!points) continue;
      for (const point of points) {
        const gap = distance(stop, point);
        if (point.type==='airport' && (gap>point.reach || !/공항|국제선청사|국내선청사/.test(stop.name))) continue;
        if (gap <= radii[point.type]) hits.push({ stop, point, gap: Math.round(gap) });
      }
    }
    return hits;
  };
}

// Use the same day fallback and zero-run handling as bus-service.js.
function dayMask(route) {
  let mask = 0;
  for (const [bit, day] of [[1,1], [2,6], [4,0]]) {
    if (departures(dayOf(route,day)).length) mask |= bit;
  }
  return mask;
}

export function* links(route, nearby) {
  const { stops, turn, no } = route;
  if (stops.length < 2 || !no || stops.some((s,i) => !s.name || s.i !== i)) return;
  const days = dayMask(route);
  if (!days) return;
  const terms = [], sites = [], lengths = [0];
  for (const stop of stops) {
    const i = stop.i;
    if (i) lengths[i] = lengths[i-1] + distance(stops[i-1], stop);
    for (const hit of nearby(stop)) {
      const hub = hit.point.type === 'terminal' || hit.point.type === 'station' || hit.point.type === 'airport';
      (hub ? terms : sites).push(hit);
    }
  }
  for (const t of terms) for (const p of sites) {
    // Rail arrivals connect to visits and ferry stops. Station-to-station
    // directions already belong to the train planner.
    if (t.point.type === 'station' && p.point.type === 'rail') continue;
    const back = t.stop.i > p.stop.i;
    const [start,end] = back ? [p,t] : [t,p];
    const a = start.stop.i, b = end.stop.i;
    // Do not ride through the terminus. A reverse trip needs separately
    // recorded downstream stops, even if both directions share a number.
    if (a === b || a < turn && turn < b || start.stop.name === end.stop.name) continue;
    const direct = distance(start.stop,end.stop), arc = lengths[b] - lengths[a];
    if (direct < 800 || arc > direct*4 || arc > 75000 || b-a > 100) continue;
    const gap = start.gap + end.gap;
    if (distance(t.point,p.point) < 1000 || direct < 2*gap) continue;
    // Prefer documented stop orders, then a short approach and fewer stops.
    const cost = (route.est & EST.stops ? 10000 : 0) + gap + 14*(b-a);
    yield { terminal:t.point, site:p.point, back, route, days, cost,
      start, end, next:stops[a+1], count:b-a };
  }
}

// Retain up to three different route numbers per direction and service day.
// Avoid keeping a bus's timetable or its entire stop list in the web data.
export function addChoice(choices, link) {
  const { terminal, site, back, days, cost, route } = link;
  const pair = terminal.id + '/' + site.id + '/' + Number(back);
  for (const day of [1,2,4]) if (days & day) {
    const key = pair + '/' + day;
    let list = choices.get(key);
    if (!list) choices.set(key, list = []);
    const same = list.findIndex(v => v.route.no === route.no);
    if (same >= 0) {
      if (list[same].cost <= cost) continue;
      list.splice(same,1);
    } else if (list.length === 3 && list[2].cost <= cost) continue;
    list.push(link);
    list.sort((a,b)=>a.cost-b.cost);
    if (list.length > 3) list.pop();
  }
}
