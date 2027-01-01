// Connection packs were matched against timetable pins, which need not be
// the same side of the railway as the playable exit. Recheck stop coordinates
// in metres and retain each recorded direction independently.
import { connections, version } from './connection-core.js';

// Only loaded on the rail planner's onward action. Literal data URLs get
// build content keys. Stations in the same province share the cached subset.
export const railSources = [
  ['busan',null,new URL('../data/connection-rail/busan.json',import.meta.url)],
  ['chungbuk',null,new URL('../data/connection-rail/chungbuk.json',import.meta.url)],
  ['chungnam',null,new URL('../data/connection-rail/chungnam.json',import.meta.url)],
  ['daegu',null,new URL('../data/connection-rail/daegu.json',import.meta.url)],
  ['daejeon',null,new URL('../data/connection-rail/daejeon.json',import.meta.url)],
  ['gangwon',null,new URL('../data/connection-rail/gangwon.json',import.meta.url)],
  ['gwangju',null,new URL('../data/connection-rail/gwangju.json',import.meta.url)],
  ['gyeongbuk',null,new URL('../data/connection-rail/gyeongbuk.json',import.meta.url)],
  ['gyeonggi',null,new URL('../data/connection-rail/gyeonggi.json',import.meta.url)],
  ['gyeongnam',null,new URL('../data/connection-rail/gyeongnam.json',import.meta.url)],
  ['jeonbuk',null,new URL('../data/connection-rail/jeonbuk.json',import.meta.url)],
  ['jeonnam',null,new URL('../data/connection-rail/jeonnam.json',import.meta.url)],
  ['sejong',null,new URL('../data/connection-rail/sejong.json',import.meta.url)],
  ['ulsan',null,new URL('../data/connection-rail/ulsan.json',import.meta.url)],
];

const stationName = name => name.replace(/역?$/, '역');
const WALK = 500;

export function fromExit(data, area, exit, translate) {
  if (!exit?.name || !Number.isFinite(exit.x) || !Number.isFinite(exit.z)) {
    throw Error('Missing rail exit');
  }
  if (data?.v!==version || data.area!==area || !Array.isArray(data?.terms) || !Array.isArray(data.rows)) {
    throw Error('Wrong connection area');
  }
  const name = stationName(exit.name);
  let id = -1;
  for (let i=0;i<data.terms.length;i++) {
    const row = data.terms[i];
    if (row[4]!==1 || row[0]!==name) continue;
    if (id!==-1) throw Error('Ambiguous station');
    id = i;
  }
  if (id===-1) return null;

  // Resolve only this hub. Avoid constructing all the province's names and
  // retaining unrelated groups while the planner is open behind the guide.
  const rows = [], sites = [], lines = [], stops = [];
  const siteIds = new Map(), lineIds = new Map(), stopIds = new Map();
  function compact(source, sourceId, ids, target) {
    if (!Number.isInteger(sourceId) || !source[sourceId]) throw Error('Missing connection');
    if (!ids.has(sourceId)) {
      ids.set(sourceId,target.length);
      target.push(source[sourceId]);
    }
    return ids.get(sourceId);
  }
  for (const r of data.rows) {
    if (r[0]!==id) continue;
    const [,site,back,line,a,b,first,last,start,count,next] = r;
    const stop = data.stops[back?b:a];
    if (!stop || !Number.isInteger(stop[1]) || !Number.isInteger(stop[2])) throw Error('Missing exit stop');
    const gap = Math.hypot(stop[1]-exit.x,stop[2]-exit.z);
    if (gap>WALK) continue;
    const walk = Math.round(gap);
    rows.push([0,compact(data.sites,site,siteIds,sites),back,compact(data.lines,line,lineIds,lines),
      compact(data.stops,a,stopIds,stops),compact(data.stops,b,stopIds,stops),
      back?first:walk,back?walk:last,start,count,compact(data.stops,next,stopIds,stops)]);
  }
  if (!rows.some(r=>r[2]===0)) return null;
  const terms = [[name,Math.round(exit.x),Math.round(exit.z),data.terms[id][3],1]];
  const result = connections({v:data.v,area,terms,sites,lines,stops,rows},area,exit,translate);
  // Only map and instant travel use exact metres. Distances are displayed rounded.
  Object.assign(result.terms[0],{x:exit.x,z:exit.z,exit:true});
  for (const pair of result.pairs) for (const legs of pair.legs) {
    legs.sort((a,b)=>a.first+a.last-b.first-b.last || a.count-b.count);
  }
  return result;
}
