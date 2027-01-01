import { regions,urls } from './rural-index.js';
import { journeys,validate } from './rural-service.js';

// The guide packs describe directed legs. A village can have different boarding
// and arrival platforms. Do not reverse one leg to construct a return service.
export function pairTrip(pack,{area,town,station,village},day) {
  const range = pack.towns.find(([name])=>name===town);
  if (!range || ![1,2,4].includes(day)) return null;
  const [,first,count] = range;
  let index = -1;
  for (let i=first;i<first+count;i++) {
    if (pack.names[i][0]!==village) continue;
    if (index!==-1) return null;
    index = i;
  }
  if (index===-1) return null;
  const trips = journeys({pack,index,day,kind:1,pairs:true,strict:false});
  const away = trips.find(t=>!t.out && t.both && pack.targets[t.leg[0]][0]===station);
  if (!away) return null;
  const home = trips.find(t=>t.out && t.leg[0]===away.leg[0]);
  if (!home) return null;
  const [hub,,line,a,b,next] = away.leg;
  const [,,returnLine,c,d] = home.leg;
  return {
    area,town,station:pack.targets[hub].slice(0,3),
    board:pack.stops[a].slice(0,3),village:pack.stops[b].slice(0,3),
    returnBoard:pack.stops[c].slice(0,3),back:pack.stops[d].slice(0,3),
    next:pack.stops[next][0],line:pack.lines[line][0],returnLine:pack.lines[returnLine][0]
  };
}

export async function resolveTrip(route,day,load,signal) {
  const region = regions.find(([area])=>area===route.area);
  const town = region?.[1].find(([name])=>name===route.town);
  if (!town) return null;
  const data = await load(urls[town[1]],signal,32000);
  if (signal?.aborted) throw new DOMException('Aborted','AbortError');
  return pairTrip(validate(data,route.area,route.town),route,day);
}