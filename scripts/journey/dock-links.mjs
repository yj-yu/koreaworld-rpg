// Replay the same dated public bike stations and route fragments the game loads.
// A stop name alone cannot distinguish opposite directions or parallel roads.
import { readFileSync, readdirSync } from 'node:fs';
import { dockDirectory } from '../../public/phone/regional-docks.js';
import { groundAt } from '../lib/korea-landcover.mjs';
import { loadAreas } from '../regional-services/areas.mjs';
import { joinTiles, dayOf, departures, EST } from '../../public/traffic-ext/bus-net.js';
import { pointLookup } from './connection-matches.mjs';

const read = url => JSON.parse(readFileSync(url));
const dry = p => groundAt(p.x, p.z).every(c => c !== 13 && c !== 255);

export function* services() {
  const root = new URL('../../public/bus/', import.meta.url);
  for (const region of readdirSync(root).sort()) {
    if (region === 'seoul' || region === 'coach') continue;
    const base = new URL(region + '/', root);
    const routes = joinTiles(read(new URL('index.json', base)).map(i => read(new URL('t_' + i + '.json', base))));
    for (const route of routes.values()) {
      if (!route.no || route.est & EST.stops || route.stops.some((s, i) => s.i !== i)) continue;
      route.key = region + '/' + route.id;
      yield route;
    }
  }
}

export function rentalSites(geo) {
  const data = read(new URL('../../public/data/regional-docks.json', import.meta.url));
  dockDirectory(data);
  const docks = [];
  for (let i = 0; i < data.points.length; i += 3) {
    const [x, z, name] = data.points.slice(i, i + 3);
    const district = geo.at(x, z);
    if (!district || !dry({ x, z })) throw Error('Unexpected rental location ' + i);
    docks.push({ name, x, z, district, area: geo.names[district], type: 'dock', id: i / 3, choices: [] });
  }
  return docks;
}

export function boardings(route, nearby, geo) {
  const days = [1, 6, 0].reduce((mask, wd, i) =>
    mask | (departures(dayOf(route, wd)).length ? 1 << i : 0), 0);
  if (!days) return;
  for (let i = 0; i < route.stops.length - 1; i++) {
    const stop = route.stops[i], next = route.stops[i + 1];
    if (!stop.name || !next.name || stop.name === next.name ||
        Math.hypot(next.x - stop.x, next.z - stop.z) < 25) continue;
    const matches = nearby(stop);
    if (!matches.length || !dry(stop)) continue;
    const district = geo.at(stop.x, stop.z);
    for (const { point, gap } of matches) {
      if (district !== point.district) continue;
      point.choices.push({ stop, next, gap, days, route });
    }
  }
}

// Prefer close stops with published schedules. Give distinct onward directions
// priority over different route numbers calling at the same pair of stops.
export function shortlist(choices) {
  const score = v => v.gap + (v.route.est ? 60 : 0) + (v.days === 7 ? 0 : 25);
  const sorted = choices.slice().sort((a, b) => score(a) - score(b));
  const result = [], directions = new Set(), lines = new Set();
  for (const unique of [true, false]) {
    for (const v of sorted) {
      const pair = v.stop.name + '\n' + v.next.name;
      const line = pair + '\n' + v.route.no;
      if (lines.has(line) || (unique && directions.has(pair))) continue;
      lines.add(line);
      directions.add(pair);
      result.push(v);
      if (result.length === 4) return result;
    }
  }
  return result;
}

export function dockLinks() {
  const geo = loadAreas();
  const docks = rentalSites(geo);
  const near = pointLookup(docks, { dock: 400 });
  for (const route of services()) boardings(route, near, geo);
  for (const dock of docks) dock.choices = shortlist(dock.choices);
  return docks;
}
