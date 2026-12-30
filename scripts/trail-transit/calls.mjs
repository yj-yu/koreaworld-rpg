// Unlike a through ride to a terminal, a local call certifies only the
// adjacent leg. Preserve the previous or next stop to indicate direction.
import { countOf, dayOf, EST } from '../../public/traffic-ext/bus-net.js';

export function* calls(route, nearby, accept) {
  if (!route.no || route.est & EST.stops) return;
  const { stops } = route;
  if (stops.some((s,i) => s.i !== i || !s.name || !Number.isFinite(s.x+s.z))) return;
  const days = [1,6,0].reduce((bits,day,i) =>
    countOf(dayOf(route,day)) > 0 ? bits | (1 << i) : bits, 0);
  if (!days) return;
  for (const stop of stops) {
    for (const { point:site, gap } of nearby(stop)) {
      if (site.type !== 'trail') continue;
      // To begin walking we alight here. After walking we board here.
      const previous = !site.side;
      const adjacent = stops[stop.i + (previous ? -1 : 1)];
      if (!adjacent || adjacent.name === stop.name) continue;
      const d = Math.hypot(stop.x-adjacent.x,stop.z-adjacent.z);
      if (d < 25 || d > 5000 || !accept(site,stop,adjacent)) continue;
      yield { site, stop, adjacent, route, gap, days };
    }
  }
}

export function recordCall(store, call) {
  const { site, stop, adjacent, route, days, gap } = call;
  const id = site.row.key;
  if (!store.has(id)) store.set(id,new Map());
  const map = store.get(id);
  // Keep one representative per direction and line number. A second
  // variant with different days must not silently inherit this schedule.
  const key = JSON.stringify([site.side,route.no,stop.name,adjacent.name,days]);
  if (map.has(key) && map.get(key).gap <= gap) return;
  map.set(key,call);
}
