import { revisedLibraries } from './library-revisions.mjs';
import { publicSites, sameDistrict } from '../lib/public-libraries.mjs';
import { readFileSync, readdirSync } from 'node:fs';
import { groundAt } from '../lib/korea-landcover.mjs';
import { loadAreas } from '../regional-services/areas.mjs';
import { areas } from '../../public/journey/connection-index.js';
import { joinTiles } from '../../public/traffic-ext/bus-net.js';
import { addChoice, links, pointLookup, radii } from './connection-matches.mjs';

const root = new URL('../../public/', import.meta.url);
const read = file => JSON.parse(readFileSync(new URL(file,root)));
const dry = p => groundAt(p.x,p.z).every(c=>c!==13 && c!==255);
const key = name => name.replace(/\s/g,'');

export { publicSites, sameDistrict };

export function libraryRecord(names,{name,x,z,area}) {
  if (/폐관|휴관|사립|군부대|병영|교도소|교회|성당|아파트|출입제한/.test(name)) return;
  const records = names.get(name)?.filter(v=>
    Math.hypot(x-v.x,z-v.z)<=1 && sameDistrict(area,v.province,v.district));
  if (records?.length===1) return records[0];
}

export function inputs(geo) {
  const hubs = [], occupied = [], sites = [];
  for (const [area,,url] of areas) {
    const pack = read(url);
    if (pack.area!==area || pack.v!==2) throw Error('Review interchanges in '+area);
    for (const [name,x,z,county,type] of pack.terms) {
      if (type===0 || type===1) hubs.push({name,x,z,county,type:type?'station':'terminal',id:hubs.length});
    }
    occupied.push(...pack.sites);
  }
  const index = read('app-ext/regional-index.json');
  function* pages(kind) {
    for (const box of index.nearby[kind]) {
      const hash = box.at(-1);
      if (!/^[a-f0-9]{20}$/.test(hash)) throw Error('Invalid page');
      yield* read('korea/regional-pages/'+hash+'.json');
    }
  }
  // Avoid co-located tourism results even when those routes are not installed.
  for (const type of ['village','forest','touristinfo','attraction','museum','rail']) {
    occupied.push(...pages(type));
  }
  const names = publicSites(), candidates = [];
  for (const [name,x,z,type,district] of pages('library')) {
    const area = geo.names[geo.at(x,z)];
    const p = {name,x,z,type,area,district};
    if (type!=='library' || !area || area!==index.areas[district] || !dry(p)) continue;
    if (!libraryRecord(names,p)) continue;
    candidates.push(p);
  }
  const {retired,current} = revisedLibraries(candidates);
  for (const p of candidates) {
    if (retired.has(p)) continue;
    const {name,x,z} = p;
    if (occupied.some(([n,a,b])=>Math.hypot(a-x,b-z)<(key(n)===key(name)?500:75))) continue;
    p.id = hubs.length+sites.length;
    current.delete(p);
    sites.push(p);
    occupied.push([name,x,z]);
  }
  if (current.size) throw Error('Check competing sites near revised libraries');
  return {hubs,sites};
}

export function* services() {
  for (const region of readdirSync(new URL('bus/',root)).sort()) {
    if (region==='seoul' || region==='coach') continue;
    const base = 'bus/'+region+'/';
    const routes = joinTiles(read(base+'index.json').map(i=>read(base+'t_'+i+'.json')));
    for (const route of routes.values()) {
      if (route.est!==0) continue;
      route.key = region+'/'+route.id;
      yield route;
    }
  }
}

export function libraryLinks() {
  const geo = loadAreas();
  const {hubs,sites} = inputs(geo);
  const near = pointLookup([...hubs,...sites],{...radii,library:250});
  const choices = new Map();
  for (const route of services()) for (const link of links(route,near)) {
    const {start,end,site,back} = link;
    const stop = (back ? start : end).stop;
    if (geo.names[geo.at(stop.x,stop.z)]!==site.area || !dry(start.stop) || !dry(end.stop)) continue;
    addChoice(choices,link);
  }
  return [...new Set([...choices.values()].flat())];
}
