import { tableWeekday } from '../../../lib/kr-holidays.js';
import { read } from '../lookup.js';
import { regions,urls } from './village-index.js';
import { validate } from './village-service.js';
import { destinations,journeys,localities } from './rural-service.js';
import { provinces,render } from './village-view.js';

const invalid = ()=>{ throw Error('Invalid village ride selection'); };

function back(s) {
  if (s.target!==undefined) return {...s,target:undefined,at:s.connections,opposite:undefined};
  if (s.index!==null) return {...s,index:null,at:s.page};
  if (s.pack) return {...s,pack:null,town:null,at:0};
  if (s.region) return {...s,region:null};
  if (s.province) return {...s,province:null};
  invalid();
}

async function select(s,action,signal,load) {
  if (action==='up') return back(s);
  const id = Number(action.match(/\d+$/)?.[0]);
  if (!s.province) {
    if (action!=='province'+id || !provinces[id]) invalid();
    return {...s,province:provinces[id]};
  }
  if (!s.region) {
    if (action!=='area'+id || regions[id]?.[0].split(' ')[0]!==s.province) invalid();
    return {...s,region:regions[id]};
  }
  if (!s.pack) {
    const [area,towns] = s.region;
    if (action!=='town'+id || !towns[id]) invalid();
    const [town,file] = towns[id];
    const data = await load(urls[file],signal,32000);
    signal.throwIfAborted();
    return {...s,town,pack:validate(data,area,town)};
  }
  if (action==='next' || action==='prev') {
    const step = s.target===undefined?6:1;
    const list = s.index===null?localities(s):step===6?destinations(s):journeys(s);
    const at = s.at+(action==='next'?step:-step);
    if (at<0 || at>=list.length) invalid();
    return {...s,at,opposite:undefined};
  }
  if (s.index===null) {
    if (/^day[124]$/.test(action)) return {...s,day:id,at:0};
    if (action==='pairs') return {...s,pairs:!s.pairs,at:0};
    if (action!=='name'+id || !localities(s).slice(s.at,s.at+6).some(r=>r.id===id)) invalid();
    return {...s,index:id,page:s.at,at:0};
  }
  if (s.target===undefined) {
    if (action!=='target'+id || !destinations(s).slice(s.at,s.at+6).some(r=>r.id===id)) invalid();
    return {...s,target:id,connections:s.at,at:0};
  }
  if (action!=='reverse') invalid();
  const trips = journeys(s);
  const at = s.opposite ?? trips.findIndex(t=>t.out!==trips[s.at].out);
  if (at<0) invalid();
  return {...s,at,opposite:s.at};
}

export async function villageGuide(action,{previous,signal,enN},load=read) {
  signal.throwIfAborted();
  let state;
  if (action==='open') {
    const day = globalThis.__game?.weekday ?? tableWeekday();
    state = {index:null,at:0,day:day===0?4:day===6?2:1,pairs:false,kind:null,strict:false};
  } else {
    if (!previous?.village) invalid();
    state = await select(previous.village,action,signal,load);
  }
  signal.throwIfAborted();
  return {rows:[],...render(state,enN),village:state};
}
