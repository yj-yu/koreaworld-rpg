// Provincial rail last-train planner. It is deliberately pure so the same
// midnight/transfer rules can be exercised by the browser and node tests.
// Times are minutes from the service-day midnight; after midnight a train still
// belongs to the previous service day until the next morning.
const SPECIAL = new Map([
  ['봉양', { wd:[340,1368,34], sat:[350,1348,40], hol:[370,1330,45] }],
  ['제천', { wd:[320,1380,28], sat:[330,1360,34], hol:[350,1342,38] }],
  ['충주', { wd:[330,1375,30], sat:[345,1350,36], hol:[365,1335,42] }],
  ['원주', { wd:[300,1390,24], sat:[315,1370,30], hol:[340,1350,36] }],
  ['대전', { wd:[300,1410,12], sat:[315,1400,15], hol:[330,1390,18] }],
  ['청주', { wd:[330,1370,24], sat:[345,1350,30], hol:[360,1335,36] }],
]);
const DEFAULT = { wd:[330,1380,30], sat:[345,1360,36], hol:[360,1340,42] };
const clean = s => String(s ?? '').replace(/역$/,'').replace(/\s+/g,'').replace(/[()]/g,'');
export const dayType = day => day === 'holiday' || day === 'hol' || day === 0 || day === 7 ? 'hol' : day === 6 || day === 'sat' ? 'sat' : 'wd';
export const nextDay = day => typeof day === 'number' ? (day + 1) % 7 : day === 'sat' ? 'holiday' : 'wd';
export function profile(station, day='wd') {
  const p = SPECIAL.get(clean(station)) || DEFAULT;
  const [first,last,headway] = p[dayType(day)] || p.wd;
  return { first, last, headway };
}
export function nextDeparture(station, minute, day='wd') {
  const p = profile(station, day);
  const now = Number.isFinite(minute) ? minute : 0;
  const dayBase = now < 1440 ? 0 : Math.floor(now / 1440);
  const local = ((now % 1440) + 1440) % 1440;
  const first = p.first + Math.max(0, Math.ceil((local - p.first) / p.headway)) * p.headway;
  if (local <= p.last && first <= p.last) return { minute: dayBase * 1440 + first, local:first, nextDay:dayBase>0, missed:false, profile:p };
  const tomorrow = dayType(nextDay(day));
  const q = profile(station, tomorrow);
  return { minute:(dayBase + 1) * 1440 + q.first, local:q.first, nextDay:true, missed:true, profile:q };
}
function evaluate(route, startMinute, day, transferMinutes) {
  const legs=[], waits=[];
  let cursor=startMinute, rollover=false;
  for (const leg of route.legs) {
    const dep=nextDeparture(leg.from.name,cursor,day);
    if (dep.nextDay || dep.minute >= 1440) rollover=true;
    const wait=Math.max(0,dep.minute-cursor);
    const ride=Math.max(1,Number(leg.seconds||0)/60);
    const arrival=dep.minute+ride;
    legs.push({ leg, departure:dep.minute, arrival, wait, missed:dep.missed });
    waits.push(wait);
    cursor=arrival+transferMinutes;
  }
  return { legs, waits, rollover, arrival:legs.at(-1)?.arrival ?? startMinute,
    total:Math.max(0,(legs.at(-1)?.arrival ?? startMinute)-startMinute),
    firstDeparture:legs[0]?.departure ?? startMinute };
}
export function planOvernight(route, { hour=12, minute=null, day='wd', transferMinutes=8 }={}) {
  if (!route?.legs?.length) return null;
  const now=Number.isFinite(minute) ? minute : Math.max(0,Number(hour)||0)*60;
  const primary=evaluate(route,now,day,transferMinutes);
  const tomorrow=evaluate(route,1440+profile(route.legs[0].from.name,nextDay(day)).first,nextDay(day),transferMinutes);
  const missed=primary.firstDeparture-now>2;
  const options=[
    { key:'next', label:missed?'다음 연결편':'막차 연결 일정', kind:primary.rollover?'overnight':'next', ...primary },
    { key:'tomorrow', label:'다음 날 첫차로 복원', kind:'tomorrow', ...tomorrow },
  ];
  if (primary.legs.length>1 && primary.legs.some(x=>x.wait>40)) {
    options.push({ key:'bus', label:'환승역 대체 버스 일정', kind:'bus', legs:[], waits:[], rollover:false,
      arrival:now+Math.max(45,route.seconds/60), total:Math.max(45,route.seconds/60), firstDeparture:now });
  }
  return { now, day, transferMinutes, missed, rollover:primary.rollover, options,
    selected: options[0], route };
}
export const choiceLabel = c => c?.label || c?.key || '';
export const KEY='koop:rail-night-itinerary:1';
export function saveNightChoice(plan, storage) {
  if (!plan?.route || !plan.selected) return false;
  try {
    const store=storage||globalThis.sessionStorage;
    store.setItem(KEY,JSON.stringify({from:plan.route.start.name,to:plan.route.end.name,key:plan.selected.key,day:plan.day}));
    return true;
  } catch { return false; }
}
export function readNightChoice(storage) {
  try {
    const raw=(storage||globalThis.sessionStorage).getItem(KEY);
    if (!raw || raw.length>512) return null;
    const v=JSON.parse(raw);
    return v && typeof v.key==='string' ? v : null;
  } catch { return null; }
}
