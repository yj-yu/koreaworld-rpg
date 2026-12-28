// Island journeys start on game roads. Do not navigate to an offshore
// vessel, infer sailing times, or use an island's recovery radius.
import { createHash } from 'node:crypto';
import { piers } from '../../public/journey/islands/piers.js';

const credit = 'Island journey meeting points, OpenStreetMap via Overture (ODbL), ESA WorldCover (CC BY 4.0)';
const radius = 350;
const distance = (p, lat, lon) => Math.hypot((lat - p.lat) * 110950, (lon - p.lon) * 88237.38064104556);

export function attachIslandHubs(pack) {
  pack.hubs = pack.hubs.filter(h => h[0] !== 'port' || h[5] !== radius);
  if (pack.hubSources?.includes(credit)) {
    pack.hubSources = pack.hubSources.filter(s => s !== credit);
    if (!pack.hubSources.length) delete pack.hubSources;
  }
  let added = 0;
  for (const [key, pier] of Object.entries(piers)) {
    if (pack.hubs.some(([kind, name, lat, lon]) => kind === 'port' &&
      (pier.name === name || distance(pier, lat, lon) <= radius))) continue;
    // Reserve the full shelter adjustment so a moved boarding position
    // remains within the walking limit. Require both directions of use.
    const near = new Set();
    for (const [i, s] of pack.stops.entries()) {
      if (Math.abs(s.lat - pier.lat) > radius / 110950) continue;
      if (distance(pier, s.lat, s.lon) <= radius - 45) near.add(i);
    }
    if (!near.size) continue;
    let board = false, exit = false;
    for (const route of pack.routes) {
      if (route.departures?.length === 0) continue;
      for (const [i, stop] of route.stops.entries()) {
        if (!near.has(stop)) continue;
        if (i > 0) exit = true;
        if (i + 1 < route.stops.length) board = true;
      }
      if (board && exit) break;
    }
    if (!board || !exit) continue;
    const id = -1 - createHash('sha256').update('island/' + key).digest().readUIntBE(0, 6);
    if (pack.hubs.some(row => row[4] === id)) throw Error('Conflicting hub ' + key);
    pack.hubs.push(['port', pier.name, pier.lat, pier.lon, id, radius]);
    added++;
  }
  if (added) (pack.hubSources ??= []).push(credit);
  return added;
}
