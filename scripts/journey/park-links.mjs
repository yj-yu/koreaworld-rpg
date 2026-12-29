import { createHash } from 'node:crypto';
import { readFileSync,readdirSync } from 'node:fs';
import { xz } from '../lib/korea-cells.mjs';
import { groundAt } from '../lib/korea-landcover.mjs';
import { loadAreas } from '../regional-services/areas.mjs';
import { areas } from '../../public/journey/connection-index.js';
import { EST,joinTiles } from '../../public/traffic-ext/bus-net.js';
import { links,pointLookup,addChoice } from './connection-matches.mjs';

const root = new URL('../../public/',import.meta.url);
const read = path=>JSON.parse(readFileSync(new URL(path,root)));
const dry = p=>groundAt(p.x,p.z).every(c=>c!==13 && c!==255);
const fold = name=>name.replace(/\s/g,'');

function parkRegister() {
  const archive = read('../data/places/portal-leisure.json').groups.park;
  const table = read('../data/places/regional-park-types.json');
  const seq = archive.rows.map(([n,a,b])=>[n,Math.round(a*1e6),Math.round(b*1e6)]);
  if (table.version!==1 || table.url!==archive.url || table.license!==archive.license ||
      createHash('sha256').update(JSON.stringify(seq)).digest('hex')!==table.sha256) {
    throw Error('Review park type archive and provenance');
  }
  const byName = new Map();
  for (const [id,type,date] of table.rows) {
    if (!table.types[type] || date<'2025-01-01') throw Error('Invalid park metadata');
    const [name,lat,lon] = archive.rows[id];
    const [x,z] = xz(lon,lat);
    if (!byName.has(name)) byName.set(name,[]);
    byName.get(name).push({x,z,type,date});
  }
  return byName;
}

export function namedPark(name) {
  const label = fold(name);
  if (/미조성|공사중|조성중|폐지|폐쇄|해제|주택재개발|아파트|어린이|예정|놀이터|민간|미개발/.test(label)) return false;
  // Number-only planning names are difficult to disambiguate on a phone.
  const stem = label.replace(/근린|문화|역사|체육|수변|도시농업|공원|제\d+호/g,'');
  return /[가-힣]{2}/.test(stem);
}

export function parkEndpoints(geo) {
  const hubs = [], parks = [], nearby = [];
  for (const [area,,url] of areas) {
    const pack = read(url);
    if (pack.v!==2 || pack.area!==area) throw Error('Check bus pack '+area);
    for (const [name,x,z,county,kind] of pack.terms) {
      if (kind!==0 && kind!==1) continue;
      hubs.push({name,x,z,county,type:kind?'station':'terminal',id:hubs.length});
    }
    nearby.push(...pack.sites);
  }
  const index = read('app-ext/regional-index.json');
  function* pages(kind) {
    for (const box of index.nearby[kind]) {
      const key = box.at(-1);
      if (!/^[a-f0-9]{20}$/.test(key)) throw Error('Invalid page key');
      yield* read('korea/regional-pages/'+key+'.json');
    }
  }
  // Use search layers as exclusions even if no optional directory is installed.
  for (const kind of ['village','forest','touristinfo','attraction','museum','rail','library']) {
    nearby.push(...pages(kind));
  }
  const register = parkRegister();
  for (const [name,x,z,type,district] of pages('park')) {
    const area = geo.names[geo.at(x,z)];
    if (!area || area.startsWith('서울') || area!==index.areas[district] || type!=='park' || !namedPark(name)) continue;
    const matches = register.get(name)?.filter(p=>Math.hypot(p.x-x,p.z-z)<=1);
    if (matches?.length!==1 || !dry({x,z})) continue;
    if (nearby.some(([n,a,b])=>Math.abs(x-a)<500 && Math.hypot(x-a,z-b)<(fold(n)===fold(name)?500:75))) continue;
    const park = {name,x,z,type,area,district,id:hubs.length+parks.length,reference:matches[0]};
    parks.push(park);
    nearby.push([name,x,z]);
  }
  return {hubs,parks};
}

export function* parkServices() {
  for (const r of readdirSync(new URL('bus/',root)).sort()) {
    if (r==='seoul' || r==='coach') continue;
    const dir = 'bus/'+r+'/';
    const routes = joinTiles(read(dir+'index.json').map(id=>read(dir+'t_'+id+'.json')));
    for (const route of routes.values()) {
      if (route.est & EST.stops) continue;
      route.key = r+'/'+route.id;
      yield route;
    }
  }
}

export function parkLinks() {
  const geo = loadAreas();
  const {hubs,parks} = parkEndpoints(geo);
  const near = pointLookup([...hubs,...parks]);
  const documented = new Map(), estimated = new Map();
  for (const route of parkServices()) for (const v of links(route,near)) {
    const {site,start,end,back} = v;
    const stop = (back ? start : end).stop;
    if (geo.names[geo.at(stop.x,stop.z)]!==site.area || !dry(start.stop) || !dry(end.stop)) continue;
    // Preserve fully documented options even when a shorter route has
    // estimated run counts. No stop order is ever inferred.
    addChoice(route.est ? estimated : documented,v);
  }
  return [...new Set([...documented.values(),...estimated.values()].flat())];
}
