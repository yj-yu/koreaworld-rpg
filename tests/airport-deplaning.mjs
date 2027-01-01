import assert from 'node:assert/strict';
import {airports,local} from '../public/airports/layout.js';
import {boarding,elbow,jetX,sill} from '../public/airports/boarding.js';
import {seats} from '../public/airports/cabin.js';
import {hubOf} from '../public/airports/hub-flights.js';
import {Group,Vector3} from '../src/three-ns.js';
import {passengerTrip,departure,period,opens,schedule} from '../public/airports/service.js';

// Exercise actual pedestrian constraints on each terminal bearing. Only
// the moving stand and its monitor are replaced by in-memory fixtures.
function arrival(field,t,label,stride,offset){
  let now=1800000000000;
  const stand={
    t,d:t.door+jetX,away:true,
    extend(f){this.extension=f;},
    status(run,flags){this.flags=flags;}
  };
  const gate=boarding(field,[stand],()=>true,(s,away)=>{s.away=away;},{now:()=>now});
  const pass=label==null?null:{seat:label,bag:'sent'};
  const p={}, st={mode:'walk',tpFrom:1,pos:p,airTrip:pass};
  const notices=[],toast=text=>notices.push(text);
  const location=(x,z)=>{
    const [u,v]=local(t,p.x,p.z);
    assert.ok(Math.abs(u-t.door-x)<.001 && Math.abs(v-z)<.001,
      field.code+' '+label+' expected '+[x,z]+', got '+[u-t.door,v]);
  };
  const unbooked=()=>{
    assert.ok(!gate.booking && !gate.cabin(st));
    assert.ok(!st.airCabin && !st.airRide);
  };
  assert.ok(gate.reserve(t,0));
  gate.arrive(t,st,toast);
  unbooked();
  assert.ok(st.hallEye && st.onGround && gate.inside && gate.screened);
  assert.equal(p.y,field.y+sill);
  const seat=!t.hub && seats.find(s=>s.label===label);
  location(jetX,elbow-(seat?.z||0));
  const facing=seat?Math.PI:-Math.PI/2;
  assert.ok(Math.cos(st.camYaw-t.ry-facing)>.999);
  assert.equal(st.airTrip,t.hub?pass:null);
  if(!seat)return;

  function walk(dx,dz,steps){
    for(let i=0;i<steps;i++){
      const {x,z}=p;
      p.x+=(t.u*dx-t.v*dz)/steps;
      p.z+=(t.v*dx+t.u*dz)/steps;
      const y=gate.walk(p,x,z,st,toast,1/30);
      if(y!=null)p.y=y;
      unbooked();
    }
  }
  // Waiting in the aisle past a departure must not retract the bridge
  // or hand the arriving passenger a seat on the outbound flight.
  const {start}=schedule(field,t,now);
  now=(start+period+departure+1)*1000;
  gate.update(p);
  walk(0,0,1);
  assert.ok(!stand.away && stand.flags.exit && stand.flags.inCabin);
  assert.equal(stand.extension,1);
  location(jetX,elbow-seat.z);
  let distance=seat.z;
  if(offset){
    // Step aside at the emergency exit, then walk straight toward the nose.
    // Neither rail of the wider exit should trap us behind the next row.
    walk(0,seat.z-22.6,60);
    walk(offset,0,5);
    walk(0,0,2);
    location(jetX+offset,elbow-22.6);
    walk(0,1.6,Math.ceil(1.6/stride));
    const [d,k]=local(t,p.x,p.z);
    distance=elbow-k;
    assert.ok(distance<22,field.code+' blocked leaving exit row '+offset);
    assert.ok(Math.abs(d-stand.d)<.34);
    walk(stand.d-d,0,4);
  }
  if(stride){
    // Continue to the physical end stop before turning, rather than
    // relying on an exact input that stops at the center of the door.
    const steps=Math.ceil((distance+1)/stride);
    walk(0,stride*steps,steps);
  }else{
    walk(0,seat.z,Math.ceil(seat.z/.14));
    location(jetX,elbow);
  }
  walk(-jetX,0,Math.ceil(-jetX/(stride||.14)));
  location(0,elbow);
  now=(start+2*period+opens+1)*1000;
  gate.update(p);
  walk(0,-17-elbow,320);
  location(0,-17);
  assert.ok(st.hallEye && gate.inside);
  walk(0,7,1);
  location(0,-10);
  gate.update(p);
  assert.ok(!stand.flags.exit && !stand.flags.inCabin);
  const trips=()=>notices.filter(text=>text.includes(field.code+' 여행')).length;
  assert.match(notices.at(-1),/중앙 계단.*정문/);
  assert.equal(trips(),0);
  walk(0,25,180);
  location(0,15);
  assert.ok(!gate.screened && st.hallEye);
  assert.equal(trips(),0);
  if(stride){
    // A long frame can also leave the managed area entirely.
    walk(0,10,1);
  }else{
    walk(0,4,28);
    assert.equal(trips(),0);
    walk(0,1,7);
    assert.equal(trips(),1);
    // Stepping back through the sliding doors should not replay the guide.
    walk(0,-2,14);
    walk(0,7,49);
  }
  assert.equal(trips(),1);
  assert.equal(notices.filter(text=>text.includes('중앙 계단')).length,1);
  assert.ok(!gate.inside && !st.hallEye);
}

let regional=0,hubs=0;
for(const field of airports)for(const t of field.terminals){
  const hub=hubOf(field,t);
  if(hub){
    arrival(field,hub.gates[0],'24F');
    hubs++;
  }else{
    for(const label of ['1A','4D','14C','24F',null,'0B','25A','__proto__'])arrival(field,t,label);
    for(const side of [-1,1])for(const stride of [.05,.16,.32])
      arrival(field,t,'24F',stride,.46*side);
    regional++;
  }
}
assert.equal(regional,14);
assert.equal(hubs,4);
// The Gimhae halls have separate bridges. Repeated approach frames can
// reuse a stand, but only this frame's reservation may retract its bridge.
{
  const field=airports.find(a=>a.code==='PUS');
  const [first,second]=field.terminals;
  const noop=()=>{};
  let loaded=true;
  const stands=field.terminals.map(t=>({t,d:t.door+jetX,status:noop,
    extend(f){this.extension=f;}}));
  const gate=boarding(field,stands,()=>loaded,(s,away)=>{s.away=away;},{now:()=>1800000000000});
  const incoming=()=>stands.map(s=>s.indicators.incoming);
  for(const seconds of [44,12,1.6,.8]){
    assert.ok(gate.reserve(second,seconds));
    gate.update();
    assert.deepEqual(incoming(),[false,true]);
    assert.ok(Math.abs(stands[1].extension-(seconds>=1.6 ? .26 : .63))<1e-6);
  }
  gate.update();
  assert.deepEqual(incoming(),[false,false]);
  assert.ok(gate.reserve(second,.4));
  gate.clear();
  gate.update();
  assert.deepEqual(incoming(),[false,false],'a cancelled arrival must release its stand');
  assert.ok(gate.reserve(first,.2));
  loaded=false;
  assert.ok(!gate.reserve(first,.1));
  gate.update();
  assert.deepEqual(incoming(),[false,false],'a failed retry must not leave a phantom arrival');
  loaded=true;
  assert.ok(gate.reserve(first,0));
  const st={pos:{},mode:'walk',airTrip:{bag:'sent',tag:'KO000251',seat:'4D'}};
  gate.arrive(first,st,noop);
  gate.update();
  assert.equal(gate.stand,stands[0]);
  assert.ok(stands[0].indicators.reclaim && !stands[1].indicators.reclaim);
  assert.deepEqual(incoming(),[false,false]);
}
const yeosu=airports.find(a=>a.code==='RSU');
// A first HTTP sync can move a fast offline clock backwards mid-flight.
// A regional arrival must still reach the bridge as that clock ticks on.
{
  const dest=airports.find(a=>a.code==='CJU');
  const run={at:1800000000,slot:1,number:'KO101',dest};
  let now=run.at*1000, ready=false;
  const time={now:()=>now}, noop=()=>{};
  const st={pos:new Vector3(),mode:'walk',tpFrom:1};
  const ride=st.airRide=passengerTrip(st,yeosu,yeosu.terminals[0],run,noop,time);
  const t=ride.route.target, stand={t,d:t.door+jetX,extend:noop};
  const airport=boarding(dest,[stand],()=>ready,noop,time);
  const scene=new Group(), velocity=new Vector3();
  function tick(ms){
    now+=ms;
    ride.step(.05,scene,()=>new Group(),{airport},velocity,()=>0);
  }
  tick((ride.route.duration-1)*1000);
  const before=ride.elapsed;
  tick(-3600000);
  assert.equal(ride.elapsed,before);
  for(let i=0;i<22;i++)tick(50);
  assert.equal(ride.elapsed,ride.route.duration);
  assert.equal(st.airRide,ride);
  ready=true;
  tick(50);
  assert.ok(airport.inside && airport.screened && st.onGround);
  assert.equal(st.airRide,null);
  assert.equal(st.airTrip,null);
  assert.equal(velocity.lengthSq(),0);
  assert.equal(scene.children.length,0);
}
for(const seat of seats.filter(s=>s.letter==='A')){
  for(const stride of [.1,.16,.32])arrival(yeosu,yeosu.terminals[0],seat.label,stride);
}
console.log('[PASS] Arrivals from seat row to public door across',regional,'regional halls and',hubs,'hub handoffs');
