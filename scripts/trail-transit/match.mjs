// Check both directions independently. An outward journey ends at the
// first vertex. The way home starts at the last, even on a circular walk.
import { calls, recordCall } from './calls.mjs';
import { readdirSync } from 'node:fs';
import { services } from '../journey/tour-links.mjs';
import { links, pointLookup, radii } from '../journey/connection-matches.mjs';
import { loadAreas } from '../regional-services/areas.mjs';
import { hubs, land, stages } from './sources.mjs';

export function approach(a,b,dry) {
  // Reject obvious sea crossings. Sampling a straight line is a conservative
  // exclusion only. Never claim that this models a footpath or a bridge.
  const n = Math.max(1, Math.ceil(Math.hypot(a.x-b.x,a.z-b.z) / 10));
  for (let i=0; i<=n; i++) {
    if (!dry({x:a.x+(b.x-a.x)*i/n, z:a.z+(b.z-a.z)*i/n})) return false;
  }
  return true;
}

export function usable(link, geo, dry=land) {
  const { site, back, start, end } = link;
  if (site.side !== Number(back)) return false;
  const stop = (back ? start : end).stop;
  if (geo.at(stop.x,stop.z) !== site.district) return false;
  return approach(start.point,start.stop,dry) && approach(end.point,end.stop,dry);
}

export function collect() {
  const geo = loadAreas();
  const { rows, endpoints } = stages(geo);
  const lookup = pointLookup([...hubs(),...endpoints], {...radii, trail:500});
  const records = new Map(), local = new Map();
  const accept = (site,stop,adjacent) => geo.at(stop.x,stop.z) === site.district &&
    approach(site,stop,land) && land(adjacent);
  const regions = readdirSync(new URL('../../public/bus/',import.meta.url)).sort();
  for (const region of regions) {
    if (region === 'coach' || region === 'seoul') continue;
    for (const route of services(region)) {
      for (const call of calls(route,lookup,accept)) recordCall(local,call);
      for (const link of links(route,lookup)) {
        if (!usable(link,geo)) continue;
        const { key } = link.site.row;
        if (!records.has(key)) records.set(key,[]);
        records.get(key).push(link);
      }
    }
  }
  return { rows, records, geo, local };
}
