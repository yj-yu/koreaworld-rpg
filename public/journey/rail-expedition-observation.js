// Re-playable field-observation layer for station expeditions.
// It is deliberately storage-only: the 3D scene can call it without owning UI state.
const PREFIX='kw.railExpedition.observe.v1.';
const key=route=>PREFIX+route.id;
const safeRead=(storage,route)=>{try{const raw=storage.getItem(key(route));const value=raw&&JSON.parse(raw);if(value?.version===1&&value.route===route.id&&value.found&&value.choices){value.misses ||= {}; value.visits ||= {}; value.attempts ||= {}; return value;}}catch{}return{version:1,route:route.id,found:{},choices:{},misses:{},visits:{},attempts:{}};};
const save=(storage,route,value)=>storage.setItem(key(route),JSON.stringify(value));
const stationName=s=>s?.name||'';
const badgeCopy={
  inland:{ko:'중부내륙 현장기록자',en:'Inland Field Chronicler'},
  janghang:{ko:'장항선 항구 관찰자',en:'Janghang Harbor Observer'},
  honam:{ko:'호남 평야 기록자',en:'Honam Plains Recorder'},
  jeolla:{ko:'전라선 마을 탐방자',en:'Jeolla Village Walker'},
  southwest:{ko:'서부 경전선 산길 기록자',en:'Western Gyeongjeon Trailkeeper'},
  southeast:{ko:'남강·해안 분기 여행자',en:'Namgang Coast Wayfinder'},
  donghae:{ko:'동해안 지형 관찰자',en:'East Coast Terrain Observer'},
  mountains:{ko:'태백 환승 기록자',en:'Taebaek Transfer Chronicler'},
  gyeongbuk:{ko:'경북선 느린 여행자',en:'Gyeongbuk Slow Traveller'}
};
const templates=[
{ko:'승강장 표지판에서 이 역 이름의 첫 글자와 선로 방향을 함께 확인하세요.',en:'Read the first letter of this station name and the track direction on the platform sign.',answerKo:'역명 표지와 선로 방향',answerEn:'station sign and track direction'},
{ko:'대합실의 오래된 연혁 표지에서 개통 연도와 현재 역명을 대조하세요.',en:'Compare the opening year on the old history panel with the station name used today.',answerKo:'연혁 표지와 현재 역명',answerEn:'history panel and current name'},
{ko:'플랫폼 끝의 안전선, 기둥 번호, 다음 열차 안내 순서를 눈으로 따라가세요.',en:'Follow the safety line, pillar numbers, and next-train information from the end of the platform.',answerKo:'안전선·기둥·안내 순서',answerEn:'safety line, pillars, and signage order'},
{ko:'역 앞 광장에서 역명판과 주변 마을로 이어지는 보행 동선을 찾아보세요.',en:'From the forecourt, find the station sign and the walking path leading toward the village.',answerKo:'역명판과 마을 보행 동선',answerEn:'station sign and village walk'},
{ko:'환승 표지의 화살표가 가리키는 출구와 이 여정의 다음 역 방향을 비교하세요.',en:'Compare the transfer arrow at the exit with the direction of the next stop on this journey.',answerKo:'환승 화살표와 다음 역 방향',answerEn:'transfer arrow and next-stop direction'},
{ko:'역 주변의 낮은 지붕, 산 능선, 강 또는 논 가운데 실제로 보이는 지형을 기록하세요.',en:'Record which of the low roofs, ridgeline, river, or fields is visible around the station.',answerKo:'역 주변의 실제 지형',answerEn:'the visible landscape around the station'}];
const label=(route,index,english)=>{const name=stationName(route.stops[index]);const t=templates[(index+route.id.length)%templates.length];return english?t.en.replace('this station',name):t.ko.replace('이 역',name+'역');};
export function observation(route,index,english=false){if(!route?.stops?.[index])return null;const t=templates[(index+route.id.length)%templates.length];const correct=(index+route.id.length)%3;const choices=english?[t.answerEn,'only the departure time','a random nearby landmark']:[t.answerKo,'출발 시각만','주변의 임의 명소'];if(correct!==0)[choices[0],choices[correct]]=[choices[correct],choices[0]];const answer=0;const destinations=[Math.min(index+1,route.stops.length-1),Math.min(index+2,route.stops.length-1),Math.max(0,index-1)];return{prompt:label(route,index,english),choices,answer,destinations,destinationLabels:destinations.map(i=>stationName(route.stops[i])),clue:english?t.en:t.ko,id:route.id+':'+index};}
export function recordObservationVisit(storage,route,index){const q=observation(route,index,false);if(!q)return{revisit:false,visits:0};const value=safeRead(storage,route);const visits=value.visits[q.id]||0;value.visits[q.id]=visits+1;save(storage,route,value);return{revisit:visits>0,visits:visits+1};}
export function observationState(storage,route){const value=safeRead(storage,route);const visits=Object.values(value.visits).reduce((sum,n)=>sum+Number(n||0),0);const revisits=Object.values(value.visits).reduce((sum,n)=>sum+Math.max(0,Number(n||0)-1),0);return{found:Object.keys(value.found).length,total:route.stops.length,revisits,visits,value};}
export function inspectObservation(storage,route,index,choice){const q=observation(route,index,false);if(!q||!Number.isInteger(choice)||choice<0||choice>=q.choices.length)return{ok:false,reason:'invalid'};const value=safeRead(storage,route);value.attempts[q.id]=(value.attempts[q.id]||0)+1;if(choice!==q.answer){value.misses[q.id]=(value.misses[q.id]||0)+1;save(storage,route,value);return{ok:false,retry:true,misses:value.misses[q.id],clue:q.clue};}value.found[q.id]=Date.now();value.choices[q.id]=q.destinations[choice]??q.destinations[0];save(storage,route,value);return{ok:true,destination:q.destinations[choice]??q.destinations[0],found:Object.keys(value.found).length,total:route.stops.length};}
export function destinationChoice(storage,route,index,destination){const q=observation(route,index,false);if(!q||!q.destinations.includes(destination))return false;const value=safeRead(storage,route);if(!value.found[q.id])return false;value.choices[q.id]=destination;save(storage,route,value);return true;}
export function observationBadge(storage,route){const{found,total,revisits,value}=observationState(storage,route);if(found<total)return null;const base=badgeCopy[route.id]||{ko:route.ko||route.id,en:route.en||route.id};if(revisits>=Math.max(2,Math.ceil(total/3)))return{ko:base.ko+' · 되돌아온 기록가',en:base.en+' · Returning Chronicler',icon:'🔁',route:route.id};const hops=Object.values(value.choices).reduce((sum,n)=>sum+Number(n||0),0);return hops>=total?{ko:base.ko+' · 분기 여행자',en:base.en+' · Branching Traveler',icon:'🧭',route:route.id}:{ko:base.ko+' · 현장 관찰자',en:base.en+' · Field Observer',icon:'🔎',route:route.id};}
export const OBSERVATION_STORAGE_PREFIX=PREFIX;