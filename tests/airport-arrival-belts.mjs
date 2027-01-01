import assert from 'node:assert/strict';
import * as T from '../src/three-ns.js';
import {cabinShape} from '../public/airports/cabin.js';
import {airports,local} from '../public/airports/layout.js';
import {hubOf} from '../public/airports/hub-flights.js';
import {hubs} from '../public/airports/hub-walk.js';
import {GROUND} from '../public/airports/hubs.js';
import {passengerTrip} from '../public/airports/service.js';
import {boarding,jetX,elbow} from '../public/airports/boarding.js';

const {Group,Vector3}=T;
const noop=()=>{};
const destinations=airports.filter(a=>a.code==='GMP'||a.code==='ICN');

// Take a real passenger journey from the departure stand, walk the
// destination bridge and read the route shown by the arrivals guide.
function arrive(from,terminal,to,slot,checked=true,replacement){
  const tag=checked?'KO000037':null;
  const pass={bag:checked?'sent':'hand',tag};
  const pos=new Vector3(),st={pos,mode:'walk',tpFrom:1,airTrip:terminal.hub?pass:null};
  const run={at:120,slot,number:'KO101',dest:to};
  let now=run.at;
  const time={now:()=>now*1000};
  const ride=st.airRide=passengerTrip(st,from,terminal,run,noop,time,null,null,tag);
  const t=ride.route.target,h=hubOf(to.abroad?from:to,t.hub);
  // The stand may already be showing another flight when the rider leaves.
  const stand={t,hub:h,d:jetX,extend:noop,slot:slot+1};
  const gate=boarding(h.field,[stand],()=>true,noop,time);
  const loops=h.plan.belts.map(b=>b.f.at(b.s,b.t));
  const view={S:{},loops,trail:noop};
  const hall=hubs(h.field,{gate,show:noop,ui:{hide:noop},view:()=>view,time});
  now+=ride.route.duration+1;
  if(replacement!==undefined){
    ride.step(.01,new Group(),()=>new Group(),{},new Vector3(),()=>0);
    assert.equal(st.airRide,ride);
    st.airTrip=replacement;
  }
  ride.step(.01,new Group(),()=>new Group(),{airport:gate},new Vector3(),()=>0);
  assert.ok(!st.airRide && gate.inside);
  function step(dx,dz){
    const {x,z}=pos;
    pos.x+=t.u*dx-t.v*dz;
    pos.z+=t.v*dx+t.u*dz;
    pos.y=hall.walk(pos,x,z,st,noop,.1);
  }
  step(-jetX,0);
  step(0,-18-elbow);
  if(replacement!==undefined){
    assert.ok(!gate.inside && hall.trip.arrived);
    assert.equal(hall.next.key,'exit');
    assert.ok(!view.S.bag);
    if(replacement){
      assert.equal(st.airTrip,replacement);
      assert.equal(replacement.flight.number,'KO456');
      assert.equal(replacement.stage,0);
      assert.ok(!replacement.arrived);
      hall.indoor().out();
      assert.equal(st.airTrip,replacement);
    }
    return;
  }
  assert.ok(st.airTrip.arrived && !gate.inside);
  assert.equal(st.airTrip.tag,tag);
  if(!checked){
    assert.ok(!view.S.bag);
    assert.equal(hall.next.key,'exit');
    return;
  }
  const expected=loops[(slot+loops.length)%loops.length];
  const bag=view.S.bag;
  assert.equal(bag.f,expected,from.code+' to '+h.key+' flight slot '+slot);
  // The renderer updates the suitcase position before the guide runs.
  bag.at=bag.f.to(0,0);
  assert.equal(hall.next.key,'belt');
  assert.deepEqual(hall.next.goal,[...expected.to(3.4,0),GROUND]);
}

// A new ticket may replace this flight's pass while scenery is loading.
// Recovering the destination must not use the new seat or claim number.
for(const to of destinations){
  const from=airports.find(a=>a.code==='RSU');
  arrive(from,from.terminals[0],to,1,false,{flight:{number:'KO456'},bag:'sent',tag:'KO123456',stage:0});
  arrive(from,from.terminals[0],to,1,true,null);
}
{
  const field=code=>airports.find(a=>a.code===code);
  const from=field('RSU'),to=field('CJU');
  const pos=new Vector3(),st={pos,mode:'walk',tpFrom:1};
  const run={at:120,slot:1,number:'KO101',dest:to};
  let now=run.at;
  const time={now:()=>now*1000};
  const ride=st.airRide=passengerTrip(st,from,from.terminals[0],run,noop,time);
  const t=ride.route.target,stand={t,d:t.door+jetX,extend:noop,status:noop};
  const gate=boarding(to,[stand],()=>true,noop,time);
  const step=airport=>ride.step(.1,new Group(),()=>new Group(),{airport},new Vector3(),()=>0);
  now+=ride.route.duration+1;
  step(null);
  assert.equal(st.airRide,ride);
  const next=st.airTrip={seat:'22D',bag:'sent',tag:'KO123456'};
  step(gate);
  gate.update(pos);
  assert.ok(gate.inside && !st.airRide);
  assert.equal(st.airTrip,next);
  assert.equal(stand.indicators.reclaim,false);
  assert.ok(Math.abs(local(t,pos.x,pos.z)[1]-elbow)<1e-6);
}

// Older embedded browsers lack Array.at. An actual departure builds both
// cabin variants, samples the taxiway, then chooses a belt on arrival.
// A negative service slot wraps to the last belt, not an unknown one.
{
  const at=Array.prototype.at;
  const from=airports.find(a=>a.code==='RSU');
  try {
    Array.prototype.at=undefined;
    for(const airborne of [false,true])assert.ok(cabinShape(T,airborne).triangles>0);
    for(const to of destinations)arrive(from,from.terminals[0],to,-1);
  } finally {
    Array.prototype.at=at;
  }
}

let halls=0,terminals=0;
for(const from of airports)for(const t of from.terminals){
  const h=hubOf(from,t);
  if(h){
    for(const slot of [-1,0,1,2])arrive(from,h.gates[0],{code:'NRT',abroad:true},slot);
    arrive(from,h.gates[0],destinations.find(a=>a!==from),1);
    terminals++;
  }else{
    for(const to of destinations){
      for(const slot of [0,1,2])arrive(from,t,to,slot);
      arrive(from,t,to,1,false);
    }
    halls++;
  }
}
assert.equal(halls,14);
assert.equal(terminals,4);
console.log('[PASS] Flight-specific baggage belts and guide targets at four hub terminals');
