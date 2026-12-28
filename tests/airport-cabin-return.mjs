import assert from 'node:assert/strict';
import {airports,point,local} from '../public/airports/layout.js';
import {boarding,jetX,elbow} from '../public/airports/boarding.js';
import {schedule,opens,closes,departure} from '../public/airports/service.js';
import {hubOf} from '../public/airports/hub-flights.js';

// Before pushback a boarding passenger can still turn back. A 15 cm
// stride reaches the front stop 45 cm beyond the door centre, just
// outside the narrow bridge sleeve. Turning right must reach the bridge.
const noop=()=>{};
function turnBack(field,t) {
  const {start}=schedule(field,t,1800000000000);
  let now=(start+opens+1)*1000;
  const [x,z]=point(t,t.door,24), p={x,z,y:field.y};
  const st={pos:p,mode:'walk',onGround:true};
  const stand={t,d:t.door+jetX,extend:noop};
  const gate=boarding(field,[stand],()=>true,noop,{now:()=>now});
  const at=()=>local(t,p.x,p.z);
  function leg(dx,dz,frames) {
    for(let i=0;i<frames;i++){
      const ox=p.x,oz=p.z;
      p.x+=(t.u*dx-t.v*dz)/frames;
      p.z+=(t.v*dx+t.u*dz)/frames;
      p.y=gate.walk(p,ox,oz,st,noop,1/30);
    }
  }
  leg(0,-10.82,75);
  leg(0,0,55);
  leg(0,elbow-at()[1],500);
  leg(jetX,0,100);
  leg(0,-2.55,17);
  assert.ok(gate.cabin(st)&&st.airCabin);
  leg(0,4.5,30);
  assert.ok(at()[1]-elbow>.43 && at()[1]-elbow<.47);
  now=(start+closes)*1000;
  leg(-jetX,0,100);
  assert.ok(Math.abs(at()[0]-t.door)<.001,field.code+' stuck inside aircraft door');
  assert.ok(!gate.cabin(st)&&!st.airCabin&&gate.booking);
  leg(0,-11-elbow,320);
  assert.ok(!gate.booking&&gate.screened);
  leg(0,-10,70);
  assert.ok(at()[1]>=-16.8 && !gate.booking,'closed gate still blocks re-entry');
  now=(start+departure)*1000;
  leg(0,0,1);
  assert.ok(!st.airRide);
}

let terminals=0;
for(const field of airports)for(const t of field.terminals) {
  if(hubOf(field,t))continue;
  turnBack(field,t);
  terminals++;
}
assert.equal(terminals,14);
console.log('[PASS] Cabin return before pushback at',terminals,'regional gates');
