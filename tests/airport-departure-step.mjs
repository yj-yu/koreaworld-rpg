import assert from 'node:assert/strict';
import {airports,local,point} from '../public/airports/layout.js';
import {boarding,jetX,elbow} from '../public/airports/boarding.js';
import {schedule,opens,departure} from '../public/airports/service.js';

// A walking frame writes a candidate position into st.pos before collision.
// At the scheduled cut-off, the last accepted footstep decides who boarded.
const noop=()=>{};
function doorStep(field,t,aboard,offset) {
  const {start}=schedule(field,t,1800000000000);
  const [x,z]=point(t,t.door,24);
  const p={x,z,y:field.y},st={pos:p,mode:'walk',onGround:true};
  const stand={t,d:t.door+jetX,sleeve:{},extend:noop};
  let now=(start+opens)*1000;
  const gate=boarding(field,[stand],()=>true,noop,{now:()=>now});
  let confirmations=0;
  const notify=text=>{if(text.startsWith('탑승 완료'))confirmations++;};
  function step(dx,dz){
    const ox=p.x,oz=p.z;
    p.x+=dx*t.u-dz*t.v;
    p.z+=dx*t.v+dz*t.u;
    p.y=gate.walk(p,ox,oz,st,notify,.1);
  }
  step(0,-10.82);
  for(let i=0;i<20;i++)step(0,0);
  // The upper lounge extends past the X coordinate of the aircraft
  // door. Visit its far wall, then retrace the path to the actual gate.
  step(0,-8-local(t,p.x,p.z)[1]);
  step(-5,0);
  step(0,5);
  step(-4.3,0);
  const [side,along]=local(t,p.x,p.z);
  assert.ok(side-t.door<jetX+1 && Math.abs(along+3)<.001);
  assert.ok(!gate.booking && !gate.cabin(st));
  assert.equal(confirmations,0,field.code+' false boarding in the lounge');
  step(4.3,0);
  step(0,-5);
  step(5,0);
  step(0,elbow-local(t,p.x,p.z)[1]);
  step(jetX+offset,0);
  assert.equal(confirmations,aboard?1:0,field.code+' immediate door confirmation');
  assert.equal(!!gate.cabin(st),aboard);
  step(0,0);
  assert.equal(confirmations,aboard?1:0,field.code+' boarding confirmation at the aircraft door');
  now=(start+departure)*1000;
  step(aboard ? .12 : -.12,0);
  assert.equal(!!st.airRide,aboard,field.code+' boarding boundary');
  if(aboard)assert.equal(stand.taken,schedule(field,t,now).slot);
  else assert.ok(Math.abs(local(t,p.x,p.z)[1]+11)<.001,'missed flight returns to lounge');
}
let count=0;
for(const field of airports){
  if(field.code==='GMP'||field.code==='ICN')continue;
  for(const t of field.terminals) {
    doorStep(field,t,true,.94);
    doorStep(field,t,false,1.06);
    // A projected step ending exactly one metre from the aisle is
    // inside. A step just outside must not receive a confirmation.
    doorStep(field,t,true,1);
    doorStep(field,t,false,1.00001);
    count++;
  }
}
assert.equal(count,14);
console.log('[PASS] Both sides of aircraft doors at departure in',count,'regional terminals');
