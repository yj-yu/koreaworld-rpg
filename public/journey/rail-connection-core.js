// Regional rail connection planner for rural interchange stations.
// Minutes stay monotonic, so 23:xx -> 24:xx can cross midnight safely.
const DAY = Object.freeze({ WEEKDAY: 'weekday', SATURDAY: 'saturday', SUNDAY: 'sunday', WEEKEND: 'weekend' });
const dayKinds = new Set(Object.values(DAY));
const pad = n => String(n).padStart(2, '0');
export const clock = minute => { const m=((Math.floor(minute)%1440)+1440)%1440; return pad(Math.floor(m/60))+':'+pad(m%60); };
export const dayKind = day => {
  if (typeof day === 'string' && dayKinds.has(day)) return day;
  const d = day instanceof Date ? day.getDay() : Number(day);
  return d===6 ? DAY.SATURDAY : d===0 ? DAY.SUNDAY : DAY.WEEKDAY;
};
export const parseClock = value => {
  if (Number.isFinite(value)) return Math.max(0, Math.floor(value));
  const m = String(value ?? '').match(/^(\d{1,2}):(\d{2})$/);
  return m ? Number(m[1])*60+Number(m[2]) : NaN;
};
const isWeekend = kind => kind===DAY.SATURDAY || kind===DAY.SUNDAY || kind===DAY.WEEKEND;
const row = (station,to,depart,duration,options={}) => ({station,to,depart,duration,days: options.days || ['weekday','weekend'], id:options.id || station+'-'+to});
const LAST = [
  row('봉양','제천','23:18',18,{id:'chungbuk-last-east'}),
  row('봉양','제천','23:46',18,{id:'chungbuk-late-east',days:['weekday']}),
  row('봉양','충주','22:42',44,{id:'chungbuk-last-west'}),
  row('봉양','충주','23:08',44,{id:'chungbuk-late-west',days:['weekday']}),
  row('제천','봉양','23:32',18,{id:'chungbuk-last-bongyang'}),
  row('제천','영월','22:54',38,{id:'taebaek-last'}),
  row('영월','제천','23:21',38,{id:'taebaek-return'}),
  row('충주','봉양','22:51',44,{id:'chungbuk-return'}),
  row('충주','제천','23:06',62,{id:'chungbuk-transfer'}),
  row('원주','제천','22:47',57,{id:'jungang-last'}),
  row('원주','제천','23:22',57,{id:'jungang-late',days:['weekday']}),
  row('제천','원주','22:38',57,{id:'jungang-return'}),
  row('오송','청주','23:40',22,{id:'local-last'}),
  row('청주','오송','23:55',22,{id:'local-return'}),
  row('대전역','오송','23:35',31,{id:'chungcheong-last'}),
  row('오송','대전역','23:48',31,{id:'chungcheong-return'}),
  row('강릉','정동진','23:28',24,{id:'east-coast-last'}),
  row('정동진','강릉','23:52',24,{id:'east-coast-return'}),
  row('안동','영주','23:12',35,{id:'jungang-east-last'}),
  row('영주','안동','23:44',35,{id:'jungang-east-return'})
].map(x => ({...x, depart:parseClock(x.depart)}));

function generated(station,line,to,weekend) {
  const base=line?.id||line?.name||'regional';
  const seed=[...String(base)+String(station)+String(to)].reduce((n,c)=>n+c.charCodeAt(0),0);
  const first=5*60+20+(seed%12), last=23*60+10-(seed%9), headway=weekend?78:62, out=[];
  for (let t=first;t<=last;t+=headway) out.push({station,to,depart:t,duration:Math.max(4,Math.round(Math.abs(line?.seconds?.[line.st.indexOf(station)]-line?.seconds?.[line.st.indexOf(to)]||900)/60)),days:['weekday','weekend'],id:base+'-'+t});
  out.push({station,to,depart:24*60+8,duration:out[0]?.duration||30,days:['weekday'],id:base+'-after-midnight'});
  return out;
}
const nameOf = value => typeof value === 'string' ? value : value?.name || '';

// Stable identity for persistence: station, line, and duration only.
// It deliberately excludes mutable UI state and the player's position.
export const routeFingerprint = route => route?.legs?.length
  ? route.legs.map(leg => [nameOf(leg.from), nameOf(leg.to), leg.line?.id || leg.line?.name || '', Math.round(leg.seconds || 0)].join('>')).join('|')
  : '';
function services(station,leg,kind) {
  const stationName=nameOf(station), toName=nameOf(leg?.to);
  const explicit=LAST.filter(x=>x.station===stationName&&(!toName||x.to===toName)&&x.days.includes(isWeekend(kind)?'weekend':'weekday'));
  if (explicit.length) {
    const overnight={...explicit[0],depart:24*60+8,id:explicit[0].id+'-after-midnight',days:['weekday','weekend']};
    const weekendLate={...explicit[0],depart:24*60+46,id:explicit[0].id+'-weekend-after-midnight',days:['weekend']};
    return [...explicit,overnight,weekendLate];
  }
  return generated(stationName,leg?.line,toName,isWeekend(kind));
}
function nextOnDay(rows,dayOffset,now,kind) {
  const weekend=isWeekend(kind), out=[];
  for (const r of rows) {
    if (!r.days.includes(weekend?'weekend':'weekday')) continue;
    const at=r.depart+dayOffset*1440;
    if (at>=now) out.push({...r,at});
  }
  return out;
}
export function nextConnections(station,leg,nowMinute=0,kind=DAY.WEEKDAY,limit=3,buffer=0) {
  const rows=services(station,leg,kind), out=[];
  for (let day=0;day<3&&out.length<limit;day++) for (const r of nextOnDay(rows,day,nowMinute-buffer,kind)) out.push({...r,wait:Math.max(0,r.at-nowMinute)});
  return out.sort((a,b)=>a.at-b.at||a.id.localeCompare(b.id)).slice(0,limit);
}
const chosen = (choices, override, minimum) => {
  if (!Number.isFinite(override)) return choices.find(x=>x.at>=minimum);
  return choices.find(x=>(x.at===override||x.id===override)&&x.at>=minimum);
};
export function planTimedConnections(route,options={}) {
  if (!route?.legs?.length) return null;
  const kind=dayKind(options.day), buffer=Math.max(0,Number.isFinite(options.transferMinutes)?options.transferMinutes:8);
  let now=parseClock(options.nowMinute??options.now??0);
  if (!Number.isFinite(now)) return null;
  const overrides=options.departureOverrides||{}, legs=[];
  for (let i=0;i<route.legs.length;i++) {
    const leg=route.legs[i], choices=nextConnections(leg.from,leg,now,kind,8,0);
    const picked=chosen(choices,overrides[i],now+(i?buffer:0));
    if (!picked) return {ok:false,day:kind,transferMinutes:buffer,routeKey:routeFingerprint(route),failedAt:i,at:now,legs,alternatives:missedAlternatives(route,i,now,{day:kind})};
    const arrival=picked.at+Math.max(1,Math.round(leg.seconds/60));
    legs.push({from:leg.from.name,to:leg.to.name,line:leg.line.name,service:picked.id,depart:picked.at,arrive:arrival,wait:picked.at-now,buffer:i?buffer:0});
    now=arrival;
  }
  return {ok:true,day:kind,transferMinutes:buffer,routeKey:routeFingerprint(route),start:legs[0].depart,end:legs.at(-1).arrive,legs};
}
export function missedAlternatives(route,index,minute,options={}) {
  const leg=route?.legs?.[index], at=parseClock(minute);
  if (!leg||!Number.isFinite(at)) return [];
  return nextConnections(leg.from,leg,at+1,dayKind(options.day),4,0).map(x=>({...x,time:clock(x.at)}));
}
// Rebuild from the already planned legs, pinning the selected replacement departure.
// This keeps the first leg and the player's chosen route stable while recalculating
// only the missed connection and everything after it.
export function recoverTimedConnections(route,failedAt,previous,alternative,options={}) {
  const selected=Number.isFinite(alternative?.at)?alternative.at:parseClock(alternative?.time);
  if (!Number.isInteger(failedAt)||!Number.isFinite(selected)) return null;
  const start=previous?.legs?.[0]?.depart ?? parseClock(options.now??0);
  return planTimedConnections(route,{...options,now:start,departureOverrides:{[failedAt]:selected}});
}
export { DAY };
