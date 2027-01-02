// 봉양역 심야 환승 여정 엔진: 막차 선택, 플랫폼 지연, 자정 경계, 첫차 복구.
export const BONGYANG_LATE_NIGHT_VERSION = 1;
const MAX = 80, DAY = 1440;
const rows = Object.freeze([
  { id:'direct-weekday', days:[1,2,3,4,5], from:'bongyang', to:'cheongnyangni', depart:1422, arrive:1494, platform:1, walk:4, fare:8400, kind:'직통' },
  { id:'relay-weekday', days:[1,2,3,4,5], from:'bongyang', to:'home', depart:1430, arrive:1518, platform:2, walk:7, fare:7700, kind:'경유' },
  { id:'direct-weekend', days:[0,6], from:'bongyang', to:'cheongnyangni', depart:1410, arrive:1482, platform:1, walk:4, fare:8400, kind:'직통' },
  { id:'first-train', days:[0,1,2,3,4,5,6], from:'bongyang', to:'jecheon', depart:318, arrive:343, platform:3, walk:5, fare:2600, kind:'첫차' },
  { id:'jecheon-connection', days:[0,1,2,3,4,5,6], from:'jecheon', to:'home', depart:1808, arrive:1874, platform:4, walk:6, fare:4200, kind:'환승' }
]);
const byId = new Map(rows.map(x => [x.id,x]));
const validDay = d => Number.isInteger(d) && d >= 0 && d < 7;
const validMinute = m => Number.isInteger(m) && m >= 0 && m <= DAY + 480;
const clone = x => structuredClone(x);
const nextDay = (state, service) => {
  if (service.id === 'first-train' && state.minute >= DAY) return 1;
  return 0;
};
const departureAt = (state, service) => service.depart + nextDay(state, service) * DAY;
const arrivalAt = (state, service) => service.arrive + nextDay(state, service) * DAY;
const clock = m => `${String(Math.floor(m / 60) % 24).padStart(2,'0')}:${String(m % 60).padStart(2,'0')}${m >= DAY ? ' (+1일)' : ''}`;
const station = s => s.at === 'platform' ? byId.get(s.selected)?.from : s.at === 'jecheon' ? 'jecheon' : s.at === 'bongyang' ? 'bongyang' : null;
const running = (s,d) => s.days.includes(d);
function check(s) {
  if (!s || s.v !== BONGYANG_LATE_NIGHT_VERSION || !validDay(s.day) || !validMinute(s.minute) ||
      !['bongyang','platform','jecheon','home','cheongnyangni','cancelled'].includes(s.at) ||
      !Number.isInteger(s.energy) || s.energy < 0 || s.energy > 100 ||
      !Number.isInteger(s.cash) || s.cash < 0 || !Array.isArray(s.moves) || s.moves.length > MAX)
    throw new RangeError('잘못된 봉양 심야 여정 상태');
}
function move(s,key,patch={}) {
  const n={...clone(s),...patch,moves:[...s.moves,key]}; check(n); return Object.freeze(n);
}
const opt = (key,label,extra={}) => ({key,label,...extra});
function serviceFor(id,s) {
  const x=byId.get(id);
  if (!x || x.from !== station(s) || !running(x,s.day)) throw new RangeError('현재 역에서 탈 수 없는 열차');
  return x;
}
function departures(s) {
  return rows.filter(x => x.from === station(s) && running(x,s.day) && departureAt(s,x) >= s.minute - 15)
    .sort((a,b)=>departureAt(s,a)-departureAt(s,b));
}
export function formatClock(m) { if (!validMinute(m)) throw new RangeError('시각'); return clock(m); }
export function weekdayName(d) { if (!validDay(d)) throw new RangeError('요일'); return ['일','월','화','수','목','금','토'][d]; }
export function timetable(d, at='bongyang') {
  if (!validDay(d) || !['bongyang','jecheon'].includes(at)) throw new RangeError('시간표 입력');
  return rows.filter(x=>x.from===at && running(x,d)).map(x=>({...x,departureText:clock(x.depart),arrivalText:clock(x.arrive)}));
}
export function start(day=5,minute=1420,destination='home') {
  if (!validDay(day) || !validMinute(minute) || !['home','cheongnyangni'].includes(destination)) throw new RangeError('시작 입력');
  return Object.freeze({v:1,day,minute,at:'bongyang',destination,energy:78,cash:12000,selected:null,boarded:null,fare:0,missed:[],detours:[],status:'planning',moves:[]});
}
export function options(input) {
  check(input); const s=input;
  if (['cancelled','arrived'].includes(s.status)) return [];
  if (s.status==='failed') return [opt('restart','처음부터 다시 계획하기')];
  if (s.at==='bongyang' && !s.selected) {
    const list=departures(s).map(x=>opt('select/'+x.id,`${x.kind} ${x.to==='home'?'귀가':x.to} · ${clock(departureAt(s,x))}`,{service:x,detail:`플랫폼 ${x.platform} · 도보 ${x.walk}분 · ${x.fare.toLocaleString()}원`}));
    if (!list.length) list.push(opt('replan','막차를 놓쳤다 — 자정 이후 대안 보기'));
    return [...list,opt('cancel','취소하고 역에서 나가기')];
  }
  if (s.at==='bongyang' && s.selected) {
    const x=byId.get(s.selected);
    return [opt('walk/'+x.id,`플랫폼 ${x.platform}로 이동하기`,{detail:`${x.walk}분 필요`}),opt('back','열차 선택으로 돌아가기'),opt('cancel','취소하고 역에서 나가기')];
  }
  if (s.at==='jecheon' && s.selected) {
    const x=byId.get(s.selected);
    return [opt('walk/'+x.id,`플랫폼 ${x.platform}로 이동하기`,{detail:`${x.walk}분 필요`}),opt('back','환승 열차 선택으로 돌아가기'),opt('cancel','취소하고 역에서 나가기')];
  }
  if (s.at==='platform' && s.selected) {
    const x=byId.get(s.selected), late=s.minute>departureAt(s,x);
    return late ? [opt('missed',`${x.kind} 열차를 놓쳤다 — 대체 일정 생성`),opt('cancel','역에서 나가기')] :
      [opt('board/'+x.id,`${clock(departureAt(s,x))} 열차 탑승`,{detail:`${x.kind} · ${x.to}`}),opt('cancel','취소하고 역에서 나가기')];
  }
  if (s.at==='jecheon') {
    const list=rows.filter(x=>x.from==='jecheon'&&running(x,s.day)&&departureAt(s,x)>=s.minute)
      .map(x=>opt('select/'+x.id,`환승 ${x.kind} · ${clock(departureAt(s,x))}`,{service:x,detail:`플랫폼 ${x.platform} · 도보 ${x.walk}분`}));
    return list.length ? [...list,opt('cancel','환승을 포기하고 역에서 나가기')] : [opt('replan','환승 열차 없음 — 첫차 대안 생성'),opt('cancel','역에서 나가기')];
  }
  return [];
}
export function step(input,key) {
  check(input); const s=input;
  if (['cancelled','arrived'].includes(s.status)) throw new RangeError('허용되지 않은 여정 입력');
  if (key==='restart') return start(s.day,s.minute,s.destination);
  if (key==='cancel') return move(s,'cancel',{at:'cancelled',status:'cancelled'});
  if (key==='back' && s.at==='bongyang' && s.selected) return move(s,'back',{selected:null,status:'planning'});
  if (key==='replan' && ['bongyang','jecheon'].includes(s.at)) return move(s,'replan',{selected:null,status:'replanning',minute:Math.max(s.minute,DAY+1)});
  if (key==='missed' && s.at==='platform') {
    const x=byId.get(s.selected); return move(s,'missed',{at:'bongyang',selected:null,status:'replanning',minute:Math.max(s.minute,departureAt(s,x)+1),missed:[...s.missed,x.id]});
  }
  if (key.startsWith('select/')) {
    const x=serviceFor(key.slice(7),s);
    if (departureAt(s,x)<s.minute-15) throw new RangeError('이미 떠난 열차');
    return move(s,key,{selected:x.id,status:'selected'});
  }
  if (key.startsWith('walk/')) {
    if (!['bongyang','jecheon'].includes(s.at) || key.slice(5)!==s.selected) throw new RangeError('플랫폼 이동 불가');
    const x=byId.get(s.selected); return move(s,key,{at:'platform',minute:s.minute+x.walk,energy:Math.max(0,s.energy-x.walk),status:'boarding'});
  }
  if (key.startsWith('board/')) {
    if (s.at!=='platform' || key.slice(6)!==s.selected) throw new RangeError('탑승 불가');
    const x=serviceFor(s.selected,s);
    if (s.minute>departureAt(s,x)) return step(s,'missed');
    if (s.cash<x.fare) return move(s,'fare',{status:'failed',reason:'fare'});
    const at=x.to, arrived=at==='home'||at==='cheongnyangni';
    return move(s,key,{at,minute:arrivalAt(s,x),cash:s.cash-x.fare,fare:s.fare+x.fare,boarded:x.id,selected:null,status:arrived?'arrived':'planning'});
  }
  throw new RangeError('허용되지 않은 여정 입력');
}
export function outcome(s) { check(s); return s.status==='cancelled'?'cancelled':s.status==='failed'?'failed':s.status==='arrived'?'arrived':'in-progress'; }
export function alternativesFor(s) {
  check(s);
  const first=byId.get('first-train'), relay=byId.get('relay-weekday');
  const out=[];
  if (running(relay,s.day) && departureAt(s,relay)>=s.minute-15) out.push({...relay,departureText:clock(departureAt(s,relay)),arrivalText:clock(arrivalAt(s,relay)),reason:'플랫폼 환승 여유를 남긴 경유편'});
  out.push({...first,departure:DAY+first.depart,arrive:DAY+first.arrive,departureText:clock(DAY+first.depart),arrivalText:clock(DAY+first.arrive),reason:'자정 이후 다음 운행일 첫차'});
  return out.map(Object.freeze);
}
export function describe(s,english=false) { check(s); const name=s.at==='bongyang'?'봉양역':s.at==='jecheon'?'제천역':s.at==='home'?'집':s.at; return english?{heading:name,time:clock(s.minute),status:s.status}:{heading:name,time:clock(s.minute),status:s.status}; }
