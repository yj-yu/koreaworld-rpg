// SNU, taxi 61 at the 14730 -> 14734 seam. Straightened approach
// with the stop past the turn allowance on the next 11 m carriageway.
// The other roads are disconnected on purpose. They are close to
// the passenger, but farther along this same road is the only option.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {placesToStop} from '../public/traffic-ext/called-taxi.js';
import {createDispatch} from '../public/traffic-ext/dispatch.js';
import {mkEdge, sampleEdgeAt} from '../src/traffic/road-graph.js';

function pickup(turn = false, block = false, ring = false) {
  const a = mkEdge(14730, 1, 2, 1, 11, [0,0,80,0]);
  const b = mkEdge(14734, 2, 3, 1, 11, turn ? [80,0,80,480] : [80,0,560,0]);
  if (ring) a.ring = 1;
  const by = Array.from({length:16}, (_,i) =>
    mkEdge(60+i, 10+2*i, 11+2*i, 2, 11, [10,3+i*2,200,3+i*2]));
  const roads = [a,b,...by], P = turn ? {x:75.9,z:20.475} : {x:100.475,z:4.1};
  const m = new Float64Array(16);
  m.set([22,6,0,0,22,0,-3.31,1,0]);
  const cab = {kind:'taxi',active:true,edge:a,slot:61,spawnN:1,len:4.91,wid:1.86,
    motion:m,lo:-3.31,lane:0};
  let calls = 0;
  const d = createDispatch({THREE,scene:new THREE.Scene(),st:{pos:P},agents:[cab],
    eachNear:(x,z,visit)=>roads.forEach(visit),sample:sampleEdgeAt,
    surf:()=>0,ground:()=>0,ready:()=>true,closed:()=>true,unseen:()=>false,
    canRetire:()=>false,rider:()=>null,barNow(){},off:v=>4.02-v.lo});
  const r = d.call({kind:'taxi', x:P.x,z:P.z,reach:250,along:0,
    ok:(e,s)=>e!==a && (e!==b || s<23 || !block && s>=93),
    onStop:()=>calls++});
  assert.ok(r,d.why);
  assert.equal(r.plan.e,b);
  const step = n=>d.frame(1/30,n/30,P.x,P.z);
  step(1);
  const early = !!cab.hl;
  if (turn || ring) {
    assert.ok(!early,'do not pull over before turning or leaving a roundabout');
    d.dispose();
    return;
  }
  if (early) assert.equal(cab.hl.s,a.L+r.plan.s);
  // Feed the missed pickup pose. The dispatcher must direct the car
  // to a permitted forward stop, never let a passenger board mid-road.
  cab.edge = b;
  if (cab.hl) cab.hl.s -= a.L;
  m.set([20.14,0,0,0,100.14,0,cab.lo,1,0]);
  for(let n=2;n<=10;n++) step(n);
  assert.equal(calls,0);
  assert.equal(r.state,'drive');
  if (block) assert.ok(r.plan.s<23,'do not bypass the stop filter');
  else {
    assert.equal(r.plan.e,b);
    assert.ok(r.plan.s>=93 && r.plan.s<95,'use the first legal stop on this road');
    assert.ok(d.speed(cab,b,m[0],11)>0);
    assert.ok(early,'start moving to the kerb on the connected approach');
    cab.lo=4.02;
    m.set([r.plan.s-.25,0,0,0,80+r.plan.s-.25,0,cab.lo,1,0]);
    step(11); step(12);
    assert.equal(r.state,'there');
    assert.equal(calls,1);
  }
  d.dispose();
}
pickup(true);
pickup(false,false,true);
pickup(false,true);
pickup();
console.log('[PASS] Taxi pickup on a short final approach, with filtered and disconnected stops');


// SNU station. The cab is in the outside lane, about half a second
// before the recorded s=148.33 pose. Turning left onto 14731 from
// here can send it straight past the passenger on 14729 instead.
function approach({speed=4, lo=5.6, passenger=false, blocked=false, late=false} = {}) {
  const road = mkEdge(14733,11702,11698,1,18,[-2091,9221,-2191,9372]);
  const left = mkEdge(14731,11698,11701,1,18,[-2191,9372,-2176,9378]);
  const straight = mkEdge(14729,11698,11699,1,18,[-2191,9372,-2218,9413]);
  road.el=1;
  left.el=2;
  const legal=placesToStop([road,left,straight],sampleEdgeAt);
  const pos={x:-2185,z:9373}, m=new Float64Array(16);
  const pose=(s,v)=>{
    const q=[s,0,0,0];
    sampleEdgeAt(road,q,q);
    const [x,z,tx,tz]=q;
    m.set([s,v,0,0,x-tz*lo,0,z+tx*lo,tx,tz]);
  };
  pose(passenger && !late ? 129 : 146,speed);
  const cab={kind:'taxi',slot:48,active:true,edge:road,spawnN:325,
    len:4.91,wid:1.86,lane:3,lo,motion:m};
  const d=createDispatch({THREE,scene:new THREE.Scene(),st:{pos},agents:[cab],
    eachNear:(x,z,visit)=>[road,left,straight].forEach(visit),sample:sampleEdgeAt,
    surf:()=>0,ground:()=>0,ready:()=>true,closed:()=>true,unseen:()=>false,
    canRetire:()=>false,rider:()=>null,barNow(){},off:v=>7.52-v.lo});
  const call=()=>d.call({kind:'taxi',...pos,reach:250,along:0,
    ok:passenger ? legal : e=>e!==road || !blocked});
  const release=trip=>{
    trip.release({home:false});
    assert.ok(!cab.run && !cab.em && !cab.hl && !cab.way,
      'an idle taxi must not keep the route, stop filter or caller alive');
  };
  const first=call();
  if (first) release(first);
  const r=call();
  assert.equal(r?.plan.e,first?.plan.e);
  assert.equal(r?.plan.s,first?.plan.s);
  d.frame(1/30,1/30,pos.x,pos.z);
  const same=r?.plan.e===road;
  if (passenger) {
    assert.ok(r && r.plan.e===(late ? straight : road),
      'on a late phone call take the straight exit and avoid the left turn');
    const {e,s}=r.plan, q=[s,0,0,0];
    sampleEdgeAt(e,q,q);
    const [x,z,tx,tz]=q;
    assert.ok(legal(e,s,x-tz*7.6,z+tx*7.6,tx,tz));
    assert.ok(Math.hypot(x-tz*7.6+2191,z+tx*7.6-9372) >= 23.5,
      'measure the distance from the kerb to the crossing');
    if (!late) assert.ok(Math.abs(s-158.475)<.01);
    else assert.ok(r.left<60);
  }
  if (same) {
    if (!passenger) assert.ok(Math.abs(r.plan.s-174.475)<.01);
    assert.equal(cab.hl.s,r.plan.s);
    assert.equal(r.state,'drive');
    cab.lo=lo=7.52;
    pose(r.plan.s-.25,0);
    d.frame(1/30,2/30,pos.x,pos.z);
    d.frame(1/30,3/30,pos.x,pos.z);
    assert.equal(r.state,'there');
  }
  if (r) release(r);
  d.dispose();
  return same;
}
assert.ok(!approach({speed:17}),'no emergency braking to collect a fare');
assert.ok(!approach({lo:-4}),'no diagonal cut across the road');
assert.ok(!approach({blocked:true}),'do not override an excluded kerb');
assert.ok(approach(),'stop on the approach instead of turning across three lanes');
assert.ok(!approach({passenger:true,late:true}),'drive past the excluded kerb');
assert.ok(approach({passenger:true}),'use the permitted stop before the marked crossing');
console.log('[PASS] Taxi waiting on the approach can take a nearby fare with room to stop');
