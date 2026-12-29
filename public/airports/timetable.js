import {decode,decodeAbroad,gateFlight,hourAbroad,hourBlock,nextDepartures,clockText} from './timetable-core.js';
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
    const r=await fetch(url,{signal});
    if(!r.ok)throw Error('timetable '+r.status);
    return await r.json(); // Keep the deadline active until the body arrives.
  } finally {
    if(controller)clearTimeout(timer);
  }
}
export function loadTimetable(ask=get) {
  return asked||=ask(new URL('data/airports/domestic-flights.json',document.baseURI))
    .then(useTimetable)
    .catch(e=>{asked=null;console.warn('Airport timetable',e);});
}

export function useTimetable(json) {
  table=json&&decode(json);
  picks.clear();
  hours.clear(); // GMP and ICN T2 can cache an hour before the domestic table arrives.
}

// One gate cycle asks many times a second. Keep the answer of each slot.
export function realFlight(code,slot,start,period,terminal,terminals) {
  if(!table?.by.has(code))return null;
  const key=code+terminal+'/'+slot;
  let flight=picks.get(key);
  if(flight===undefined) {
    if(picks.size>48)picks.clear();
    flight=gateFlight(table,code,start,period,terminal,terminals);
    if(flight) {
      // The board lists the real departures that follow the one at the gate.
      const later=nextDepartures(table,code,flight.at,12);
      const i=later.findIndex(f=>f.at===flight.at&&f.no===flight.no&&f.to===flight.to);
      flight={...row(flight),after:later.slice(i+1,i+3).map(row)};
    }
    picks.set(key,flight);
  }
  return flight;
}

// Flights abroad from Incheon and Gimpo, fetched with the first of the two airports (about 7 KB compressed).
let abroad, askedAbroad;
const hours=new Map();
export function useAbroad(json) {
  abroad=json&&decodeAbroad(json);
  hours.clear();
}
export function loadAbroad(ask=get) {
  return askedAbroad||=ask(new URL('data/airports/international-flights.json',document.baseURI))
    .then(useAbroad)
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
