// KW24 regional railway crew-duty v4: roster, handover, ticket checks, coaching and replay journal.
export const VERSION = 5;
export const ACTIONS = Object.freeze({ SIGN_ON:'sign-on', ACCEPT:'accept-train', CHECK_TICKET:'check-ticket', GUIDE:'guide-passenger', REPORT_DELAY:'report-delay', HANDOVER:'handover', FINISH:'finish-duty', CANCEL:'cancel' });
export const STATIONS = Object.freeze([
  {id:'daejeon',name:'대전역',en:'Daejeon',line:'경부·호남선',lat:36.3327,lon:127.4348,shifts:[
    {id:'daejeon-morning',label:'오전 KTX 201',en:'Morning KTX 201',departure:'07:20',route:['대전→오송','오송→천안아산','천안아산→서울']},
    {id:'daejeon-late',label:'저녁 ITX 431',en:'Evening ITX 431',departure:'19:10',route:['대전→논산','논산→익산','익산→전주']}]},
  {id:'dongdaegu',name:'동대구역',en:'Dongdaegu',line:'경부선',lat:35.8799,lon:128.6284,shifts:[
    {id:'dongdaegu-day',label:'낮 KTX 128',en:'Day KTX 128',departure:'12:10',route:['동대구→김천구미','김천구미→대전','대전→서울']},
    {id:'dongdaegu-late',label:'저녁 무궁화 1742',en:'Evening Mugunghwa 1742',departure:'20:40',route:['동대구→경산','경산→영천','영천→포항']}]},
  {id:'gwangjusongjeong',name:'광주송정역',en:'Gwangju-Songjeong',line:'호남선',lat:35.1379,lon:126.7906,shifts:[
    {id:'gwangju-evening',label:'저녁 SRT 612',en:'Evening SRT 612',departure:'18:05',route:['광주송정→익산','익산→오송','오송→수서']},
    {id:'gwangju-local',label:'낮 무궁화 1982',en:'Day Mugunghwa 1982',departure:'13:25',route:['광주송정→장성','장성→정읍','정읍→익산']}]},
  {id:'busan',name:'부산역',en:'Busan',line:'경부선',lat:35.1151,lon:129.0414,shifts:[
    {id:'busan-coast',label:'해안 KTX 84',en:'Coastal KTX 84',departure:'09:40',route:['부산→울산','울산→신경주','신경주→동대구']},
    {id:'busan-local',label:'낮 ITX 202',en:'Day ITX 202',departure:'13:05',route:['부산→구포','구포→밀양','밀양→동대구']}]},
  {id:'suncheon',name:'순천역',en:'Suncheon',line:'전라선',lat:34.9506,lon:127.4872,shifts:[
    {id:'suncheon-rail',label:'전라선 ITX 780',en:'Jeolla ITX 780',departure:'14:30',route:['순천→구례구','구례구→익산','익산→용산']},
    {id:'suncheon-local',label:'낮 남도해양열차 2521',en:'Day South Coast 2521',departure:'10:15',route:['순천→여수엑스포','여수엑스포→벌교','벌교→광주송정']}]},
  {id:'gangneung',name:'강릉역',en:'Gangneung',line:'강릉선',lat:37.7647,lon:128.8994,shifts:[
    {id:'gangneung-east',label:'동해 KTX 807',en:'East Coast KTX 807',departure:'10:05',route:['강릉→진부','진부→평창','평창→청량리']}]}
]);
const tickets=['general','transfer','child'];
const passengers=(section,index)=>{
  const rows=[[['general','board'],['transfer','transfer'],['child','board']],[['transfer','transfer'],['general','board'],['child','board']],[['child','board'],['general','board'],['transfer','transfer']]];
  const row=rows[section%3][index%3];
  return {id:'p-'+section+'-'+index,ticket:row[0],destination:row[1]};
};
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export const stationAt=(lat,lon,r=.35)=>STATIONS.find(s=>Math.hypot((s.lat-lat)*111,(s.lon-lon)*91)<=r)||null;
export const shiftFor=(station,id)=>station?.shifts.find(s=>s.id===id)||station?.shifts[0]||null;
export const freshState=(stationId=STATIONS[0].id, journal=[])=>({v:VERSION,stationId,shiftId:null,phase:'off-duty',section:0,passenger:0,checked:0,correctChecks:0,guided:0,correctGuidance:0,delayMinutes:0,delayReported:false,handedOver:false,handoverQuality:'none',score:0,completed:0,rewardedShifts:[],journal:Array.isArray(journal)?journal:[],sectionLog:[],lastResult:null,log:[]});
export const encode=s=>JSON.stringify({...freshState(s.stationId,s.journal),...s,v:VERSION});
export const decode=raw=>{try{const v=JSON.parse(raw);if(!v||![4,VERSION].includes(v.v)||typeof v.stationId!=='string')return null;return {...freshState(v.stationId,v.journal),...v,v:VERSION,handoverQuality:v.handoverQuality||((v.handedOver)?'brief':'none'),sectionLog:Array.isArray(v.sectionLog)?v.sectionLog:[],rewardedShifts:Array.isArray(v.rewardedShifts)?v.rewardedShifts:[],journal:Array.isArray(v.journal)?v.journal:[]};}catch{return null;}};
const note=(s,message,event={})=>({...s,lastResult:message,log:[...s.log,{at:Date.now(),message,...event}].slice(-16)});
const reset=s=>({...freshState(s.stationId,s.journal),completed:s.completed,rewardedShifts:[...s.rewardedShifts]});
const current=s=>passengers(Math.min(2,s.section),s.section>=3?2:s.passenger);
const finishSection=s=>s.passenger>=3;
export function reduce(state,action,p={}) {
  const s={...state};
  if(action===ACTIONS.CANCEL)return s.phase==='off-duty'?note(s,'이미 교대실에 있습니다.'):note(reset(s),'근무를 취소하고 교대실로 돌아왔습니다.',{type:'cancel'});
  if(action===ACTIONS.SIGN_ON){
    if(s.phase!=='off-duty')return note(s,'이미 진행 중인 근무가 있습니다.');
    const sh=shiftFor(STATIONS.find(x=>x.id===s.stationId),p.shiftId);
    if(!sh)return note(s,'선택한 근무표를 찾지 못했습니다.');
    return note({...s,shiftId:sh.id,phase:'signed-on',section:0,passenger:0,checked:0,correctChecks:0,guided:0,correctGuidance:0,delayMinutes:0,delayReported:false,handedOver:false,handoverQuality:'none',score:0,sectionLog:[]},'근무표 확인: '+sh.label+'. 열차를 인수하세요.',{type:'sign-on',shiftId:sh.id});
  }
  if(action===ACTIONS.ACCEPT){if(s.phase!=='signed-on')return note(s,'먼저 근무표에 서명하세요.');return note({...s,phase:'on-board'},'열차를 인수했습니다. 첫 구간 개찰을 시작합니다.',{type:'accept'});}
  if(action===ACTIONS.CHECK_TICKET){
    if(s.phase!=='on-board')return note(s,'열차를 인수한 뒤 개찰할 수 있습니다.');
    if(finishSection(s))return note(s,'이 구간의 승객을 모두 확인했습니다.');
    const q=current(s), answer=tickets.includes(p.ticket)?p.ticket:'general', ok=answer===q.ticket, next=s.passenger+1, done=next>=3;
    const out={...s,passenger:done?0:next,section:done?s.section+1:s.section,checked:s.checked+1,correctChecks:s.correctChecks+(ok?1:0),score:s.score+(ok?10:-5)};
    if(done)out.sectionLog=[...s.sectionLog,{section:s.section+1,correct:s.correctChecks-(s.sectionLog.reduce((n,x)=>n+x.correct,0))+(ok?1:0),total:3,route:shiftFor(STATIONS.find(x=>x.id===s.stationId),s.shiftId)?.route[s.section]||''}];
    if(out.section>=3)out.phase='service-check';
    return note(out,ok?'승차권과 승객 정보를 정확히 확인했습니다.':'승차권 유형이 맞지 않습니다. 오판이 기록되었습니다.',{type:'check',passenger:q.id,correct:ok});
  }
  if(action===ACTIONS.GUIDE){
    if(!['on-board','service-check'].includes(s.phase))return note(s,'승객 안내는 열차 안에서만 할 수 있습니다.');
    if(s.guided>=3)return note(s,'이번 열차의 오승객 안내를 모두 처리했습니다.');
    const q=passengers(Math.min(2,s.guided),s.guided%3), answer=p.destination==='transfer'?'transfer':'board', ok=answer===q.destination;
    return note({...s,guided:s.guided+1,correctGuidance:s.correctGuidance+(ok?1:0),score:s.score+(ok?8:-6)},ok?'오승객을 맞는 승강장으로 안내했습니다.':'안내가 어긋나 승객이 다시 물었습니다.',{type:'guide',passenger:q.id,correct:ok});
  }
  if(action===ACTIONS.REPORT_DELAY){
    if(!['service-check','delay-report'].includes(s.phase))return note(s,'세 구간 개찰을 마친 뒤 지연을 보고할 수 있습니다.');
    const min=clamp(Number(p.minutes)||0,0,120);
    return note({...s,phase:'delay-report',delayMinutes:min,delayReported:true,score:s.score+(min?2:-4)},min+'분 지연을 운행일지에 기록했습니다.',{type:'delay-report',minutes:min});
  }
  if(action===ACTIONS.HANDOVER){
    if(s.phase!=='delay-report')return note(s,'지연 보고를 먼저 마쳐야 인계할 수 있습니다.');
    const ok=Boolean(s.delayReported&&String(p.note||'').trim().length>=4);
    const quality=ok?(String(p.note).length>=12?'detailed':'brief'):'insufficient';
    return note({...s,phase:'complete',handedOver:ok,handoverQuality:quality,score:s.score+(ok?(quality==='detailed'?18:15):-10)},ok?'지연 시각과 승객 상황을 다음 승무원에게 인계했습니다.':'인계 메모가 부족해 재교육 대상이 되었습니다.',{type:'handover',timely:ok,quality});
  }
  if(action===ACTIONS.FINISH){
    if(s.phase!=='complete')return note(s,'인계를 완료한 뒤 근무를 종료하세요.');
    const score=s.score+s.correctChecks*4+s.correctGuidance*3-(s.checked-s.correctChecks)*2;
    const grade=score>=70?'우수':score>=42?'통과':'재교육';
    const entry={stationId:s.stationId,shiftId:s.shiftId,grade,score,checked:s.checked,correctChecks:s.correctChecks,guided:s.guided,correctGuidance:s.correctGuidance,delayMinutes:s.delayMinutes,handedOver:s.handedOver,handoverQuality:s.handoverQuality,sections:s.sectionLog,at:Date.now()};
    const journal=[...s.journal,entry].slice(-12), rewardedShifts=s.rewardedShifts.includes(s.shiftId)?[...s.rewardedShifts]:[...s.rewardedShifts,s.shiftId];
    return note({...s,phase:'off-duty',score,completed:s.completed+1,journal,rewardedShifts},'근무 평가: '+grade+' ('+score+'점)',{type:'finish',grade,score});
  }
  return note(s,'알 수 없는 근무 동작입니다.');
}
export const canReward=(s,id=s.shiftId)=>Boolean(id&&!s.rewardedShifts.includes(id));
export const evaluation=s=>({score:Number(s.score)||0,grade:s.score>=70?'우수':s.score>=42?'통과':'재교육',checks:s.correctChecks+'/'+s.checked,guidance:s.correctGuidance+'/'+s.guided,sections:Array.isArray(s.sectionLog)?s.sectionLog.length+'/3':'0/3',delay:s.delayReported?s.delayMinutes+'분':'미보고',handover:s.handedOver?(s.handoverQuality==='detailed'?'상세':'완료'):'미완료'});
export const sectionProgress=(s,station=STATIONS.find(x=>x.id===s.stationId),shift=shiftFor(station,s.shiftId))=>(shift?.route||[]).map((route,i)=>{const row=s.sectionLog?.find(x=>x.section===i+1);return {section:i+1,route,checked:row?.total||0,correct:row?.correct||0,complete:Boolean(row)};});
export const dutyBrief=(s)=>{const station=STATIONS.find(x=>x.id===s.stationId),shift=shiftFor(station,s.shiftId);return {station:station?.name||s.stationId,shift:shift?.label||'미선택',departure:shift?.departure||'',route:shift?.route||[],progress:sectionProgress(s,station,shift),evaluation:evaluation(s)};};
export const journalSummary=j=>{const rows=Array.isArray(j)?j:[],points=rows.reduce((n,x)=>n+(Number(x.score)||0),0);return {duties:rows.length,points,averageScore:rows.length?Math.round(points/rows.length):0,checks:rows.reduce((n,x)=>n+(x.checked||0),0),correctChecks:rows.reduce((n,x)=>n+(x.correctChecks||0),0),guidance:rows.reduce((n,x)=>n+(x.guided||0),0),handovers:rows.filter(x=>x.handedOver).length,detailedHandovers:rows.filter(x=>x.handoverQuality==='detailed').length,bestGrade:rows.some(x=>x.grade==='우수')?'우수':rows.some(x=>x.grade==='통과')?'통과':rows.length?'재교육':'미실시'};};
export const coaching=s=>{const e=evaluation(s);if(e.sections!=='3/3')return '각 구간의 세 승객을 끝까지 개찰해 운행일지를 완성하세요.';if(e.checks!=='9/9')return '개찰 오판을 줄이기 위해 승객 표 유형을 먼저 확인하세요.';if(e.guidance!=='3/3')return '환승 승객은 환승 승강장으로 먼저 안내하세요.';if(!s.handedOver)return '지연 시간과 승객 상황을 짧은 메모로 인계하세요.';if(s.handoverQuality!=='detailed')return '다음 승무원이 바로 움직일 수 있도록 정차역까지 상세히 인계하세요.';return '좋습니다. 다음 지역 근무에서는 다른 열차의 출발 시각을 확인하세요.';};

const KEY='koreaworld.railway-crew-duty.v5', G=()=>window.__game, en=()=>document.documentElement.lang==='en', text=(ko,eng)=>en()?eng:ko;
const read=()=>{try{return decode(localStorage.getItem(KEY));}catch{return null;}};
let state=read()||freshState(), mounted=false;
const save=()=>{try{localStorage.setItem(KEY,encode(state));}catch{}};
const esc=v=>String(v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const stationTitle=s=>text(s.name,s.en), shiftTitle=sh=>text(sh.label,sh.en);
async function card(title,body,choices){
  const visit=await import('../god/visit.js');
  return new Promise(done=>visit.sideCard('<div class="k" translate="no">'+esc(title)+'</div><p class="t" translate="no">'+esc(body)+'</p>',choices.map(c=>({t:c.label,aria:c.aria||c.label})),done,text('나가기','Leave')));
}
const rosterChoices=station=>station.shifts.map(sh=>({label:text(sh.label+' · '+sh.departure,shiftTitle(sh)+' · '+sh.departure),action:'pick',shiftId:sh.id}));
const menu=()=>state.phase==='off-duty'?[{label:text('근무표에 서명','Sign roster'),action:'sign'},{label:text('근무 일지·코칭','Journal & coaching'),action:'journal'},{label:text('취소','Cancel'),action:'cancel'}]:state.phase==='signed-on'?[{label:text('열차 인수','Accept train'),action:'accept'},{label:text('근무 취소','Cancel duty'),action:'cancel'}]:state.phase==='on-board'?[{label:text('구간 개찰','Check tickets'),action:'check'},{label:text('오승객 안내','Guide passenger'),action:'guide'},{label:text('근무 취소','Cancel duty'),action:'cancel'}]:state.phase==='service-check'?[{label:text('오승객 안내','Guide passenger'),action:'guide'},{label:text('지연 보고','Report delay'),action:'delay'},{label:text('근무 취소','Cancel duty'),action:'cancel'}]:state.phase==='delay-report'?[{label:text('인계 메모 작성','Write handover note'),action:'handover'},{label:text('근무 취소','Cancel duty'),action:'cancel'}]:[{label:text('평가 확인 및 종료','Review & finish'),action:'finish'}];
async function open(station){
  if(state.stationId!==station.id&&state.phase!=='off-duty'){G()?.toast?.(text('진행 중인 근무지로 돌아가세요. ','Return to your active station. ')+stationTitle(STATIONS.find(x=>x.id===state.stationId)));return;}
  if(state.stationId!==station.id)state={...freshState(station.id,state.journal),completed:state.completed,rewardedShifts:state.rewardedShifts};
  const sh=shiftFor(station,state.shiftId), e=evaluation(state), summary=journalSummary(state.journal);
  const route=sh?.route?.[Math.min(2,state.section)]||'';
  const body=state.phase==='off-duty'?text(stationTitle(station)+' · 누적 '+summary.duties+'회 · '+coaching(state),stationTitle(station)+' · '+summary.duties+' duties · '+coaching(state)):text((sh?.label||'근무')+' · 구간 '+Math.min(3,state.section+1)+'/3 '+route+' · '+e.checks+' 개찰 · '+e.guidance+' 안내 · '+e.delay+' · '+e.handover,(sh?.en||'Duty')+' · section '+Math.min(3,state.section+1)+'/3 '+route+' · '+e.checks+' tickets · '+e.guidance+' guidance · '+e.delay+' · '+e.handover);
  const choices=menu(), pick=await card(text(stationTitle(station)+' · 승무 교대',stationTitle(station)+' · Crew change'),body,choices);
  if(pick<0||!choices[pick])return;
  const a=choices[pick].action;
  if(a==='cancel')state=reduce(state,ACTIONS.CANCEL);
  if(a==='journal'){await card(text('근무 일지·코칭','Duty journal & coaching'),text('누적 '+summary.duties+'회 · 평균 '+summary.averageScore+'점 · 최고 '+summary.bestGrade+' · 상세 인계 '+summary.detailedHandovers+'회',summary.duties+' duties · average '+summary.averageScore+' · best '+summary.bestGrade+' · detailed handovers '+summary.detailedHandovers),[{label:text(coaching(state),'Next coaching')}]);}
  if(a==='sign'){const choices2=rosterChoices(station).concat({label:text('취소','Cancel')});const n=await card(text('근무표 선택','Choose roster'),text('오늘 승무할 열차와 출발 시각을 고르세요.','Choose the train and departure time.'),choices2);if(n>=0&&n<station.shifts.length)state=reduce(state,ACTIONS.SIGN_ON,{shiftId:station.shifts[n].id});}
  if(a==='accept')state=reduce(state,ACTIONS.ACCEPT);
  if(a==='check'){const n=await card(text('구간 개찰','Section ticket check'),text('승객의 표 종류를 고르세요.','Choose the ticket type.'),[{label:text('일반','General'),aria:'general'},{label:text('환승','Transfer'),aria:'transfer'},{label:text('어린이','Child'),aria:'child'},{label:text('취소','Cancel')}]);if(n>=0&&n<3)state=reduce(state,ACTIONS.CHECK_TICKET,{ticket:tickets[n]});}
  if(a==='guide'){const n=await card(text('오승객 안내','Passenger guidance'),text('환승 승객인지 판단하세요.','Decide whether this passenger needs a transfer platform.'),[{label:text('환승 승강장','Transfer platform'),aria:'transfer'},{label:text('현재 객차','Stay in this car'),aria:'board'},{label:text('취소','Cancel')}]);if(n>=0&&n<2)state=reduce(state,ACTIONS.GUIDE,{destination:n===0?'transfer':'board'});}
  if(a==='delay'){const n=await card(text('지연 보고','Delay report'),text('지연 시간을 운행일지에 기록하세요.','Record the delay.'),[{label:text('지연 없음','No delay')},{label:text('5분','5 minutes')},{label:text('20분','20 minutes')},{label:text('취소','Cancel')}]);if(n>=0&&n<3)state=reduce(state,ACTIONS.REPORT_DELAY,{minutes:[0,5,20][n]});}
  if(a==='handover'){const n=await card(text('인계 메모','Handover note'),text('다음 승무원이 바로 운행할 수 있게 지연과 승객 상황을 남기세요.','Leave the delay and passenger situation for the next crew.'),[{label:text('상세 인계','Detailed handover')},{label:text('짧은 인계','Brief handover')},{label:text('메모 누락','Submit incomplete note')},{label:text('취소','Cancel')}]);if(n===0)state=reduce(state,ACTIONS.HANDOVER,{note:'20분 지연, 환승 승객 세 명, 다음 정차역에서 재확인'});if(n===1)state=reduce(state,ACTIONS.HANDOVER,{note:'지연과 승객 상황 인계'});if(n===2)state=reduce(state,ACTIONS.HANDOVER,{note:'지연'});}
  if(a==='finish'){const eligible=canReward(state);state=reduce(state,ACTIONS.FINISH);if(eligible){const q=await G()?.ensureQuests?.().catch(()=>null);q?.addXp?.(evaluation(state).grade==='우수'?30:15);state.rewardedShifts=[...new Set([...state.rewardedShifts,state.shiftId])];}}
  save();if(state.phase!=='off-duty'||a==='sign'||a==='accept')setTimeout(()=>open(station),0);
}
export function start(){
  const game=G();if(!game?.interact?.register||mounted)return mounted;const origin=game.manifest?.origin;if(!origin)return false;
  const desks=STATIONS.map(st=>({st,px:(st.lon-origin.lon)*origin.kx,pz:(origin.lat-st.lat)*origin.kz}));mounted=true;
  game.interact.register({near(x,z,out){for(const d of desks){const distance=Math.hypot(x-d.px,z-d.pz);if(distance<52)out.push({kind:'railway-crew-duty-v4',placeId:'railway-v4-'+d.st.id,x:d.px,z:d.pz,r:52,d:distance,icon:'🚆',label:text('승무 교대실','Crew change room'),run:()=>open(d.st)});}}});
  game.railwayCrewDutyV4={get state(){return state;},stationAt,evaluation,journalSummary,coaching,reset(){state=freshState();save();}};
  return true;
}
