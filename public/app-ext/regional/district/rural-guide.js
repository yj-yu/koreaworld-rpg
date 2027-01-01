import { checkAbort } from '../abort.js';
import { tableWeekday } from '../../../lib/kr-holidays.js';
import { read } from '../lookup.js';
import { regions,urls } from './rural-index.js';
import { destinations,journeys,localities,returnIndex,validate } from './rural-service.js';
import { provinces,render } from './rural-view.js';

const invalid = ()=>{ throw Error('Invalid rural ride selection'); };

async function select(s,action,signal,load) {
  const id = Number(action.match(/\d+$/)?.[0]);
  if (action==='up') {
    if (s.picking) return {...s,picking:false,at:s.saved};
    if (s.index!==null) return {...s,index:null,at:s.page,target:undefined,opposite:undefined};
    if (s.pack) return {...s,pack:null,town:null,at:0};
    if (s.region) return {...s,region:null};
    return {...s,province:null};
  }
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
    checkAbort(signal);
    return {...s,town,pack:validate(data,area,town)};
  }
  if (action==='next' || action==='prev') {
    const list = s.index===null || s.picking;
    const visible = s.picking ? destinations(s) : list ? localities(s) : journeys(s);
    const at = s.at+(list?6:1)*(action==='next'?1:-1);
    if (at<0 || at>=visible.length) invalid();
    return s.picking ? {...s,at} : {...s,at,opposite:undefined};
  }
  if (s.index!==null) {
    if (s.picking) {
      if (action==='any') return {...s,picking:false,at:0,target:undefined,opposite:undefined};
      if (action!=='target'+id || !destinations(s).slice(s.at,s.at+6).some(v=>v.id===id)) invalid();
      return {...s,picking:false,at:0,target:id,opposite:undefined};
    }
    if (action==='choose') return {...s,picking:true,saved:s.at,at:0};
    if (action!=='reverse') invalid();
    const at = returnIndex(s,journeys(s));
    if (at<0) invalid();
    return {...s,at,opposite:s.at};
  }
  if (action==='name'+id && localities(s).slice(s.at,s.at+6).some(v=>v.id===id))
    return {...s,at:0,page:s.at,index:id};
  if (/^day[124]$/.test(action)) return {...s,at:0,day:id};
  if (action==='pairs' || action==='strict') return {...s,at:0,[action]:!s[action]};
  if (action==='all' || /^kind[012]$/.test(action)) return {...s,at:0,kind:action==='all'?null:id};
  invalid();
}

export async function ruralGuide(action,{previous,signal,enN},load=read) {
  checkAbort(signal);
  if (action.startsWith('ticket')) {
    const { ticketGuide } = await import('./ticket-guide.js');
    checkAbort(signal);
    const day = globalThis.__game?.weekday ?? tableWeekday();
    return ticketGuide(action.slice(6),{previous,signal,enN},load,day===0?4:day===6?2:1);
  }
  let state;
  if (action==='open') {
    const day = globalThis.__game?.weekday ?? tableWeekday();
    state = {index:null,at:0,kind:null,pairs:false,strict:false,day:day===0?4:day===6?2:1};
  } else {
    if (!previous?.rural) invalid();
    state = await select(previous.rural,action,signal,load);
  }
  checkAbort(signal);
  return {rows:[],...render(state,enN),rural:state};
}
