import { readFileSync,readdirSync } from 'node:fs';
import { groundAt } from '../lib/korea-landcover.mjs';
import { boundaryTowns } from '../lib/country/town-boundaries.mjs';
import { portalPlaces } from '../regional-services/portal.mjs';
import { loadAreas } from '../regional-services/areas.mjs';
import { areas } from '../../public/journey/connection-index.js';
import { EST,joinTiles } from '../../public/traffic-ext/bus-net.js';
import { addChoice,links,pointLookup } from './connection-matches.mjs';
import { stopRegister,routeReader } from './rural-stops.mjs';

const root = new URL('../../public/',import.meta.url);
const read = path=>JSON.parse(readFileSync(new URL(path,root)));
const dry = p=>groundAt(p.x,p.z).every(c=>c!==13 && c!==255);
const compare = (a,b)=>a.id<b.id?-1:a.id>b.id?1:0;

function destinations(district) {
  const points = [];
  function add(name,x,z,kind) {
    const area = district({x,z});
    if (!area || area.startsWith('서울') || !dry({x,z})) return;
    // The common matcher calls this side of a link the terminal. Retain
    // the actual kind separately so a market is never shown as a station.
    points.push({name,x,z,kind,type:kind===1?'station':'terminal',area,id:points.length});
  }
  for (const [area,,url] of areas) {
    const pack = read(url);
    if (pack.v!==2 || pack.area!==area) throw Error('Unexpected transport data');
    for (const [name,x,z,,kind] of pack.terms) if (kind===0 || kind===1) add(name,x,z,kind);
  }
  const official = new Set();
  for (const p of portalPlaces(read('../data/places/portal-regions.json'))) {
    if (p.kind==='traditional') official.add([p.name,Math.round(p.x),Math.round(p.z)].join('|'));
  }
  const index = read('app-ext/regional-index.json');
  for (const box of index.nearby.traditional) {
    const key = box.at(-1);
    if (!/^[a-f0-9]{20}$/.test(key)) throw Error('Unknown market shard');
    for (const [name,x,z,kind,id] of read('korea/regional-pages/'+key+'.json')) {
      if (kind==='traditional' && official.has([name,x,z].join('|')) &&
          district({x,z})===index.areas[id]) add(name,x,z,2);
    }
  }
  return pointLookup(points);
}

export function* services() {
  for (const region of readdirSync(new URL('bus/',root)).sort()) {
    if (region==='coach' || region==='seoul') continue;
    const dir = 'bus/'+region+'/';
    const routes = joinTiles(read(dir+'index.json').map(key=>read(dir+'t_'+key+'.json')));
    for (const route of [...routes.values()].sort(compare)) {
      if (!(route.est & EST.stops)) yield [region,route];
    }
  }
}

export function ruralLinks(review) {
  const geo = loadAreas(), town = boundaryTowns();
  const district = p=>geo.names[geo.at(p.x,p.z)];
  const targets = destinations(district);
  const sources = routeReader(stopRegister(town,dry));
  const regular = new Map(), estimates = new Map();
  for (const [region,route] of services()) {
    const source = sources(region,route);
    if (!source?.some(s=>s.ref)) continue;
    function match(stop) {
      const hits = targets(stop).filter(h=>h.gap<=220 && district(stop)===h.point.area);
      // A shelter in the game can be offset from its official road pin.
      // Match by route position and ID, never to the closest platform.
      const ref = source[stop.i].ref;
      if (ref && Math.hypot(stop.x-ref.x,stop.z-ref.z)<=45 &&
          town(stop.x,stop.z)===ref.local && district(stop)) {
        const point = {type:'hamlet',id:ref.key,name:ref.name,local:ref.local,area:district(stop),x:stop.x,z:stop.z};
        hits.push({point,stop,gap:0});
      }
      return hits;
    }
    if (review) review(route,match,district,dry);
    for (const choice of links(route,match)) {
      if (dry(choice.start.stop) && dry(choice.end.stop)) addChoice(route.est?estimates:regular,choice);
    }
  }
  return [...new Set([...regular.values(),...estimates.values()].flat())];
}
