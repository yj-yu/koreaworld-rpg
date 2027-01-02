// KW24 regional railway crew-duty v3: lazy mobile-safe in-game activity.
import {ACTIONS,STATIONS,stationAt,freshState,decode,encode,reduce,canReward,evaluation,shiftFor} from './crew-duty-core-v3.js';
const KEY='koreaworld.railway-crew-duty.v3', G=()=>window.__game, english=()=>document.documentElement.lang==='en';
const text=(ko,en)=>english()?en:ko, read=()=>{try{return decode(localStorage.getItem(KEY));}catch{return null;}};
let state=read()||freshState(), mounted=false;
const esc=v=>String(v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const title=s=>text(s.name,s.en), save=()=>{try{localStorage.setItem(KEY,encode(state));}catch{}};
const shiftLine=s=>{const sh=shiftFor(s,state.shiftId);return sh?`${sh.label} · ${sh.departure} · ${sh.route[state.segmentIndex]||sh.route[2]}`:text('근무표를 선택하세요.','Choose a roster.')};
const card=async(h,b,choices)=>{const visit=await import('../god/visit.js');return new Promise(done=>visit.sideCard(`<div class="k" translate="no">${esc(h)}</div><p class="t" translate="no">${esc(b)}</p>`,choices.map(x=>({t:x.label,aria:x.aria||x.label})),done,text('나가기','Leave')))};
const menu=()=>state.phase==='off-duty'?[{label:text('근무표 선택','Choose roster'),action:'roster'},{label:text('취소','Cancel'),action:'cancel'}]:
state.phase==='signed-on'?[{label:text('열차 인수','Accept train'),action:'accept'},{label:text('취소','Cancel'),action:'cancel'}]:
state.phase==='on-board'?[{label:text('구간 개찰','Check section tickets'),action:'check'},{label:text('오승객 안내','Guide passenger'),action:'guide'},{label:text('근무 취소','Cancel duty'),action:'cancel'}]:
state.phase==='service-check'?[{label:text('오승객 안내','Guide passenger'),action:'guide'},{label:text('지연 보고','Report delay'),action:'delay'},{label:text('근무 취소','Cancel duty'),action:'cancel'}]:
state.phase==='delay-report'?[{label:text('인계 메모','Handover note'),action:'handover'},{label:text('근무 취소','Cancel duty'),action:'cancel'}]:
[{label:text('평가 확인 및 종료','Review and finish'),action:'finish'}];
async function open(station){
  if(state.stationId!==station.id){if(state.phase!=='off-duty'){G()?.toast?.(text('진행 중인 근무지로 돌아가세요.','Return to your active station.'));return;}state={...freshState(station.id),completed:state.completed,rewardedShifts:state.rewardedShifts};}
  let options=menu(), chosen=await card(text(`${title(station)} · 승무 교대`,`${title(station)} · Crew change`),state.lastResult||shiftLine(station),options);
  if(chosen<0||!options[chosen])return;
  const a=options[chosen].action;
  if(a==='cancel')state=reduce(state,ACTIONS.CANCEL);
  if(a==='roster'){const rows=station.shifts.map((x,i)=>({label:text(`${x.label} · ${x.departure}`,`${x.en} · ${x.departure}`),aria:x.id})).concat({label:text('취소','Cancel')});const pick=await card(text('근무표','Roster'),text('오늘 담당 열차와 출발 시각을 선택하세요.','Choose today’s train and departure.'),rows);if(pick>=0&&pick<station.shifts.length)state=reduce(state,ACTIONS.SIGN_ON,{shiftId:station.shifts[pick].id});}
  if(a==='accept')state=reduce(state,ACTIONS.ACCEPT);
  if(a==='check'){const r=await card(text('구간 개찰','Section tickets'),shiftLine(station),[{label:text('일반','General'),aria:'general'},{label:text('환승','Transfer'),aria:'transfer'},{label:text('어린이','Child'),aria:'child'},{label:text('취소','Cancel')}]);if(r>=0&&r<3)state=reduce(state,ACTIONS.CHECK_TICKET,{ticket:['general','transfer','child'][r]});}
  if(a==='guide'){const r=await card(text('오승객 안내','Passenger guidance'),text('승객의 목적지와 표를 대조해 안내하세요.','Match the passenger destination to the ticket.'),[{label:text('환승 승강장','Transfer platform'),aria:'transfer'},{label:text('현재 객차','Stay in this car'),aria:'board'},{label:text('취소','Cancel')}]);if(r>=0&&r<2)state=reduce(state,ACTIONS.GUIDE,{destination:r===0?'transfer':'board'});}
  if(a==='delay'){const r=await card(text('지연 보고','Delay report'),text('지연 원인과 시간을 운행일지에 남기세요.','Record the delay cause and minutes.'),[{label:text('신호 5분','Signal · 5 min'),aria:'signal-5'},{label:text('출입문 20분','Door · 20 min'),aria:'door-20'},{label:text('기상 0분','Weather · 0 min'),aria:'weather-0'},{label:text('취소','Cancel')}]);if(r>=0&&r<3){const x=[['signal',5],['door',20],['weather',0]][r];state=reduce(state,ACTIONS.REPORT_DELAY,{cause:x[0],minutes:x[1]});}}
  if(a==='handover'){const r=await card(text('교대 인계','Shift handover'),text('다음 승무원이 재현할 수 있는 메모를 고르세요.','Leave a reproducible note for the next crew.'),[{label:text('원인·시각·승객 상황 기록','Cause, time and passenger status recorded'),aria:'complete-note'},{label:text('짧은 메모','Short note'),aria:'short-note'},{label:text('취소','Cancel')}]);if(r===0)state=reduce(state,ACTIONS.HANDOVER,{note:'신호 지연 5분, 1구간 환승 승객 안내 완료'});if(r===1)state=reduce(state,ACTIONS.HANDOVER,{note:'짧음'});}
  if(a==='finish'){const reward=canReward(state);const before=state.completed;state=reduce(state,ACTIONS.FINISH);if(reward&&state.completed>before){const q=await G()?.ensureQuests?.().catch(()=>null);q?.addXp?.(evaluation(state).grade==='우수'?30:15);}}
  save();if(state.phase!=='off-duty'||['roster','accept','finish'].includes(a))setTimeout(()=>open(station),0);
}
export function start(){const game=G();if(!game?.interact?.register||mounted)return mounted;const origin=game.manifest?.origin;if(!origin)return false;
  const desks=STATIONS.map(station=>({station,px:(station.lon-origin.lon)*origin.kx,pz:(origin.lat-station.lat)*origin.kz}));
  mounted=true;game.interact.register({near(x,z,out){for(const {station,px,pz} of desks){const d=Math.hypot(x-px,z-pz);if(d<52)out.push({kind:'railway-crew-duty-v3',placeId:`railway-v3-${station.id}`,x:px,z:pz,r:52,d,icon:'🚆',label:text('승무 교대실','Crew change room'),run:()=>open(station)});}}});
  game.railwayCrewDutyV3={get state(){return state;},stationAt,evaluation,reset(){state=freshState();save();}};return true;
}
