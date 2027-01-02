// KW24 railway crew-duty v3: lazy, mobile-safe presentation for the in-game regional work loop.
import { ACTIONS, STATIONS, stationAt, freshState, decode, encode, reduce, canReward, evaluation, shiftFor } from './crew-duty-core-v3.js';
const KEY='koreaworld.railway-crew-duty.v3', G=()=>window.__game, en=()=>document.documentElement.lang==='en';
const tx=(ko,english)=>en()?english:ko;
const read=()=>{try{return decode(localStorage.getItem(KEY));}catch{return null;}};
let state=read()||freshState(), mounted=false;
const save=()=>{try{localStorage.setItem(KEY,encode(state));}catch{}};
const esc=v=>String(v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const activeStation=()=>STATIONS.find(s=>s.id===state.stationId)||STATIONS[0];
const route=()=>shiftFor(activeStation(),state.shiftId)?.route[state.segmentIndex]||'';
const card=async(title,body,choices)=>{const visit=await import('../god/visit.js');return new Promise(done=>visit.sideCard(
  `<div class="k" translate="no">${esc(title)}</div><p class="t" translate="no">${esc(body)}</p>`,
  choices.map(c=>({t:c.label,aria:c.aria||c.label})),done,tx('나가기','Leave')));};
const status=()=>{const e=evaluation(state), section=Math.min(state.segmentIndex+1,4);
  const progress=state.phase==='off-duty'?'':tx(`구간 ${section}/4 · ${state.passengerIndex}/4명 확인`,`Section ${section}/4 · ${state.passengerIndex}/4 checked`);
  return tx(`${progress} · 개찰 ${e.checks} · 안내 ${e.guidance} · 지연 ${e.delay} · 인계 ${e.handover}`,
    `${progress} · Tickets ${e.checks} · Guidance ${e.guidance} · Delay ${e.delay} · Handover ${e.handover}`);};
const menu=()=>({
 'off-duty':[{label:tx('근무표 선택','Choose roster'),action:'sign'},{label:tx('최근 평가 보기','Review history'),action:'history'},{label:tx('취소','Cancel'),action:'cancel'}],
 'signed-on':[{label:tx('열차 인수','Accept train'),action:'accept'},{label:tx('취소','Cancel'),action:'cancel'}],
 'on-board':[{label:tx('구간 개찰','Check section tickets'),action:'check'},{label:tx('오승객 안내','Guide passenger'),action:'guide'},{label:tx('근무 취소','Cancel duty'),action:'cancel'}],
 'segment-review':[{label:tx('구간 마감 및 다음 구간','Close section and continue'),action:'close'},{label:tx('취소','Cancel'),action:'cancel'}],
 'service-check':[{label:tx('오승객 안내','Guide passenger'),action:'guide'},{label:tx('지연 보고','Report delay'),action:'delay'},{label:tx('취소','Cancel'),action:'cancel'}],
 'delay-report':[{label:tx('인계 메모','Write handover'),action:'handover'},{label:tx('취소','Cancel'),action:'cancel'}],
 'complete':[{label:tx('평가 확인 및 종료','Review and finish'),action:'finish'}]
})[state.phase]||[];
async function chooseShift(station){
 const choices=station.shifts.map(s=>({label:tx(`${s.label} · ${s.departure}`,`${s.en} · ${s.departure}`),aria:s.id}));
 choices.push({label:tx('취소','Cancel')});
 const n=await card(tx('근무표 선택','Choose roster'),tx(`${station.name} · ${station.line}`,`${station.en} · ${station.line}`),choices);
 return n>=0&&n<station.shifts.length?station.shifts[n]:null;
}
async function open(station){
 if(state.stationId!==station.id){
   if(state.phase!=='off-duty'){G()?.toast?.(tx('진행 중인 근무지로 돌아가세요. ','Return to your active station. ')+activeStation().name);return;}
   state={...freshState(station.id),completed:state.completed,rewardedShifts:state.rewardedShifts,history:state.history};
 }
 const pick=await card(tx(`${station.name} · 승무 교대`,`${station.en} · Crew duty`),
   state.lastResult||status()||tx('근무표를 선택하세요.','Choose a roster.'),menu());
 if(pick<0)return;
 const action=menu()[pick]?.action;
 if(action==='history'){
   const h=state.history.slice(-5).reverse().map((x,i)=>`${i+1}. ${x.grade} ${x.score}점 · 개찰 ${x.checks} · 안내 ${x.guidance}`).join('\n')||tx('아직 평가가 없습니다.','No evaluations yet.');
   await card(tx('최근 근무 평가','Recent duty evaluations'),h,[{label:tx('닫기','Close')}]);
   return setTimeout(()=>open(station),0);
 }
 if(action==='cancel')state=reduce(state,ACTIONS.CANCEL);
 if(action==='sign'){const shift=await chooseShift(station);if(shift)state=reduce(state,ACTIONS.SIGN_ON,{shiftId:shift.id});}
 if(action==='accept')state=reduce(state,ACTIONS.ACCEPT);
 if(action==='check'){
   const n=await card(tx('구간 개찰','Section ticket check'),tx(`${route()} · 승객의 표 종류를 판정하세요.`,`${route()} · Identify the ticket type.`),
    [{label:tx('일반','General'),aria:'general'},{label:tx('환승','Transfer'),aria:'transfer'},{label:tx('어린이','Child'),aria:'child'},{label:tx('취소','Cancel')}]);
   if(n>=0&&n<3)state=reduce(state,ACTIONS.CHECK_TICKET,{ticket:['general','transfer','child'][n]});
 }
 if(action==='guide'){
   const n=await card(tx('오승객 안내','Passenger guidance'),tx(`${route()} · 목적지를 확인하고 안내하세요.`,`${route()} · Choose the correct destination guidance.`),
    [{label:tx('환승 승강장','Transfer platform'),aria:'transfer'},{label:tx('도착역 안내','Arrival platform'),aria:'board'},{label:tx('취소','Cancel')}]);
   if(n>=0&&n<2)state=reduce(state,ACTIONS.GUIDE,{destination:n===0?'transfer':'board'});
 }
 if(action==='delay'){
   const n=await card(tx('지연 보고','Delay report'),tx('지연 시간과 운행 사유를 기록하세요.','Record delay minutes and the operating reason.'),
    [{label:tx('지연 없음','No delay'),aria:'0|운행 정상'},{label:tx('5분 · 선로 조정','5 min · track adjustment'),aria:'5|선로 조정'},{label:tx('20분 · 승객 승하차','20 min · passenger boarding'),aria:'20|승객 승하차'},{label:tx('취소','Cancel')}]);
   if(n>=0&&n<3){const [minutes,reason]=['0|운행 정상','5|선로 조정','20|승객 승하차'][n].split('|');state=reduce(state,ACTIONS.REPORT_DELAY,{minutes,reason});}
 }
 if(action==='close')state=reduce(state,ACTIONS.CLOSE_SEGMENT);
 if(action==='handover'){
   const n=await card(tx('다음 승무원에게 인계','Handover to next crew'),tx('인계 메모의 완성도를 선택하세요.','Choose the handover note quality.'),[
     {label:tx('지연 사유·승객 상황 모두 기록','Record delay and passenger situation'),aria:'complete'},
     {label:tx('짧은 메모만 기록','Record a short note'),aria:'short'},
     {label:tx('취소','Cancel')}
   ]);
   if(n===0)state=reduce(state,ACTIONS.HANDOVER,{note:tx('다음 승무원에게 지연 사유와 승객 상황을 인계했습니다.','Delay reason and passenger situation handed to the next crew.')});
   if(n===1)state=reduce(state,ACTIONS.HANDOVER,{note:tx('지연 있음','Delay noted')});
 }
 if(action==='finish'){
   const reward=canReward(state), before=state.completed;state=reduce(state,ACTIONS.FINISH);
   if(reward&&state.completed>before){const q=await G()?.ensureQuests?.().catch(()=>null);q?.addXp?.(evaluation(state).grade==='우수'?40:20);}
 }
 save();
 if(state.phase!=='off-duty'||['sign','accept','check','guide','delay','close','handover'].includes(action))setTimeout(()=>open(station),0);
}
export function start(){
 const game=G();if(!game?.interact?.register||mounted)return mounted;
 const origin=game.manifest?.origin;if(!origin)return false;mounted=true;
 const desks=STATIONS.map(station=>({station,px:(station.lon-origin.lon)*origin.kx,pz:(origin.lat-station.lat)*origin.kz}));
 game.interact.register({near(x,z,out){for(const d of desks){const distance=Math.hypot(x-d.px,z-d.pz);if(distance<52)out.push({kind:'railway-crew-duty-v3',placeId:`railway-v3-${d.station.id}`,x:d.px,z:d.pz,r:52,d:distance,icon:'🚆',label:tx('승무 교대실','Crew duty room'),run:()=>open(d.station)});}}});
 game.railwayCrewDutyV3={get state(){return state;},stationAt,evaluation,reset(){state=freshState();save();}};
 return true;
}
