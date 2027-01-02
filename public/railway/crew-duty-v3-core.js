// KW24 regional railway crew duty v3. Playable roster -> train takeover -> section ticket checks -> passenger guidance -> delay handover -> evaluation.
export const VERSION=3;
export const ACTIONS=Object.freeze({SIGN_ON:'sign-on',ACCEPT:'accept-train',CHECK_TICKET:'check-ticket',GUIDE:'guide-passenger',REPORT_DELAY:'report-delay',HANDOVER:'handover',FINISH:'finish-duty',CANCEL:'cancel'});
export const STATIONS=Object.freeze([
 {id:'daejeon',name:'대전역',en:'Daejeon',line:'경부·호남선',lat:36.3327,lon:127.4348,shifts:[{id:'daejeon-morning',label:'오전 KTX 201',en:'Morning KTX 201',departure:'07:20',route:['대전→오송','오송→천안아산','천안아산→서울']}]},
 {id:'dongdaegu',name:'동대구역',en:'Dongdaegu',line:'경부선',lat:35.8799,lon:128.6284,shifts:[{id:'dongdaegu-day',label:'낮 KTX 128',en:'Day KTX 128',departure:'12:10',route:['동대구→김천구미','김천구미→대전','대전→서울']}]},
 {id:'gwangjusongjeong',name:'광주송정역',en:'Gwangju-Songjeong',line:'호남선',lat:35.1379,lon:126.7906,shifts:[{id:'gwangju-evening',label:'저녁 SRT 612',en:'Evening SRT 612',departure:'18:05',route:['광주송정→익산','익산→오송','오송→수서']}]},
 {id:'busan',name:'부산역',en:'Busan',line:'경부선',lat:35.1151,lon:129.0414,shifts:[{id:'busan-coast',label:'해안 KTX 84',en:'Coastal KTX 84',departure:'09:40',route:['부산→울산','울산→신경주','신경주→동대구']}]},
 {id:'suncheon',name:'순천역',en:'Suncheon',line:'전라선',lat:34.9506,lon:127.4872,shifts:[{id:'suncheon-rail',label:'전라선 ITX 780',en:'Jeolla ITX 780',departure:'14:30',route:['순천→구례구','구례구→익산','익산→용산']}]}
]);
const TYPES=['general','transfer','child'];
const PATTERNS=[[['general','board'],['transfer','transfer'],['child','board']],[['transfer','transfer'],['general','board'],['child','board']],[['child','board'],['general','board'],['transfer','transfer']]];
const passenger=(segment,index)=>{const row=PATTERNS[segment%3][index%3];return {id:`p-${segment}-${index}`,ticket:row[0],kind:row[1]};};
const freshState=(stationId=STATIONS[0].id)=>({v:VERSION,stationId,shiftId:null,phase:'off-duty',segmentIndex:0,passengerIndex:0,checked:0,correctChecks:0,guided:0,correctGuidance:0,delayMinutes:0,delayReported:false,handedOver:false,score:0,completed:0,rewardedShifts:[],lastResult:null,log:[]});
export {freshState};
export const encode=s=>JSON.stringify({...freshState(s.stationId),...s,v:VERSION});
export const decode=raw=>{try{const v=JSON.parse(raw);if(!v||v.v!==VERSION||typeof v.stationId!=='string')return null;return {...freshState(v.stationId),...v,rewardedShifts:Array.isArray(v.rewardedShifts)?v.rewardedShifts:[]};}catch{return null;}};
const note=(s,message,event={})=>({...s,lastResult:message,log:[...s.log,{at:Date.now(),message,...event}].slice(-16)});
const station=id=>STATIONS.find(x=>x.id===id);
export const stationAt=(lat,lon,r=.3)=>STATIONS.find(s=>Math.hypot((s.lat-lat)*111,(s.lon-lon)*91)<=r)||null;
export const shiftFor=(s,id)=>s?.shifts.find(x=>x.id===id)||s?.shifts[0]||null;
const reset=s=>({...freshState(s.stationId),completed:s.completed,rewardedShifts:[...s.rewardedShifts]});
export function reduce(s0,action,p={}) {
 let s={...s0};
 if(action===ACTIONS.CANCEL)return s.phase==='off-duty'?note(s,'이미 교대실에 있습니다.'):note(reset(s),'근무를 취소하고 교대실로 돌아왔습니다.',{type:'cancel'});
 if(action===ACTIONS.SIGN_ON){if(s.phase!=='off-duty')return note(s,'이미 진행 중인 근무가 있습니다.');const sh=shiftFor(station(s.stationId),p.shiftId);return sh?note({...s,shiftId:sh.id,phase:'signed-on',segmentIndex:0,passengerIndex:0,checked:0,correctChecks:0,guided:0,correctGuidance:0,score:0,delayMinutes:0,delayReported:false,handedOver:false},`근무표 확인: ${sh.label}. 열차를 인수하세요.`,{type:'sign-on'}):note(s,'선택한 근무표를 찾지 못했습니다.');}
 if(action===ACTIONS.ACCEPT)return s.phase==='signed-on'?note({...s,phase:'on-board'},'열차를 인수했습니다. 첫 구간 개찰을 시작합니다.',{type:'accept'}):note(s,'먼저 근무표에 서명하세요.');
 if(action===ACTIONS.CHECK_TICKET){if(s.phase!=='on-board')return note(s,'열차를 인수한 뒤 개찰할 수 있습니다.');if(s.segmentIndex>=3)return note(s,'세 구간 개찰이 끝났습니다.');const q=passenger(s.segmentIndex,s.passengerIndex),answer=TYPES.includes(p.ticket)?p.ticket:'general',ok=q.ticket===answer,pi=s.passengerIndex+1,done=pi>=3,si=done?s.segmentIndex+1:s.segmentIndex,n={...s,passengerIndex:done?0:pi,segmentIndex:si,checked:s.checked+1,correctChecks:s.correctChecks+(ok?1:0),score:s.score+(ok?10:-5)};if(si>=3)n.phase='service-check';return note(n,ok?'승차권과 구간 정보를 정확히 확인했습니다.':'승차권 유형이 맞지 않습니다. 오판이 기록되었습니다.',{type:'check',passenger:q.id,correct:ok,segment:s.segmentIndex});}
 if(action===ACTIONS.GUIDE){if(!['on-board','service-check'].includes(s.phase))return note(s,'승객 안내는 열차 안에서만 할 수 있습니다.');const q=s.segmentIndex>=3?passenger(2,2):passenger(s.segmentIndex,s.passengerIndex),answer=p.destination==='transfer'?'transfer':'board',ok=q.kind===answer;return note({...s,guided:s.guided+1,correctGuidance:s.correctGuidance+(ok?1:0),score:s.score+(ok?8:-6)},ok?'오승객을 맞는 환승 승강장으로 안내했습니다.':'목적지 안내가 어긋나 승객이 다시 물었습니다.',{type:'guide',passenger:q.id,correct:ok});}
 if(action===ACTIONS.REPORT_DELAY){if(s.phase!=='service-check')return note(s,'세 구간 개찰을 마친 뒤 지연을 보고할 수 있습니다.');const m=Math.max(0,Math.min(120,Number(p.minutes)||0));return note({...s,phase:'delay-report',delayMinutes:m,delayReported:true,score:s.score+(m>0?2:-4)},m?`${m}분 지연을 운행일지에 기록했습니다.`:'지연 없음으로 기록했습니다.',{type:'delay-report',minutes:m});}
 if(action===ACTIONS.HANDOVER){if(s.phase!=='delay-report')return note(s,'지연 보고를 먼저 마쳐야 인계할 수 있습니다.');const ok=String(p.note||'').trim().length>=4;return note({...s,phase:'complete',handedOver:ok,score:s.score+(ok?15:-10)},ok?'지연 시각과 승객 상황을 다음 승무원에게 인계했습니다.':'인계 메모가 부족해 재교육 대상이 되었습니다.',{type:'handover',timely:ok});}
 if(action===ACTIONS.FINISH){if(s.phase!=='complete')return note(s,'인계를 완료한 뒤 근무를 종료하세요.');const finalScore=s.score+s.correctChecks*4+s.correctGuidance*3-(s.checked-s.correctChecks)*2,grade=finalScore>=70?'우수':finalScore>=42?'통과':'재교육',rewarded=s.rewardedShifts.includes(s.shiftId)?s.rewardedShifts:[...s.rewardedShifts,s.shiftId];return note({...s,phase:'off-duty',score:finalScore,completed:s.completed+1,rewardedShifts:rewarded},`근무 평가: ${grade} (${finalScore}점)`,{type:'finish',grade,finalScore,reward:newScore(rewarded,s.shiftId)});}
 return note(s,'알 수 없는 근무 동작입니다.');
}
const newScore=(arr,id)=>arr.filter(x=>x===id).length===1;
export const canReward=(s,id=s.shiftId)=>Boolean(id&&!s.rewardedShifts.includes(id));
export const evaluation=s=>({score:Number(s.score)||0,grade:s.score>=70?'우수':s.score>=42?'통과':'재교육',checks:`${s.correctChecks}/${s.checked}`,guidance:`${s.correctGuidance}/${s.guided}`,delay:s.delayReported?`${s.delayMinutes}분`:'미보고',handover:s.handedOver?'완료':'미완료'});

