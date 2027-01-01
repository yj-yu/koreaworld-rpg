// Offline matching against the same ordered stops used by the game's buses.
// Match each end independently. Never assign a service based on a nearby pin.
import { readFileSync } from 'node:fs';
import { areas } from '../../public/journey/connection-index.js';
import { provinces } from '../../public/journey/rural/villages/catalog.js';
import { xz } from '../lib/korea-cells.mjs';
import { groundAt } from '../lib/korea-landcover.mjs';
import { loadAreas } from '../regional-services/areas.mjs';
import { services } from './rural-links.mjs';
import { links, pointLookup, radii } from './connection-matches.mjs';

const read = url => JSON.parse(readFileSync(url));
const dry = p => groundAt(p.x, p.z).every(c => c !== 13 && c !== 255);
export const reach = 400;

export function programPoints(district) {
  const points = [];
  for (const [area,,url] of areas) {
    const pack = read(url);
    if (pack.v !== 2 || pack.area !== area) throw Error('Review interchange records');
    for (const [name,x,z,,kind] of pack.terms) {
      if (kind !== 0 && kind !== 1) continue;
      points.push({ name, x, z, type:kind ? 'station' : 'terminal', id:points.length });
    }
  }
  for (const [province,,url] of provinces) {
    const page = read(url);
    if (page.version !== 1 || page.province !== province) throw Error('Review village records');
    for (const [name,i,lat,lon] of page.rows) {
      const [x,z] = xz(lon / 1e6, lat / 1e6);
      const area = district({x,z});
      if (!area?.endsWith(page.towns[i])) throw Error('Review district of ' + name);
      const p = { name, x, z, lat, lon, province, area, type:'program', id:points.length };
      if (dry(p)) points.push(p);
    }
  }
  return points;
}

// Prefer a documented service over a modelled timetable. Keep the best
// option for each direction and day, not an entire route per village.
export function remember(site, link) {
  const base = link.back ? 3 : 0;
  const choices = site.choices ??= [];
  for (let i = 0; i < 3; i++) {
    if (!(link.days & (1 << i))) continue;
    const old = choices[base + i];
    if (!old || (Boolean(old.route.est) !== Boolean(link.route.est)
      ? !link.route.est : link.cost < old.cost)) choices[base + i] = link;
  }
}

export function programRides() {
  const geo = loadAreas();
  const district = p => geo.names[geo.at(p.x,p.z)];
  const points = programPoints(district);
  const near = pointLookup(points, { ...radii, program:reach });
  for (const [,route] of services()) {
    for (const link of links(route, near)) {
      const { start, end, site, back } = link;
      if (district((back ? start : end).stop) !== site.area) continue;
      if (!dry(start.stop) || !dry(end.stop)) continue;
      remember(site, link);
    }
  }
  return points.filter(p => p.type === 'program');
}
