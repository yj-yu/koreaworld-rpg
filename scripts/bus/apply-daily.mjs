import { verifiedClock, hasWeekend, weekendClock } from './county-clocks.mjs';
import { nationalStops, officialRoutes } from './lib.mjs';
import { serviceDays } from './daily-calendar.mjs';
import { PASS } from '../lib/bus-place.mjs';

const family = no=>no.replace(/\(.*?\)/g,'').replace(/(-\d+)+$/,'');
const key = (city,no,a,b)=>JSON.stringify([city,family(no),a,b]);
const sameStop = ([id,name,lat,lon],p)=>p && p.id===id && p.name===name &&
  Math.abs(p.lat-lat)<0.00001 && Math.abs(p.lon-lon)<0.00001 && !PASS.test(name);

// These importers retain full branch numbers and both national stop IDs.
// Restrict municipal route identifiers to their original namespace.
const branchCities = new Map([
  ['의성군', '362'], ['괴산군', '280'], ['부여군', '294']
]);

function branchSource(line, variants, candidates, city) {
  if (variants.filter(v=>v.no===line.no).length!==1) return;
  const matches = candidates.filter(c=>c.no===line.no);
  if (matches.length!==1) return;
  const [row] = matches;
  if (row.wd || row.sat || row.sun || ![1,2].includes(row.daily?.[2])) return;
  // No platform aliases, including same-name points from other operators.
  const code = branchCities.get(city);
  if (!code || ![row.fromId,row.toId].every(id=>/^TSB[0-9]{9}$/.test(id) && id.slice(3,6)===code)) return;
  if (city!=='의성군' && !verifiedClock(line,row,'daily')) return;
  return row;
}

// Some city compilers pool related line numbers or several trips with
// identical endpoints. Reject the entire family unless the city importer
// preserved a unique full branch number with matching national platforms.
export function dailyLookup(routes=officialRoutes(),stops=nationalStops()) {
  const registered = Map.groupBy(routes,r=>key(r.city,r.no,r.fromId,r.toId));
  const ids = new Map(stops.map(s=>[s.id,s]));
  if (ids.size!==stops.length || new Set(routes.map(r=>r.id)).size!==routes.length)
    throw Error('Duplicate national identifier');
  return (input, weekend)=>{
    const city = input.city.split(' ').at(-1);
    const service = r=>{
      const a = input.stops[r.stops[0]], b = input.stops[r.stops.at(-1)];
      return key(city,r.no,a[0],b[0]);
    };
    if (new Set(input.routes.map(r=>String(r.id))).size!==input.routes.length)
      throw Error('Duplicate local route ID in '+input.city);
    const groups = Map.groupBy(input.routes,service);
    const result = new Map();
    for (const [k,variants] of groups) {
      const candidates = registered.get(k);
      if (!candidates) continue;
      const direct = variants.length===1 && candidates.length===1;
      if (!direct && !branchCities.has(city)) continue;
      for (const line of variants) {
        // Only a unique full number may disambiguate related services.
        // A family match alone cannot identify a departure or direction.
        const source = direct ? candidates[0] : branchSource(line,variants,candidates,city);
        if (!source) continue;
        if (direct && weekend && hasWeekend(line)) {
          const a = input.stops[line.stops[0]], b = input.stops[line.stops.at(-1)];
          if (line.from===source.from && line.to===source.to && a[1]===line.from && b[1]===line.to &&
              sameStop(a,ids.get(source.fromId)) && sameStop(b,ids.get(source.toId))) {
            const fresh = weekendClock(line,source);
            if (fresh) weekend.set(line.id,fresh);
          }
        }
        if (!source.daily || source.no!==line.no || line.turn || source.fromId===source.toId) continue;
        if (line.dailyId) {
          if (line.dailyId!==source.id) continue;
        } else if (line.sat || line.sun || !line.est?.includes('hours') || !line.est.includes('runs')) continue;
        // A municipal ID may have its own namespace. If it embeds a
        // national ID, the ID must agree as well as all the stop fields.
        const suffix = /(?:^|\D)(\d{9})$/.exec(line.id);
        if (suffix && suffix[1]!==source.id) continue;
        const a = input.stops[line.stops[0]], b = input.stops[line.stops.at(-1)];
        if (a[1]!==line.from || b[1]!==line.to || a[1]!==source.from || b[1]!==source.to ||
            !sameStop(a,ids.get(source.fromId)) || !sameStop(b,ids.get(source.toId))) continue;
        if (!line.est?.includes('stops')) continue;
        result.set(line.id,source);
      }
    }
    for (const line of input.routes) {
      if (line.dailyId && !result.has(line.id)) throw Error('Review unmatched timetable '+city+' '+line.id);
    }
    return result;
  };
}

// A single trip and two boundary trips already give a complete timetable.
// Use the shorter existing list encoding and avoid expanding it on phones.
function compact(day) {
  if (!day || day[2]>2) return day;
  return day.slice(0,day[2]);
}

// Only the origin window and count are published. Do not manufacture
// intermediate departure times, a return run or a stop sequence.
export function useDaily(line,source) {
  const { wd,sat,sun } = serviceDays(source);
  const est = line.est.filter(k=>k!=='hours' && k!=='runs');
  return {...line,wd:compact(wd),sat:compact(sat),sun:compact(sun),est,dailyId:source.id};
}
