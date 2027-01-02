// KW24 regional railway crew-duty v3. Four-section regional service with persistent evaluation.
export const VERSION = 3;
export const ACTIONS = Object.freeze({
  SIGN_ON:'sign-on', ACCEPT:'accept-train', CHECK_TICKET:'check-ticket',
  GUIDE:'guide-passenger', REPORT_DELAY:'report-delay', HANDOVER:'handover', RETRAIN:'retrain',
  FINISH:'finish-duty', CANCEL:'cancel'
});
export const STATIONS = Object.freeze([
  {id:'daejeon',name:'대전역',en:'Daejeon',line:'경부·호남선',lat:36.3327,lon:127.4348,
    shifts:[
      {id:'daejeon-morning',label:'오전 KTX 201',en:'Morning KTX 201',departure:'07:20',route:['대전→오송','오송→천안아산','천안아산→서울','서울→용산'],delayDefault:5},
      {id:'daejeon-night',label:'야간 무궁화 121',en:'Night Mugunghwa 121',departure:'22:10',route:['대전→조치원','조치원→천안','천안→수원','수원→용산'],delayDefault:0}
    ]},
  {id:'dongdaegu',name:'동대구역',en:'Dongdaegu',line:'경부선',lat:35.8799,lon:128.6284,
    shifts:[{id:'dongdaegu-day',label:'낮 KTX 128',en:'Day KTX 128',departure:'12:10',route:['동대구→김천구미','김천구미→대전','대전→천안아산','천안아산→서울'],delayDefault:5}]},
  {id:'gwangjusongjeong',name:'광주송정역',en:'Gwangju-Songjeong',line:'호남선',lat:35.1379,lon:126.7906,
    shifts:[{id:'gwangju-evening',label:'저녁 SRT 612',en:'Evening SRT 612',departure:'18:05',route:['광주송정→익산','익산→오송','오송→수서','수서→동탄'],delayDefault:10}]},
  {id:'busan',name:'부산역',en:'Busan',line:'경부선',lat:35.1151,lon:129.0414,
    shifts:[{id:'busan-coast',label:'해안 KTX 84',en:'Coastal KTX 84',departure:'09:40',route:['부산→울산','울산→신경주','신경주→동대구','동대구→대전'],delayDefault:5}]},
  {id:'suncheon',name:'순천역',en:'Suncheon',line:'전라선',lat:34.9506,lon:127.4872,
    shifts:[{id:'suncheon-rail',label:'전라선 ITX 780',en:'Jeolla ITX 780',departure:'14:30',route:['순천→구례구','구례구→익산','익산→오송','오송→용산'],delayDefault:0}]},
  {id:'gangneung',name:'강릉역',en:'Gangneung',line:'강릉선',lat:37.7647,lon:128.8994,
    shifts:[{id:'gangneung-east',label:'동해 KTX 807',en:'East Coast KTX 807',departure:'10:05',route:['강릉→진부','진부→평창','평창→청량리','청량리→서울'],delayDefault:5}]}
]);
const TYPES = ['general','transfer','child'];
const DESTS = ['board','transfer','board','transfer'];
const manifestFor = (segment, index) => {
  const t = TYPES[(segment * 2 + index) % TYPES.length];
  return { id:`p-${segment}-${index}`, ticket:t, action:DESTS[(segment + index) % DESTS.length],
    destination:t === 'transfer' ? '환승역 안내' : '도착역 안내' };
};
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export const stationAt=(lat,lon,radiusKm=.35)=>STATIONS.find(s=>Math.hypot((s.lat-lat)*111,(s.lon-lon)*91)<=radiusKm)||null;
export const shiftFor=(station,id)=>station?.shifts.find(x=>x.id===id)||station?.shifts[0]||null;
export const freshState=(stationId=STATIONS[0].id)=>({
  v:VERSION,stationId,shiftId:null,phase:'off-duty',segmentIndex:0,passengerIndex:0,
  checked:0,correctChecks:0,guided:0,correctGuidance:0,delayMinutes:0,delayReason:'',
  delayReported:false,handedOver:false,trainingRequired:false,trainingPassed:false,reworkCount:0,score:0,completed:0,rewardedShifts:[],history:[],lastResult:null,log:[]
});
export const encode=s=>JSON.stringify({...freshState(s.stationId),...s,v:VERSION});
export const decode=raw=>{try{const v=JSON.parse(raw);if(!v||v.v!==VERSION||typeof v.stationId!=='string')return null;
  return {...freshState(v.stationId),...v,rewardedShifts:Array.isArray(v.rewardedShifts)?v.rewardedShifts:[],history:Array.isArray(v.history)?v.history:[]};
}catch{return null;}};
const note=(s,message,event={})=>({...s,lastResult:message,log:[...s.log,{at:Date.now(),message,...event}].slice(-16)});
const passenger=s=>manifestFor(Math.min(3,s.segmentIndex),s.passengerIndex);
const resetRun=s=>({...freshState(s.stationId),completed:s.completed,rewardedShifts:[...s.rewardedShifts],history:[...s.history]});
export function reduce(state,action,payload={}){
  const s={...state};
  if(action===ACTIONS.CANCEL){if(s.phase==='off-duty')return note(s,'이미 교대실에 있습니다.');return note(resetRun(s),'근무를 취소하고 교대실로 돌아왔습니다.',{type:'cancel'});}
  if(action===ACTIONS.SIGN_ON){
    if(s.phase!=='off-duty')return note(s,'이미 진행 중인 근무가 있습니다.');
    const station=STATIONS.find(x=>x.id===s.stationId), shift=shiftFor(station,payload.shiftId);
    if(!shift)return note(s,'선택한 근무표를 찾지 못했습니다.');
    return note({...s,shiftId:shift.id,phase:'signed-on',segmentIndex:0,passengerIndex:0,checked:0,correctChecks:0,guided:0,correctGuidance:0,delayMinutes:0,delayReason:'',delayReported:false,handedOver:false,score:0},`근무표 확인: ${shift.label}. 열차를 인수하세요.`,{type:'sign-on',shiftId:shift.id});
  }
  if(action===ACTIONS.ACCEPT){if(s.phase!=='signed-on')return note(s,'먼저 근무표에 서명하세요.');return note({...s,phase:'on-board'},'열차를 인수했습니다. 첫 구간 개찰을 시작합니다.',{type:'accept'});}
  if(action===ACTIONS.CHECK_TICKET){
    if(s.phase!=='on-board')return note(s,'열차를 인수한 뒤 개찰할 수 있습니다.');
    if(s.passengerIndex>=4)return note(s,'이 구간의 승객을 모두 확인했습니다.');
    const p=passenger(s), answer=TYPES.includes(payload.ticket)?payload.ticket:'general', correct=answer===p.ticket;
    const nextP=s.passengerIndex+1, done=nextP>=4, nextSeg=done?s.segmentIndex+1:s.segmentIndex;
    const n={...s,passengerIndex:done?0:nextP,segmentIndex:nextSeg,checked:s.checked+1,correctChecks:s.correctChecks+(correct?1:0),score:s.score+(correct?10:-5)};
    if(nextSeg>=4)n.phase='service-check';
    return note(n,correct?'승차권과 승객 정보를 정확히 확인했습니다.':'승차권 유형이 맞지 않습니다. 오판이 기록되었습니다.',{type:'check',passenger:p.id,correct,segment:s.segmentIndex});
  }
  if(action===ACTIONS.GUIDE){
    if(!['on-board','service-check'].includes(s.phase))return note(s,'승객 안내는 열차 안에서만 할 수 있습니다.');
    const p=passenger({...s,segmentIndex:Math.min(3,s.segmentIndex),passengerIndex:Math.min(3,s.passengerIndex)}), answer=payload.destination==='transfer'?'transfer':'board', correct=answer===p.action;
    return note({...s,guided:s.guided+1,correctGuidance:s.correctGuidance+(correct?1:0),score:s.score+(correct?8:-6)},correct?'오승객을 맞는 승강장으로 안내했습니다.':'안내가 어긋나 승객이 다시 물었습니다.',{type:'guide',passenger:p.id,correct});
  }
  if(action===ACTIONS.REPORT_DELAY){
    if(s.phase!=='service-check')return note(s,'네 구간 개찰을 마친 뒤 지연을 보고할 수 있습니다.');
    const minutes=clamp(Number(payload.minutes)||0,0,120),reason=String(payload.reason||'운행 조정').trim().slice(0,40);
    return note({...s,phase:'delay-report',delayMinutes:minutes,delayReason:reason||'운행 조정',delayReported:true,score:s.score+(minutes>0?2:-4)},minutes>0?`${minutes}분 지연(${reason})을 운행일지에 기록했습니다.`:'지연 없음으로 기록했습니다.',{type:'delay-report',minutes,reason});
  }
  if(action===ACTIONS.HANDOVER){
    if(s.phase!=='delay-report')return note(s,'지연 보고를 먼저 마쳐야 인계할 수 있습니다.');
    const hasNote=String(payload.note||'').trim().length>=8, hasReason=s.delayReason.length>=2, timely=Boolean(s.delayReported&&hasNote&&hasReason);
    if(!timely)return note({...s,phase:'reeducation',trainingRequired:true,trainingPassed:false,reworkCount:s.reworkCount+1,handedOver:false,score:s.score-10},'인계가 불완전합니다. 재교육을 이수한 뒤 다시 인계하세요.',{type:'handover',timely:false,reeducation:true});
    return note({...s,phase:'complete',handedOver:true,trainingRequired:false,trainingPassed:s.trainingPassed,score:s.score+15},'지연 시각·사유·승객 상황을 다음 승무원에게 인계했습니다.',{type:'handover',timely:true,reeducation:s.trainingPassed});
  }
  if(action===ACTIONS.RETRAIN){
    if(s.phase!=='reeducation')return note(s,'재교육은 인계 실패 후에만 시작할 수 있습니다.');
    return note({...s,phase:'delay-report',trainingRequired:true,trainingPassed:true,score:s.score+5},'재교육을 이수했습니다. 인계 메모를 다시 작성하세요.',{type:'retraining',reworkCount:s.reworkCount});
  }
  if(action===ACTIONS.FINISH){
    if(s.phase!=='complete')return note(s,'인계를 완료한 뒤 근무를 종료하세요.');
    const finalScore=s.score+s.correctChecks*4+s.correctGuidance*3-(s.checked-s.correctChecks)*2;
    const grade=finalScore>=120?'우수':finalScore>=78?'통과':'재교육';
    const first=!s.rewardedShifts.includes(s.shiftId), rewarded=first?[...s.rewardedShifts,s.shiftId]:s.rewardedShifts;
    const result={shiftId:s.shiftId,score:finalScore,grade,at:Date.now(),checks:`${s.correctChecks}/${s.checked}`,guidance:`${s.correctGuidance}/${s.guided}`};
    return note({...s,phase:'off-duty',score:finalScore,completed:s.completed+1,rewardedShifts:rewarded,history:[...s.history,result].slice(-10)},`근무 평가: ${grade} (${finalScore}점)`,{type:'finish',grade,finalScore,firstReward:first});
  }
  return note(s,'알 수 없는 근무 동작입니다.');
}
export const canReward=(s,id=s.shiftId)=>Boolean(id&&!s.rewardedShifts.includes(id));
export const evaluation=s=>({score:Number(s.score)||0,grade:s.score>=120?'우수':s.score>=78?'통과':'재교육',checks:`${s.correctChecks}/${s.checked}`,guidance:`${s.correctGuidance}/${s.guided}`,delay:s.delayReported?`${s.delayMinutes}분`:'미보고',reason:s.delayReason||'—',handover:s.handedOver?'완료':'미완료',completed:s.completed});
