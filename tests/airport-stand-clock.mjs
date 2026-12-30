import assert from 'node:assert/strict';
import {airports} from '../public/airports/layout.js';
import {schedule,standSchedule,timetable,followTimetable,period,opens,closes,departure}
  from '../public/airports/service.js';

// Compare a reused instrument row against a ticket at every boundary,
// including clock corrections while a passenger is in the hall.
const now=1800000000000;
let terminals=0;
for(const field of airports){
  if(['ICN','GMP'].includes(field.code))continue;
  const stand={};
  for(const t of field.terminals){
    stand.t=t;
    terminals++;
    const ticket=schedule(field,t,now);
    for(const ms of [-86400000,-32400000,-1000,0,now]){
      const row=schedule(field,t,ms);
      assert.equal(row.time,new Date((row.at+9*3600)*1000).toISOString().slice(11,19));
    }
    const snapshot={...ticket};
    let previous;
    for(const second of [0,.1,opens-.001,opens,closes-.001,closes,departure-.001,
        departure,period-.001,period,period+.01,-1,period*4,opens]){
      const ms=(ticket.start+second)*1000;
      const run=standSchedule(field,stand,ms);
      const exact=schedule(field,t,ms);
      assert.deepEqual(run,exact,field.code+' at '+second);
      assert.notEqual(run,ticket);
      if(previous && previous.slot===exact.slot)assert.equal(run,previous);
      previous=run;
    }
    assert.deepEqual(ticket,snapshot);
  }
}
assert.equal(terminals,14);

const field=airports.find(a=>a.code==='RSU');
const stand={t:field.terminals[0]};
const old=timetable();
try{
  let calls=0, number='781';
  const pick=()=>{calls++;return {to:'CJU',no:number,time:'13:15',after:[]};};
  const first=standSchedule(field,stand,now);
  followTimetable(pick);
  const live=standSchedule(field,stand,now);
  assert.notEqual(live,first);
  assert.equal(live.number,'KO781');
  for(let frame=0;frame<60;frame++)standSchedule(field,stand,(live.start+1)*1000+frame*16);
  assert.equal(calls,1,'avoid rebuilding the departure each frame');
  number='782';
  followTimetable(pick);
  const corrected=standSchedule(field,stand,now);
  assert.equal(corrected.number,'KO782');
  assert.equal(live.number,'KO781');
  assert.equal(calls,2);
} finally {
  followTimetable(old);
}
assert.deepEqual(standSchedule(field,stand,now),schedule(field,stand.t,now));
console.log('[PASS] Regional stand clock, ticket isolation, rollover and timetable replacement');
