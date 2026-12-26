import {decode,gateFlight,nextDepartures,clockText} from './timetable-core.js';

// Fetched the first time the player comes near an airfield (runtime.js),
// about 3 KB compressed. Until it arrives, and at fields without a real
// departure in the table, service.js keeps its game timetable.
let table, asked;
const picks=new Map();
const row=f=>({to:f.to,no:f.no,time:clockText(f.min)});

// Never rejects and never hangs: a field without the table still opens.
const get=url=>fetch(url,{signal:AbortSignal.timeout(4000)})
  .then(r=>r.ok?r.json():Promise.reject(Error('timetable '+r.status)));
export function loadTimetable(ask=get) {
  return asked||=ask(new URL('data/airports/domestic-flights.json',document.baseURI))
    .then(useTimetable)
    .catch(e=>{asked=null;console.warn('Airport timetable',e);});
}

export function useTimetable(json) {
  table=json&&decode(json);
  picks.clear();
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
