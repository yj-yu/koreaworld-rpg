import assert from 'node:assert/strict';
import {airports,local,point} from '../public/airports/layout.js';
import {boarding,jetX,sill,elbow} from '../public/airports/boarding.js';
import {followTimetable,timetable,schedule,opens,closes} from '../public/airports/service.js';

// Wait at a closed regional gate, then use the same scanner at opening.
// Its live countdown must not modify the ticket after boarding.
const field=airports.find(a=>a.code==='RSU'),t=field.terminals[0];
const {start}=schedule(field,t,1800000000000);
const [x,z]=point(t,t.door,24);
const p={x,z,y:field.y},st={pos:p,mode:'walk',onGround:true};
const noop=()=>{};
const stand={
  t,d:t.door+jetX,extend:noop,
  status(row,flags){this.row=row;this.flags=flags;}
};
let now=start*1000,calls=0;
const gate=boarding(field,[stand],()=>true,noop,{now:()=>now});
function step(dz) {
  const {x,z}=p;
  p.x-=dz*t.v;
  p.z+=dz*t.u;
  p.y=gate.walk(p,x,z,st,noop,1/30);
  gate.update(p);
}
const previous=timetable();
try{
  followTimetable(()=>{calls++;return {no:'280',to:'CJU',time:'07:00'};});
  step(-10.82);
  for(let i=0;i<45;i++)step(0);
  assert.ok(gate.screened);
  step(-29.25);
  const panel=stand.flags;
  assert.equal(panel.open,false);
  for(let i=1;i<=120;i++){
    now=(start+i/30)*1000;
    step(-.1);
    assert.equal(stand.flags,panel);
    assert.equal(gate.booking,undefined);
  }
  assert.equal(calls,1,'waiting at the barrier rebuilt the timetable');
  now=(start+opens)*1000;
  step(-.6);
  assert.ok(panel.open&&panel.boarded);
  const ticket=gate.booking;
  assert.notEqual(ticket,stand.row);
  assert.equal(ticket.number,'KO280');
  assert.equal(ticket.elapsed,opens);
  // A late timetable refresh can change even the current slot. The aircraft
  // is already booked, so the boarding pass and the cabin must still agree.
  followTimetable(()=>({no:'347',to:'GMP',time:'08:20'}));
  now=(start+opens+1)*1000;
  gate.update(p);
  const monitor=stand.row;
  assert.equal(monitor.number,ticket.number);
  assert.equal(monitor.dest.code,'CJU');
  assert.equal(monitor.time,'07:00');
  assert.equal(monitor.left,ticket.left-1);
  assert.equal(stand.displayRun.number,'KO347','keep the new timetable for walk-ups');
  now=(start+closes)*1000;
  gate.update(p);
  assert.equal(stand.row,monitor);
  assert.equal(monitor.left,ticket.at-start-closes);
  assert.equal(stand.row.elapsed,closes);
  assert.equal(stand.row.open,false);
  assert.equal(ticket.elapsed,opens);
  assert.equal(ticket.open,true);
  // The straight span has no obstacles, but a diagonal step out of the
  // corridor still needs to slide along the rail and stop at the bend.
  step(-5);
  const [,before]=local(t,p.x,p.z);
  st.vy=4;
  step(-24);
  const [,after]=local(t,p.x,p.z);
  assert.ok(Math.abs(after-before+24)<1e-6);
  assert.equal(st.vy,0);
  assert.equal(p.y,field.y+sill);
  const from={...p};
  p.x+=4*t.u+3*t.v;
  p.z+=4*t.v-3*t.u;
  p.y=gate.walk(p,from.x,from.z,st,noop,1/30);
  const [d,along]=local(t,p.x,p.z);
  assert.ok(d>t.door+.8&&d<t.door+1.05);
  assert.ok(Math.abs(along-after+3)<1e-6);
  step(-25);
  const [,stop]=local(t,p.x,p.z);
  assert.ok(stop>elbow-1.04&&stop<elbow);
  assert.equal(gate.booking,ticket);
  gate.clear();
  gate.update(p);
  assert.equal(stand.row.number,'KO347');
  assert.equal(stand.row.dest.code,'GMP');
  assert.ok(!panel.boarded&&!panel.screened&&!panel.open&&!panel.inCabin);
  assert.equal(panel.pass,null);
}finally{
  followTimetable(previous);
}
console.log('[PASS] Regional gate wait, countdown reuse and ticket isolation');
