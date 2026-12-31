// A rider should slide along an 8 cm handrail at 20 fps, from either side.
import assert from 'node:assert/strict';
import {Group, Vector3} from '../src/three-ns.js';
import {ChunkCollider} from '../src/streamer.js';
import {createWalking} from '../src/walking.js';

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
