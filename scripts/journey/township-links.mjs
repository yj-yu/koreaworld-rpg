import { readdirSync,readFileSync } from 'node:fs';
import { joinTiles,EST } from '../../public/traffic-ext/bus-net.js';
import { pointLookup,links,addChoice,radii } from './connection-matches.mjs';
import { townshipInputs,dry,types,villageTypes } from './township-sites.mjs';

export function* townshipRoutes() {
  const root = new URL('../../public/bus/',import.meta.url);
  const read = url=>JSON.parse(readFileSync(url));
  for (const region of readdirSync(root).sort()) {
    if (region==='coach' || region==='seoul') continue;
    const base = new URL(region+'/',root);
    const tiles = read(new URL('index.json',base)).map(id=>read(new URL('t_'+id+'.json',base)));
    for (const route of joinTiles(tiles).values()) {
      if (route.est & EST.stops) continue;
      route.key = region+'/'+route.id;
      yield route;
    }
  }
}

export function townshipLinks(villages = false) {
  const {hubs,sites,locate,geo,occupied} = townshipInputs(villages);
  const limits = {...radii};
  for (const type of villages ? villageTypes : types) limits[type] = 250;
  const nearby = pointLookup([...hubs,...sites],limits);
  const choices = new Map();
  for (const route of townshipRoutes()) for (const link of links(route,nearby)) {
    const {site,start,end,back} = link;
    const stop = (back ? start : end).stop;
    if (locate(stop.x,stop.z)!==site.town || geo.names[geo.at(stop.x,stop.z)]!==site.district ||
        !dry(start.stop) || !dry(end.stop)) continue;
    addChoice(choices,link);
  }
  const visits = [...new Set([...choices.values()].flat())];
  const bySite = Map.groupBy(visits,v=>v.site);
  const labels = Map.groupBy([...bySite.keys()],p=>p.town+'|'+p.name.replace(/\s/g,''));
  const selected = new Set();
  // The renderer can repeat the same township notice at several boards.
  // Retain one actual position and only its legs. Never combine directions
  // observed at different signs to make a round trip.
  for (const group of labels.values()) {
    if (group.length>1 && group[0].type!=='board') continue;
    const best = group.sort((a,b)=>bySite.get(b).length-bySite.get(a).length)
      .find(site=>!occupied.close(site));
    if (!best) continue;
    occupied.add(best);
    selected.add(best);
    const locality = best.town.split('|').at(-1);
    const county = best.district.split(' ').at(-1);
    best.name = county+' '+(best.name.startsWith(locality)?'':locality+' ')+best.name;
  }
  return visits.filter(v=>selected.has(v.site));
}
