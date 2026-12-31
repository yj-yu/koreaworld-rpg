import { readFileSync } from 'node:fs';
import { groundAt } from '../lib/korea-landcover.mjs';
import { boundaryTowns } from '../lib/country/town-boundaries.mjs';
import { loadAreas } from '../regional-services/areas.mjs';
import { dayOf, departures, joinTiles } from '../../public/traffic-ext/bus-net.js';
import { routeReader, stopRegister } from './rural-stops.mjs';

// The source terms and stop identity rules were reviewed for these feeds.
// Scope refers to the operator. Both ends must still belong to one district.
const feeds = {
  gangwon:['chuncheon','pyeongchang','wonju'],
  chungcheong:['chungju','sejong'],
  gyeongbuk:['daegu'],
  gyeongnam:['changnyeong','miryang','ulsan','yangsan'],
  'gyeonggi-north':['dongducheon','gapyeong','namyangju','pocheon','uijeongbu','yangju','yeoncheon'],
  'gyeonggi-south':['ansan','gwangju','hwaseong','icheon','suwon','yangpyeong','yeoju'],
  jeju:['jeju']
};
const dist = (a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const dry = p=>groundAt(p.x,p.z).every(c=>c!==13 && c!==255);
const read = path=>JSON.parse(readFileSync(new URL('../../'+path,import.meta.url)));

function* reviewedServices() {
  for (const [region,cities] of Object.entries(feeds)) {
    for (const city of cities) {
      const {sources} = read('data/bus/routes/'+region+'/'+city+'.json');
      if (!sources.length || !sources.every(s=>s.license==='이용허락범위 제한 없음')) {
        throw Error('Review source terms for '+city);
      }
    }
    const path = 'public/bus/'+region+'/';
    const routes = joinTiles(read(path+'index.json').map(key=>read(path+'t_'+key+'.json')));
    for (const id of [...routes.keys()].sort()) {
      const route = routes.get(id);
      if (!route.est && cities.includes(id.split(':')[0])) yield [region,route];
    }
  }
}

// A second visit to the same terminal can mark a separate run even
// when the feed supplies no turn or marks a different turning point.
// Do not exclude an opposite platform just because the names match.
const sameStop = (a,b)=>a.name===b.name && a.x===b.x && a.z===b.z;

// Reject a repeated boarding/alighting name inside the leg. A player
// should not have to guess which occurrence the displayed stop means.
export function directLeg(route,a,b) {
  const i = a.stop.i, j = b.stop.i;
  if (i>=j || j-i>100 || i<route.turn && route.turn<j) return false;
  if (a.area!==b.area || a.key===b.key || a.stop.name===b.stop.name) return false;
  const direct = dist(a.stop,b.stop), path = b.length-a.length;
  if (direct<1000 || path>75000 || path>direct*4) return false;
  for (let k=i+1;k<j;k++) {
    const stop = route.stops[k], label = stop.name;
    if (sameStop(stop,route.stops[0]) || sameStop(stop,route.stops.at(-1))) return false;
    if (label===a.stop.name || label===b.stop.name) return false;
  }
  return true;
}

export function villageLinks() {
  const town = boundaryTowns(), geo = loadAreas();
  const sources = routeReader(stopRegister(town,dry));
  const links = [];
  for (const [region,route] of reviewedServices()) {
    const source = sources(region,route);
    if (!source || !route.no || route.stops.some((s,i)=>s.i!==i || !s.name)) continue;
    let days = 0;
    for (const [bit,d] of [[1,1],[2,6],[4,0]]) {
      if (departures(dayOf(route,d)).length) days |= bit;
    }
    if (!days) continue;
    const calls = [];
    let length = 0;
    for (const stop of route.stops) {
      if (stop.i) length += dist(route.stops[stop.i-1],stop);
      const ref = source[stop.i].ref;
      if (!ref || dist(stop,ref)>45 || town(stop.x,stop.z)!==ref.local || !dry(stop)) continue;
      const area = geo.names[geo.at(stop.x,stop.z)];
      if (!area || area!==geo.names[geo.at(ref.x,ref.z)]) continue;
      const end = {stop,length,area,local:ref.local,key:ref.key,name:ref.name,gap:0};
      for (const start of calls) {
        if (!directLeg(route,start,end)) continue;
        const count = stop.i-start.stop.i;
        links.push({start,end,route,days,count,next:route.stops[start.stop.i+1]});
      }
      calls.push(end);
    }
  }
  return links;
}
