import { nationalStops, officialRoutes } from './lib.mjs';
import { PASS } from '../lib/bus-place.mjs';

// Only jeolla-rural pools identical paths here. Other county compilers
// can instead skip repeated numbers, retain separate variants or add loops.
export const counties = ['buan','goheung','gurye','haenam','imsil','jangseong','jindo','sinan','sunchang','wando','yeongam'];
const family = no => no.replace(/\(.*?\)/g,'').replace(/(-\d+)+$/,'');
const key = (city,no,a,b) => JSON.stringify([city,family(no),a,b]);
const clock = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
const same = ([id,label,lat,lon],stop) => stop?.id===id && label===stop.name &&
  !PASS.test(label) && Math.abs(lat-stop.lat)<1e-5 && Math.abs(lon-stop.lon)<1e-5;

// No interpolation: a third run would leave at least one unknown time.
export function completeRuns(rows) {
  const times = [];
  for (const row of rows) {
    if (row.wd || row.sat || row.sun || !row.daily) return;
    const [first,last,n] = row.daily;
    if (!clock.test(first) || !clock.test(last) || first>last ||
        (n!==1 && n!==2) || (n===1)!==(first===last)) return;
    times.push(first);
    if (n===2) times.push(last);
  }
  if (new Set(times).size===times.length) return times.sort();
}

export function pooledLookup(rows=officialRoutes(), stops=nationalStops()) {
  const points = new Map(stops.map(s=>[s.id,s]));
  if (points.size!==stops.length || new Set(rows.map(r=>r.id)).size!==rows.length)
    throw Error('Duplicate national ID');
  const official = Map.groupBy(rows,r=>key(r.city,r.no,r.fromId,r.toId));
  return (slug,input)=>{
    const city = input.city.split(' ').at(-1);
    if (!counties.includes(slug) || !city.endsWith('군')) throw Error('Unexpected coverage '+slug);
    const groups = Map.groupBy(input.routes,r=>key(city,r.no,input.stops[r.stops[0]][0],input.stops[r.stops.at(-1)][0]));
    const result = new Map();
    for (const [k,lines] of groups) {
      const raw = official.get(k);
      if (lines.length!==1 || !raw || raw.length<2) continue;
      const [line] = lines;
      if (['turn','dailyId','sat','sun'].some(field=>field in line) ||
          line.id!==slug.slice(0,2)+raw[0].id) continue;
      const a = input.stops[line.stops[0]], b = input.stops[line.stops.at(-1)];
      if (a[0]===b[0] || !same(a,points.get(a[0])) || !same(b,points.get(b[0])) ||
          a[1]!==line.from || b[1]!==line.to ||
          raw.some(r=>r.no!==line.no || r.from!==line.from || r.to!==line.to)) continue;
      const pooledIds = raw.map(r=>r.id);
      if (line.pooledIds) {
        if (String(line.pooledIds)!==String(pooledIds) || String(line.est)!=='stops') continue;
      } else {
        const count = typeof line.wd?.[2]==='number' ? line.wd[2] : line.wd?.length;
        if (count!==raw.length || line.est?.slice().sort().join()!=='hours,runs,stops') continue;
      }
      const wd = completeRuns(raw);
      if (wd) result.set(line.id,{...line,wd,est:['stops'],pooledIds});
    }
    for (const r of input.routes) if (r.pooledIds && !result.has(r.id))
      throw Error('Recheck pooled service '+slug+' '+r.id);
    return result;
  };
}
