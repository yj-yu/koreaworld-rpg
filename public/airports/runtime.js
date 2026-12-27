import {clock,followTimetable} from './service.js';
import { grade, lineup, nearby, pavementLevel } from './layout.js';

export function airfields(THREE,scene,collider) {
  collider.lineup = lineup;
  let current, pending, active, aircraft, retry = 0;
  async function populate(model) {
    const s=await import('./stands.js');
    const pack=await s.loadParkedJets();
    if(active===model) {
      model.fill(THREE,pack,s.parkedJets);
      aircraft=model;
    }
  }
  // Start well outside the approach. Do not build a stale destination
  // if the player has already jumped to a different airfield.
  function update(pos) {
    const field = nearby(pos.x,pos.z,5800);
    if (field!==current) {
      active?.dispose();
      aircraft = active = null;
      current = field;
      retry = 0;
    }
    if(field)clock.sync();
    active?.boarding.update(pos);
    if (!current || aircraft || pending || performance.now()<retry) return;
    // A failed aircraft download keeps the terminal walkable. Retry only
    // the missing model and keep the gate closed until its door exists.
    // The real timetable comes with the first airfield, before its gates
    // exist, so every player at a gate reads the same flight.
    const timetable=import('./timetable.js').then(m=>Promise.all([m.loadTimetable(),['ICN','GMP'].includes(current.code)&&m.loadAbroad()]).then(()=>followTimetable(m.realFlight)))
      .catch(e=>console.warn('Airport timetable',e));
    const load=active?populate(active):Promise.all([import('./render.js'),timetable]).then(([m])=>{
      if(!current)return;
      active=m.buildAirport(THREE,scene,collider,current);
      return populate(active);
    });
    pending=load.catch(e=>{
      retry = performance.now()+5000;
      console.warn('Airport scenery',e);
    }).finally(()=>{pending=null;});
  }
  return {update,grade,pavementLevel};
}
