import {decode,decodeAbroad,gateFlight,hourAbroad,hourBlock,clockText} from './timetable-core.js';
import {airports} from './layout.js';

// Fetched the first time the player comes near an airfield (runtime.js),
// about 3 KB compressed. Until it arrives, and at fields without a real
// departure in the table, service.js keeps its game timetable.
let table, asked;
const picks=new Map();
const row=f=>({to:f.to,no:f.no,time:clockText(f.min)});

// Never rejects and never hangs: a field without the table still opens.
async function get(url) {
  const controller=globalThis.AbortSignal?.timeout?null:new AbortController();
  const timer=controller?setTimeout(()=>controller.abort(),4000):null;
  try {
    const signal=controller?controller.signal:AbortSignal.timeout(4000);
    // A network handoff can interrupt the body after the headers arrived.
    // Share the original deadline and finish before issuing any fallback pass.
    try {
      const r=await fetch(url,{signal});
      if(r.ok)return await r.json();
      // Clearing the WebView deadline also drops the last pending abort.
      // Release every unread error body, including non-retryable responses.
      r.body?.cancel().catch(()=>{});
      if(r.status!==502 && r.status!==504)throw Error('timetable '+r.status);
    } catch(e) {
      if(!(e instanceof TypeError))throw e;
    }
    if(signal.aborted || globalThis.navigator?.onLine===false)throw Error('timetable unavailable');
    const retry=await fetch(url,{signal});
    if(!retry.ok){
      retry.body?.cancel().catch(()=>{});
      throw Error('timetable '+retry.status);
    }
    return await retry.json();
  } finally {
    if(controller)clearTimeout(timer);
  }
}
// A stale deployment can answer 200 with a different row format. Validate
// indices before publishing any gate or caching a successful download.
function invalid() {
  globalThis.dispatchEvent?.(new Event('koop:skew'));
  throw Error('Unknown airport timetable format');
}
function departures(json,international) {
  const dep=json?.dep;
  if(!dep || typeof dep!=='object' || Array.isArray(dep))invalid();
  const origins=Object.keys(dep);
  if(!origins.length)invalid();
  const codes=json.airports, known=international?Object.values(tables):codes;
  if(international) {
    if(!json.cities || typeof json.cities!=='object' || Array.isArray(json.cities))invalid();
  } else {
    // Destination indices are shared by every origin, including routes
    // to airports with no departures of their own.
    if(!Array.isArray(codes) || !codes.length || codes.length>airports.length)invalid();
    // Count each known airport once. A duplicate or unknown code leaves
    // fewer matches than indices without building a second lookup table.
    let matches=0;
    for(const airport of airports)if(codes.includes(airport.code))matches++;
    if(matches!==codes.length)invalid();
  }
  for(const from of origins) {
    if(!known.includes(from) || !Array.isArray(dep[from]) || !dep[from].length || dep[from].length%4)invalid();
  }
  // Expand only the field in view. A bad row at a different airport
  // must not cancel a good departure here. Remember broken origins until
  // the next visit retries the file, even if both terminals ask every frame.
  const broken=new Set(), lists=new Map();
  let field;
  return {
    has:code=>Object.hasOwn(dep,code) && !broken.has(code),
    get(code) {
      if(lists.has(code))return lists.get(code);
      if(!Object.hasOwn(dep,code) || broken.has(code))return;
      const rows={[code]:dep[code]};
      const by=international?decodeAbroad({cities:json.cities,dep:rows},true)
        :decode({airports:codes,dep:rows},true).by;
      if(!by.has(code)) {
        broken.add(code);
        if(broken.size===1) {
          if(international)askedAbroad=null;
          else asked=null;
          globalThis.dispatchEvent?.(new Event('koop:skew'));
          console.warn('Airport timetable: invalid departures',code);
        }
        return;
      }
      // Both terminals in Incheon share a field.
      const next=code.slice(0,3);
      if(field!==next)lists.clear();
      field=next;
      lists.set(code,by.get(code));
      return lists.get(code);
    }
  };
}

export function loadTimetable(ask=get) {
  return asked||=ask(new URL('data/airports/domestic-flights.json',document.baseURI))
    .then(json=>setTable({by:departures(json,false)}))
    .catch(e=>{asked=null;console.warn('Airport timetable',e);});
}

export function useTimetable(json) { setTable(json&&decode(json)); }
function setTable(next) {
  table=next;
  picks.clear();
  hours.clear(); // GMP and ICN T2 can cache an hour before the domestic table arrives.
}

// One gate cycle asks many times a second. Keep the answer of each slot.
export function realFlight(code,slot,start,period,terminal,terminals) {
  if(!table)return null;
  const key=code+terminal+'/'+slot;
  let flight=picks.get(key);
  if(flight===undefined) {
    if(!table.by.has(code))return null;
    if(picks.size>48)picks.clear();
    const later=[];
    flight=gateFlight(table,code,start,period,terminal,terminals,later);
    if(flight)flight={...row(flight),after:later.map(row)};
    picks.set(key,flight);
  }
  return flight;
}

// Flights abroad from Incheon and Gimpo, fetched with the first of the two airports (about 7 KB compressed).
let abroad, askedAbroad;
const hours=new Map();
export function useAbroad(json) { setAbroad(json&&decodeAbroad(json)); }
function setAbroad(next) {
  abroad=next;
  hours.clear();
}
export function loadAbroad(ask=get) {
  return askedAbroad||=ask(new URL('data/airports/international-flights.json',document.baseURI))
    .then(json=>setAbroad(departures(json,true)))
    .catch(e=>{askedAbroad=null;console.warn('Airport timetable abroad',e);});
}
const HOUR=3600, tables={ICNT1:'ICN1',ICNT2:'ICN2',GMPINTL:'GMP2'};
const home=f=>({dest:airports.find(a=>a.code===f.to),no:f.no,min:f.min});
function hourOf(key,start) {
  const k=key+start;
  let list=hours.get(k);
  if(!list) {
    if(hours.size>24)hours.clear();
    const inland=()=>table?.by.has(key.slice(0,3))?hourBlock(table,key.slice(0,3),start).map(home):[];
    if(key==='GMPGMP')list=inland();
    else list=abroad?hourAbroad(abroad,tables[key],start):[];
    // Domestic flights from Incheon leave from its second terminal. One in four there, so that it can be chosen at any time.
    if(key==='ICNT2') {
      const near=inland();
      if(!list.length)list=near; // The international file may be unavailable independently.
      // Keep domestic slots even when only the international table loaded.
      // A null row asks hub-flights for a game flight marked real: false.
      else if(!near.length && list.length<3)list.push(null);
      else list=list.flatMap((f,i)=>i%3===2?[f,near.length?near[Math.floor(i/3)%near.length]:null]:[f]);
    }
    hours.set(k,list);
  }
  return list;
}
/** The real flight that departure n of a big terminal (hub-flights.js) carries, leaving at epoch second `at`. */
realFlight.hub=(key,n,at,period)=>{
  const start=Math.floor(at/HOUR)*HOUR, list=hourOf(key,start), f=list[Math.floor((at-start)/period)%list.length];
  return f?.dest?{dest:f.dest,no:f.no,time:clockText(f.min)}:null;
};
