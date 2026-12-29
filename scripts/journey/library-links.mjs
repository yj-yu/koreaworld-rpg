import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { xz } from '../lib/korea-cells.mjs';
import { groundAt } from '../lib/korea-landcover.mjs';
import { loadAreas } from '../regional-services/areas.mjs';
import { areas } from '../../public/journey/connection-index.js';
import { joinTiles } from '../../public/traffic-ext/bus-net.js';
import { addChoice, links, pointLookup, radii } from './connection-matches.mjs';

const root = new URL('../../public/', import.meta.url);
const read = file => JSON.parse(readFileSync(new URL(file,root)));
const dry = p => groundAt(p.x,p.z).every(c=>c!==13 && c!==255);
const key = name => name.replace(/\s/g,'');
const provinces = {
  강원특별자치도:'강원', 경기도:'경기', 충청남도:'충남', 충청북도:'충북',
  경상북도:'경북', 경상남도:'경남', 세종특별자치시:'세종시', 제주특별자치도:'제주',
  광주광역시:'전남광주', 전라남도:'전남광주', 전남광주통합특별시:'전남광주',
  전북특별자치도:'전북', 인천광역시:'인천', 대전광역시:'대전', 울산광역시:'울산',
  대구광역시:'대구', 부산광역시:'부산',
};

export function sameDistrict(area,province,district) {
  const [region,...parts] = area.split(' ');
  return provinces[province]===region && (parts.includes(district) ||
    parts.join('')===district || (area==='세종시' && district===area));
}

export function publicSites() {
  const source = read('../data/places/portal-regions.json').groups.library;
  const pins = source.rows.map(([n,lat,lon])=>[n,Math.round(lat*1e6),Math.round(lon*1e6)]);
  const flags = read('../data/places/public-libraries.json');
  if (flags.version!==1 || flags.classification!=='공공도서관' || flags.url!==source.url ||
      flags.license!==source.license || flags.minimumDate!=='2025-01-01' ||
      createHash('sha256').update(JSON.stringify(pins)).digest('hex')!==flags.sha256) {
    throw Error('Refresh public library classification against the current portal snapshot');
  }
  const names = new Map();
  for (const [i,province,district,date,seats,books] of flags.rows) {
    if (date<flags.minimumDate) throw Error('Outdated library');
    const [name,lat,lon] = source.rows[i];
    const [x,z] = xz(lon,lat);
    if (!names.has(name)) names.set(name,[]);
    names.get(name).push({x,z,province,district,date,seats,books});
  }
  return names;
}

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
  const names = publicSites();
  for (const [name,x,z,type,district] of pages('library')) {
    const area = geo.names[geo.at(x,z)];
    const p = {name,x,z,type,area,district,id:hubs.length+sites.length};
    if (type!=='library' || !area || area!==index.areas[district] || !dry(p)) continue;
    if (!libraryRecord(names,p)) continue;
    if (occupied.some(([n,a,b])=>Math.hypot(a-x,b-z)<(key(n)===key(name)?500:75))) continue;
    sites.push(p);
    occupied.push([name,x,z]);
  }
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
