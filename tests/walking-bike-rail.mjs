// A rider should slide along an 8 cm handrail at 20 fps, from either side.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Group, Vector3} from '../src/three-ns.js';
import {ChunkCollider} from '../src/streamer.js';
import {createWalking} from '../src/walking.js';
import * as streetTops from '../public/carjack/street-tops.js';

const coll = new ChunkCollider(), P = new Vector3(), person = new Group();
const st = {pos:P, mode:'walk', walkPhase:0, onGround:true, yaw:0, vy:0};
const keys = new Set(['KeyW','ShiftLeft']);
for (const part of ['la','ra','ll','rl']) person.userData[part] = new Group();
const {updateWalk} = createWalking([coll,st,{}, {},keys,new Vector3()],
  [()=>0,()=>0,()=>{},()=>person], {t:{}, lsK:{}});
const x = -21088, z = 18867, ux = .6, uz = .8;
const local = (a,b) => [x+ux*a+uz*b, z+uz*a-ux*b];
const at = (a,b) => { const [u,v]=local(a,b); P.set(u,0,v); };
const forward = () => (P.x-x)*ux + (P.z-z)*uz;
const side = () => (P.x-x)*uz - (P.z-z)*ux;
const wall = {x0:x-5,x1:x+5,z0:z-5,z1:z+5,low:0,top:1.1,
  pts:[...local(-.04,-4),...local(-.04,4),...local(.04,4),...local(.04,-4)]};
coll.addExtra([wall]);
st.bike = true;
for (const dt of [.05,.1]) for (const dir of [-1,1]) {
  at(-dir*.4,0);
  st.camYaw = Math.atan2(ux,uz) - Math.PI + (dir<0?Math.PI:0) + .23;
  for (let i=0;i<8;i++) updateWalk(dt);
  assert(dir*forward()<=-.39,'bicycle went through the rail');
  assert(Math.abs(side())>.9,'rider did not slide along the rail');
}
// A low cap remains under the feet after a landing, including rails
// shorter than one metre. Walking on the paving must still hit the side.
keys.clear(); st.bike = false; wall.walkableRoof = true;
for (const top of [.8, 1.1]) {
  wall.top = top;
  at(0,0); P.y = top + .4; st.onGround = false; st.vy = -4;
  for (let i = 0; i < 12; i++) updateWalk(.05);
  assert(st.onGround && P.y === top && Math.abs(forward()) < .01);
}
keys.add('KeyW'); keys.add('ShiftLeft');
coll.removeExtra([wall]);
const push = coll.push.bind(coll);
let checks = 0;
coll.push = (...args) => { checks++; return push(...args); };
// The browser caps a frame at .05 s. The walker also accepts steps up to .1 s.
const timings = [[1/60,1,1], [1/30,1,1], [.035,1,2], [.04,1,2], [.05,1,2], [.1,2,3]];
for (const bike of [false,true]) for (const run of [false,true]) for (const [dt,ride,sprint] of timings) {
  at(0,0); st.bike=bike; st.camYaw=Math.atan2(ux,uz)-Math.PI;
  if (run) keys.add('ShiftLeft'); else keys.delete('ShiftLeft');
  checks = 0;
  updateWalk(dt);
  assert.equal(checks, bike ? (run ? sprint : ride) : 1);
  assert(Math.abs(forward() - dt*(bike ? run?10.5:6.5 : run?5:1.4))<1e-8);
  assert(Math.abs(side())<1e-8);
}

// Only the ground immediately ahead can shorten a riding stride. At 20 Hz
// either direction can span two steps. A fence, jump or drop isn't a step.
for (const [dy,jump,mode] of [
  [.17,false,'single'], [.34,false,'two up'], [-.34,false,'two down'],
  [.34,true,'jump onto tread'], [-.34,true,'jump down'], [-1.3,false,'drop'], [1.1,false,'ledge']
]) {
  const start = 2;
  const floor = (a,b,y,step) => {
    const t=(a-x)*ux+(b-z)*uz;
    const dz=t<.1 ? 0 : Math.abs(dy)===.34 && t<.46 ? dy/2 : dy;
    return start+dz>y+step ? start : start+dz;
  };
  const rider = createWalking([coll,st,{}, {},keys,new Vector3()],
    [()=>0,floor,()=>{},()=>person],{t:{},lsK:{}});
  at(0,0);
  P.y=start;
  st.vy=0;
  st.bike=st.onGround=true;
  keys.add('ShiftLeft');
  if (jump) keys.add('Space');
  else keys.delete('Space');
  rider.updateWalk(.05);
  if (mode.startsWith('two')) {
    assert.ok(forward()>.1 && forward()<.46, mode);
    assert.ok(st.onGround && Math.abs(P.y-start-dy/2)<1e-6,mode);
    rider.updateWalk(.05);
    assert.ok(st.onGround && Math.abs(P.y-start-dy)<1e-6,mode);
  } else {
    assert.ok(Math.abs(forward()-.525)<1e-7,mode);
    // A .34 m upward tread catches the .30 m rise in the first frame.
    if (mode==='jump down') assert.ok(st.vy>0 && !st.onGround,mode);
    if (mode==='jump onto tread') assert.ok(st.onGround && Math.abs(P.y-start-dy)<1e-6,mode);
  }
}
console.log('Narrow rail, bicycle stairs, jumps and walking speeds passed');

// Ordinary street props and local solids use the placed polygon, including
// the pieces of a model that have no name. None of them earns a roof stamp.
function prop(top, a = .4, b = .2, cx = 0, cz = 0) {
  const pts = [...local(cx-a,cz-b), ...local(cx+a,cz-b), ...local(cx+a,cz+b), ...local(cx-a,cz+b)];
  const X = pts.filter((_,i)=>!(i%2)), Z = pts.filter((_,i)=>i%2);
  return {pts, x0:Math.min(...X), x1:Math.max(...X), z0:Math.min(...Z), z1:Math.max(...Z), top, base:0, kind:''};
}
const bin = prop(1.12), crate = prop(.23), layout = Object.assign([bin],{_v:1});
coll.propObstacles = layout;
function start(a, y = 0) {
  keys.clear(); at(a,0); P.y=y;
  Object.assign(st,{bike:false, onGround:!y, vy:0, camYaw:Math.atan2(ux,uz)-Math.PI});
}
for (const dt of [1/60,.05,.1]) {
  start(-1); keys.add('KeyW');
  for (let i=0;i<1/dt;i++) updateWalk(dt);
  assert.ok(forward()<-.74 && P.y===0,'side stops the walker');
  keys.add('Space'); updateWalk(dt); keys.delete('Space');
  for (let i=0;i<1/dt && !st.onGround;i++) updateWalk(dt);
  assert.ok(st.onGround && P.y===bin.top,'jump onto a rotated bin at '+dt);
  keys.clear(); updateWalk(dt); assert.equal(P.y,bin.top);
  keys.add('KeyW'); for (let i=0;i<1.5/dt;i++) updateWalk(dt);
  assert.ok(P.y===0 && forward()>1,'walk off the far side');
}
start(0,5); st.vy=-52; updateWalk(.1);
assert.equal(P.y,bin.top,'long fall stops at the first solid');
assert.equal(coll.roofAt(P.x,P.z,Infinity),-Infinity);
assert.equal(coll.footingAt({x:bin.x1-.01,z:bin.z1-.01},0,2),-Infinity,'outside the rotated box');
layout[0]=crate; layout._v++;
start(-.6); keys.add('KeyW');
for(let i=0;i<6;i++) updateWalk(.05);
assert.equal(P.y,crate.top,'low crate is a step');
bin.hydrant='down'; coll.hydrantsDown=new Set(['down']);
layout.push(bin); layout._v++;
assert.equal(coll.footingAt(P,0,2),crate.top,'fallen hydrant');
coll.hydrantsDown.clear();
assert.equal(coll.footingAt(P,0,2),bin.top,'highest solid');
assert.equal(coll.footingAt(P,0,.5),crate.top,'above the feet');
coll.propObstacles=null;
// A sprint can cross all eight centimetres of a rail in a single frame.
// Without a handhold the 7 m/s jump clears 1.12 m but cannot reach 1.35 m.
for (const kind of ['prop', 'wall', 'cap']) for (const h of [1.12, 1.35]) {
  const rail = prop(h, .04, 4);
  if (kind === 'cap') rail.walkableRoof = true;
  if (kind === 'prop') coll.propObstacles = [rail];
  else coll.addExtra([rail]);
  for (const dt of [1/60, .05, .1]) {
    start(-.4);
    keys.add('KeyW'); keys.add('ShiftLeft'); keys.add('Space');
    updateWalk(dt); keys.delete('Space');
    let peak = 0;
    for (let t=0; t<1; t+=dt) { updateWalk(dt); peak = Math.max(peak, P.y); }
    assert.ok(peak <= 1.225001, 'no lift from a rail above the jump');
    assert.ok(h < 1.2 ? forward() > .5 : forward() < -.389, kind + ' at ' + h + ' m, frame ' + dt);
  }
  if (h === 1.12) {
    start(-.4,1); st.vy = -1;
    keys.add('KeyW'); keys.add('ShiftLeft');
    updateWalk(.1);
    assert.ok(forward() < -.389, 'no step up when falling beside ' + kind);
  }
  if (kind === 'prop') coll.propObstacles = null;
  else coll.removeExtra([rail]);
}

const plinth=prop(.78);
coll.addExtra([plinth]); start(0,1.2);
for(let i=0;i<14;i++) updateWalk(.05);
assert.equal(P.y,plinth.top,'local solid without a roof tag');
coll.removeExtra([plinth]);
for(let i=0;i<14;i++) updateWalk(.05);
assert.equal(P.y,0,'unloaded solid leaves no floor');
const longRail = prop(1.05, 12, .06);
assert.ok((longRail.x1-longRail.x0)*(longRail.z1-longRail.z0)>100);
coll.addExtra([longRail]);
assert.equal(coll.footingAt(P,0,2),longRail.top,'a long, thin diagonal rail');
coll.removeExtra([longRail]);
for (const b of [prop(15), prop(1,20,20), {...plinth,walkableRoof:false}, {...plinth,in:true}]) {
  coll.addExtra([b]); assert.equal(coll.footingAt(P,0,20),-Infinity,'no invisible roof'); coll.removeExtra([b]);
}
console.log('Walk, jump, fall, stand and step down on ordinary solids passed');

// Keep every part of the same model present so a nearby post, higher
// panel or backrest can still push the walker away from a false landing.
const catalog = JSON.parse(readFileSync(new URL('../public/data/rooftop-props-meta.json', import.meta.url)));
coll.streetTops = streetTops;
let landings = 0;
for (const [slot, boxes] of Object.entries(catalog.obstacles)) {
  const model = catalog.files[slot];
  coll.propObstacles = boxes.map(([cx,cz,a,b,h], i) => ({...prop(h,a,b,cx,cz),kind:i ? '' : model}));
  if (model === 'stream-stepping-stones') {
    start(0);
    assert.equal(coll.footingAt(P,0,1),-Infinity,'water between stones');
    for (const dt of [1/60,.05,.1]) {
      start(-3.6); at(-3.6,-.105); keys.add('KeyW');
      for (let i=0;i<5.2/dt;i++) {
        updateWalk(dt);
        if (Math.abs(forward()) < 2.5) assert.equal(P.y,.3,'one foot on each stone');
      }
      assert.ok(forward()>3 && P.y===0,'back to the bank');
      keys.clear();
    }
    start(0,.3);
    for (let i=0;i<8;i++) updateWalk(.05);
    assert.equal(P.y,0,'a fall into the gap stays a fall');
  }
  for (const b of coll.propObstacles) {
    const faces = streetTops.topsOf(b);
    if (!faces.length) faces.push({x:(b.x0+b.x1)/2, z:(b.z0+b.z1)/2, h:b.top});
    for (const face of faces) {
      P.set(face.x, face.h + .23, face.z);
      st.onGround = false; st.vy = -25;
      for (let i=0;i<4;i++) updateWalk(.05);
      assert.ok(st.onGround && Math.abs(P.y - face.h) < .001, model + ' at ' + face.h);
      landings++;
    }
  }
}
assert.ok(landings > 0);
console.log('Rotated street props:', Object.keys(catalog.obstacles).length, 'models,', landings, 'landings');
