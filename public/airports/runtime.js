import {clock,followTimetable} from './service.js';
import { grade, lineup, nearby, pavementLevel } from './layout.js';

export function airfields(THREE,scene,collider) {
  collider.lineup = lineup;
  let current, pending, active, aircraft, retry = 0;
  // Listed bus times and fares of this airport (traffic-ext/airport-bus.js), fetched on arrival and dropped on leaving.
  let buses, busesAsked;
  const followBuses=code=>{
    // Drop the old fares before this update can attach them to a new bus
    // service. Only the first import needs to wait for the current visit.
    if(buses)return buses.follow(code);
    if(!code||busesAsked)return;
    busesAsked=true;
    import('../traffic-ext/airport-bus.js').then(m=>{
      buses=m.createAirportBus(()=>globalThis.__game?.traffic?.busService);
      buses.follow(current?.code);
    },()=>{busesAsked=false;});
  };
  // Keep only the visit token across awaits. The shared jet request may
  // still be pending long after a terminal and its buffers were disposed.
  async function loadJet(visit) {
    const s=await import('./stands.js');
    if(pending!==visit)return;
    return {pack:await s.loadParkedJets(),place:s.parkedJets};
  }
  // Start well outside the approach. Do not build a stale destination
  // if the player has already jumped to a different airfield.
  function update(pos) {
    const field = nearby(pos.x,pos.z,5800);
    if (field!==current) {
      pending=null;
      active?.dispose();
      aircraft = active = null;
      current = field;
      retry = 0;
      followBuses(field?.code);
    }
    if(field){clock.sync();buses?.attach();}
    active?.boarding.update(pos);
    if (!current || aircraft || pending || performance.now()<retry) return;
    // A failed aircraft download keeps the terminal walkable. Retry only
    // the missing model and keep the gate closed until its door exists.
    // The real timetable comes with the first airfield, before its gates
    // exist, so every player at a gate reads the same flight.
    // An approach owns its continuation, not the shared asset requests.
    // Revisiting the same field must also invalidate the preceding visit.
    const visit=pending={};
    const timetable=active?null:import('./timetable.js').then(async m=>{
      if(pending!==visit)return;
      const hub=field.code==='ICN'||field.code==='GMP';
      await Promise.all([m.loadTimetable(),hub&&m.loadAbroad()]);
      if(pending===visit)followTimetable(m.realFlight);
    }).catch(e=>console.warn('Airport timetable',e));
    const hall=active?null:Promise.all([import('./render.js'),timetable]).then(([m])=>{
      if(pending!==visit)return;
      active=m.buildAirport(THREE,scene,collider,field);
    });
    // Overlap the shared aircraft request with the timetable. Even if the
    // jet fails first, finish opening the hall before scheduling its retry.
    const jet=loadJet(visit).catch(error=>({error}));
    const load=Promise.all([hall,jet]).then(([,model])=>{
      if(pending!==visit)return;
      if('error' in model)throw model.error;
      active.fill(THREE,model.pack,model.place);
      aircraft=active;
    });
    load.catch(e=>{
      if(pending!==visit)return;
      retry = performance.now()+5000;
      console.warn('Airport scenery',e);
    }).finally(()=>{if(pending===visit)pending=null;});
  }
  return {update,grade,pavementLevel};
}
