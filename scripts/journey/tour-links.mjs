// Join published search pins to the playable travel hubs. A matching
// district identifies a candidate. It does not establish a walking route.
import { readFileSync } from 'node:fs';
import { areas } from '../../public/journey/connection-index.js';
import { RAIL_DATA } from '../../public/journey/rail-data.js';
import { xz } from '../lib/korea-cells.mjs';
import { groundAt } from '../lib/korea-landcover.mjs';
import { loadAreas } from '../regional-services/areas.mjs';
import { links, pointLookup, radii, addChoice } from './connection-matches.mjs';
import { EST, joinTiles } from '../../public/traffic-ext/bus-net.js';

const root = new URL('../../public/',import.meta.url);
const read = name => JSON.parse(readFileSync(new URL(name,root)));
export const countyKinds = new Set(['market','traditional','park']);
const kinds = ['village','forest','touristinfo','attraction','museum','rail',...countyKinds];
const dry = ({x,z}) => groundAt(x,z).every(c=>c!==13 && c!==255);
const near = (p,q,r) => Math.abs(p.x-q.x)<r && Math.hypot(p.x-q.x,p.z-q.z)<r;
const key = name => name.replace(/\s/g,'');

export function destinations(geo) {
  const hubs = [], existing = [], candidates = [];
  for (const [area,,url] of areas) {
    const pack = read(url);
    if (pack.area!==area || pack.v!==2) throw Error('Check travel hubs in '+area);
    for (const [name,x,z,county,type] of pack.terms) {
      if (![0,1].includes(type)) throw Error('Check hub kind');
      hubs.push({name,x,z,area,county,type:type?'station':'terminal',id:hubs.length});
    }
    for (const [name,x,z] of pack.sites) existing.push({name:key(name),x,z});
  }
  // Exclude even train planner stations which have no bus results yet.
  for (const [name,lat,lon] of RAIL_DATA.stations) {
    const [x,z] = xz(lon,lat);
    existing.push({name:key(name.replace(/역?$/,'역')),x,z});
  }
  const index = read('app-ext/regional-index.json');
  for (const type of kinds) {
    const local = [];
    for (const box of index.nearby[type]) {
      const page = box.at(-1);
      if (!/^[a-f0-9]{20}$/.test(page)) throw Error('Invalid regional page');
      for (const [name,x,z,kind,district] of read('korea/regional-pages/'+page+'.json')) {
        const area = geo.names[geo.at(x,z)];
        if (type!==kind || !area || area.startsWith('서울') || area!==index.areas[district]) continue;
        if (countyKinds.has(type) && !area.endsWith('군')) continue;
        const point = {type,area,name,x,z,id:hubs.length+candidates.length};
        const label = key(name);
        if (existing.some(p=>near(p,point,p.name===label?500:50)) ||
            local.some(p=>near(p,point,50)) || !dry(point)) continue;
        candidates.push(point);
        local.push(point);
      }
    }
  }
  return {hubs,candidates};
}

export function* services(region) {
  const dir = 'bus/'+region+'/';
  const routes = joinTiles(read(dir+'index.json').map(id=>read(dir+'t_'+id+'.json')));
  for (const route of routes.values()) {
    if (route.est & EST.stops) continue;
    route.key = region+'/'+route.id;
    yield route;
  }
}

export function eligible(link,geo) {
  const {route,start,end,site,back} = link;
  const stop = (back ? start : end).stop;
  return !(route.est & EST.stops) && geo.names[geo.at(stop.x,stop.z)]===site.area &&
    dry(start.stop) && dry(end.stop);
}

export function tourLinks(regions) {
  const geo = loadAreas();
  const {hubs,candidates} = destinations(geo);
  const limits = { ...radii };
  for (const kind of kinds) limits[kind] = 250;
  const lookup = pointLookup([...hubs,...candidates],limits);
  const selected = new Map();
  for (const region of regions) {
    for (const route of services(region)) {
      for (const link of links(route,lookup)) {
        if (eligible(link,geo)) addChoice(selected,link);
      }
    }
  }
  const visits = [...new Set([...selected.values()].flat())];
  // Resolve co-located attractions after matching, so an unserved
  // neighbour cannot hide a destination with a usable service.
  const served = new Set(visits.map(v=>v.site)), kept = [];
  for (const p of candidates) {
    if (!served.has(p)) continue;
    const county = countyKinds.has(p.type);
    const label = key(p.name);
    if (!kept.some(q=>near(p,q,county && key(q.name)===label ? 500 : 75))) kept.push(p);
  }
  const allowed = new Set(kept);
  // Preserve all existing hub, stop, line and destination indices. A
  // county entry may be encountered earlier on a shared bus route.
  const base = [], extra = [];
  for (const v of visits) if (allowed.has(v.site)) {
    (countyKinds.has(v.site.type) ? extra : base).push(v);
  }
  return base.concat(extra);
}
