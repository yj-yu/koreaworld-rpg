// KW24 regional railway crew-duty v3: roster -> train handover -> section tickets -> guidance -> delay handover.
export const VERSION = 3;
export const ACTIONS = Object.freeze({
  SIGN_ON:'sign-on', ACCEPT:'accept-train', CHECK_TICKET:'check-ticket', GUIDE:'guide-passenger',
  REPORT_DELAY:'report-delay', HANDOVER:'handover', FINISH:'finish-duty', CANCEL:'cancel'
});
export const STATIONS = Object.freeze([
  {id:'daejeon',name:'대전역',en:'Daejeon',line:'경부·호남선',lat:36.3327,lon:127.4348,
    shifts:[
      {id:'daejeon-morning',label:'오전 KTX 201',en:'Morning KTX 201',departure:'07:20',route:['대전→오송','오송→천안아산','천안아산→서울']},
      {id:'daejeon-evening',label:'저녁 ITX 118',en:'Evening ITX 118',departure:'18:40',route:['대전→계룡','계룡→논산','논산→익산']}
    ]},
  {id:'dongdaegu',name:'동대구역',en:'Dongdaegu',line:'경부선',lat:35.8799,lon:128.6284,
    shifts:[{id:'dongdaegu-day',label:'낮 KTX 128',en:'Day KTX 128',departure:'12:10',route:['동대구→김천구미','김천구미→대전','대전→서울']}]},
  {id:'gwangjusongjeong',name:'광주송정역',en:'Gwangju-Songjeong',line:'호남선',lat:35.1379,lon:126.7906,
    shifts:[{id:'gwangju-evening',label:'저녁 SRT 612',en:'Evening SRT 612',departure:'18:05',route:['광주송정→익산','익산→오송','오송→수서']}]},
  {id:'busan',name:'부산역',en:'Busan',line:'경부선',lat:35.1151,lon:129.0414,
    shifts:[{id:'busan-coast',label:'해안 KTX 84',en:'Coastal KTX 84',departure:'09:40',route:['부산→울산','울산→신경주','신경주→동대구']}]},
  {id:'suncheon',name:'순천역',en:'Suncheon',line:'전라선',lat:34.9506,lon:127.4872,
    shifts:[{id:'suncheon-rail',label:'전라선 ITX 780',en:'Jeolla ITX 780',departure:'14:30',route:['순천→구례구','구례구→익산','익산→용산']}]}
]);
const passengerFor=(segment,index)=>{
  const rows=[
    [['general','board'],['transfer','transfer'],['child','board']],
    [['transfer','transfer'],['general','board'],['child','board']],
    [['child','board'],['general','board'],['transfer','transfer']]
  ];
  const row=rows[segment%3][index%3];
  return {id:`p-${segment}-${index}`,ticket:row[0],action:row[1]};
};
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export const stationAt=(lat,lon,radiusKm=.3)=>STATIONS.find(s=>Math.hypot((s.lat-lat)*111,(s.lon-lon)*91)<=radiusKm)||null;
export const shiftFor=(station,shiftId)=>station?.shifts.find(x=>x.id===shiftId)||station?.shifts[0]||null;
export const freshState=(stationId=STATIONS[0].id)=>({
  v:VERSION,stationId,shiftId:null,phase:'off-duty',segmentIndex:0,passengerIndex:0,
  checked:0,correctChecks:0,guided:0,correctGuidance:0,delayMinutes:0,delayCause:null,
  delayReported:false,handedOver:false,pendingAction:null,score:0,completed:0,rewardedShifts:[],lastResult:null,log:[]
});
export const encode=s=>JSON.stringify({...freshState(s.stationId),...s,v:VERSION});
export const decode=raw=>{try{const v=JSON.parse(raw);if(!v||v.v!==VERSION||typeof v.stationId!=='string')return null;return {...freshState(v.stationId),...v,rewardedShifts:Array.isArray(v.rewardedShifts)?v.rewardedShifts:[]};}catch{return null;}};
const note=(s,message,event={})=>({...s,lastResult:message,log:[...s.log,{at:Date.now(),message,...event}].slice(-16)});
const current=s=>passengerFor(Math.min(2,s.segmentIndex),Math.min(2,s.passengerIndex));
const reset=s=>({...freshState(s.stationId),completed:s.completed,rewardedShifts:[...s.rewardedShifts]});
export function reduce(state,action,payload={}){
  const s={...state};
  if(action===ACTIONS.CANCEL)return s.phase==='off-duty'?note(s,'이미 교대실에 있습니다.'):note(reset(s),'근무를 취소하고 교대실로 돌아왔습니다.',{type:'cancel'});
  if(action===ACTIONS.SIGN_ON){
    if(s.phase!=='off-duty')return note(s,'이미 진행 중인 근무가 있습니다.');
    const station=STATIONS.find(x=>x.id===s.stationId),shift=shiftFor(station,payload.shiftId);
    if(!shift)return note(s,'선택한 근무표를 찾지 못했습니다.');
    return note({...s,shiftId:shift.id,phase:'signed-on',segmentIndex:0,passengerIndex:0,checked:0,correctChecks:0,guided:0,correctGuidance:0,delayMinutes:0,delayCause:null,delayReported:false,handedOver:false,score:0},`근무표 확인: ${shift.label}. 열차를 인수하세요.`,{type:'sign-on',shiftId:shift.id});
  }
  if(action===ACTIONS.ACCEPT){
    if(s.phase!=='signed-on')return note(s,'먼저 근무표에 서명하세요.');
    return note({...s,phase:'on-board'},'열차를 인수했습니다. 첫 구간 개찰을 시작합니다.',{type:'accept'});
  }
  if(action===ACTIONS.CHECK_TICKET){
    if(s.phase!=='on-board')return note(s,'열차를 인수한 뒤 개찰할 수 있습니다.');
    if(s.passengerIndex>=3)return note(s,'이 구간 개찰을 마쳤습니다.');
    const p=current(s), answer=['general','transfer','child'].includes(payload.ticket)?payload.ticket:'general';
    const correct=answer===p.ticket,nextPassenger=s.passengerIndex+1,done=nextPassenger>=3;
    const next={...s,passengerIndex:done?0:nextPassenger,segmentIndex:done?s.segmentIndex+1:s.segmentIndex,checked:s.checked+1,correctChecks:s.correctChecks+(correct?1:0),score:s.score+(correct?10:-5),pendingAction:p.action};
    if(next.segmentIndex>=3)next.phase='service-check';
    return note(next,correct?'승차권과 승객 정보를 정확히 확인했습니다.':'승차권 유형이 맞지 않습니다. 오판이 기록되었습니다.',{type:'check',passenger:p.id,correct});
  }
  if(action===ACTIONS.GUIDE){
    if(!['on-board','service-check'].includes(s.phase))return note(s,'승객 안내는 열차 안에서만 할 수 있습니다.');
    const p=current(s),expected=s.pendingAction||p.action,answer=payload.destination==='transfer'?'transfer':'board',correct=answer===expected;
    return note({...s,pendingAction:null,guided:s.guided+1,correctGuidance:s.correctGuidance+(correct?1:0),score:s.score+(correct?8:-6)},correct?'오승객을 맞는 승강장으로 안내했습니다.':'안내가 어긋나 승객이 다시 물었습니다.',{type:'guide',passenger:p.id,correct});
  }
  if(action===ACTIONS.REPORT_DELAY){
    if(s.phase!=='service-check')return note(s,'세 구간 개찰을 마친 뒤 지연을 보고할 수 있습니다.');
    const minutes=clamp(Number(payload.minutes)||0,0,120),cause=['signal','door','weather'].includes(payload.cause)?payload.cause:'signal';
    return note({...s,phase:'delay-report',delayMinutes:minutes,delayCause:cause,delayReported:true,score:s.score+(minutes?2:-2)},minutes?`${minutes}분 지연을 운행일지에 기록했습니다.`:'지연 없음으로 기록했습니다.',{type:'delay-report',minutes,cause});
  }
  if(action===ACTIONS.HANDOVER){
    if(s.phase!=='delay-report')return note(s,'지연 보고를 먼저 마쳐야 인계할 수 있습니다.');
    const hasNote=String(payload.note||'').trim().length>=4, timely=Boolean(s.delayReported&&hasNote);
    return note({...s,phase:'complete',handedOver:timely,score:s.score+(timely?15:-10)},timely?'지연 시각·원인·승객 상황을 다음 승무원에게 인계했습니다.':'인계 메모가 부족해 재교육 대상이 되었습니다.',{type:'handover',timely});
  }
  if(action===ACTIONS.FINISH){
    if(s.phase!=='complete')return note(s,'인계를 완료한 뒤 근무를 종료하세요.');
    const finalScore=s.score+s.correctChecks*4+s.correctGuidance*3-(s.checked-s.correctChecks)*2;
    const grade=finalScore>=78?'우수':finalScore>=45?'통과':'재교육';
    const rewarded=s.rewardedShifts.includes(s.shiftId)?s.rewardedShifts:[...s.rewardedShifts,s.shiftId];
    return note({...s,phase:'off-duty',score:finalScore,completed:s.completed+1,rewardedShifts:rewarded,lastResult:`근무 평가: ${grade} (${finalScore}점)`},{type:'finish',grade,finalScore});
  }
  return note(s,'알 수 없는 근무 동작입니다.');
}
export const canReward=(s,id=s.shiftId)=>Boolean(id&&!s.rewardedShifts.includes(id));
export const evaluation=s=>({score:Number(s.score)||0,grade:s.score>=78?'우수':s.score>=45?'통과':'재교육',checks:`${s.correctChecks}/${s.checked}`,guidance:`${s.correctGuidance}/${s.guided}`,delay:s.delayReported?`${s.delayMinutes}분 · ${s.delayCause}`:'미보고',handover:s.handedOver?'완료':'미완료'});
