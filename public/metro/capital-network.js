import { sites } from './metro-sites.js';
import { extraLines, extra, changes, patterns } from './capital-stops.js';

// Both maps and the timetable use the same station objects and edges.
// Append after Seoul so existing save and multiplayer station IDs survive.
export function capitalNetwork(city) {
  const stations=city.stations.map(s=>{
    const add=changes[s.id];
    return add ? {...s,lines:s.lines.concat(Object.keys(add)),codes:{...s.codes,...add}} : s;
  });
  for(const [title,osm,gu,lat,lon,exits,codes,exitEst=false] of extra) {
    stations.push({name:title.slice(0,-1),id:'osm-'+osm,gu,lat,lon,exits,lines:Object.keys(codes),
      codes,depth:23,depthEst:true,src:'osm',exitEst});
  }
  for(const [i,s] of stations.entries()) if(sites[s.id]) stations[i]={...s,site:sites[s.id]};
  const lines={...city.lines};
  for(const [id,[name,color]] of Object.entries(extraLines)) lines[id]={id,name,color};
  const links={},routes={},seen=new Set();
  const services=patterns.map(([line,indices])=>{
    const stops=indices.map(i=>stations[i].id);
    routes[line] ||= indices.map(i=>stations[i].name);
    for(let i=1;i<stops.length;i++) {
      const edge=[stops[i-1],stops[i]],key=line+'/'+edge.join('/');
      if(!seen.has(key)) (links[line] ||= []).push(edge);
      seen.add(key);
    }
    return {line,stops};
  });
  return {stations,lines,services,links,routes};
}
