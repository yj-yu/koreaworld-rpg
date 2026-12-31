import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { idleCue, stepGait, stepPosture, writeFade } from '../public/npc/gait.js';
import { getArchetypeCadence, stepNeighborGreeting } from '../public/npc/core.js';
import { faceGuest, seeGuest } from '../public/npc/citizen-ties.js';
import { create as places } from '../public/npc/npc-places.js';
import { pavementOffset } from '../public/npc/pace.js';
import { rainWalk } from '../public/npc/walking.js';

const tpl = JSON.parse(fs.readFileSync('public/data/npc/templates.json'));
const previous = new THREE.InstancedBufferAttribute(new Float32Array(4), 4);
for (const [index, arch] of tpl.ar.entries()) for (const hz of [30, 60, 120]) {
  const a = { p: .25, arch, hs: 1.07, wf: .95 }, dt = 1 / hz;
  const stride = getArchetypeCadence(arch).strideLen * a.hs * a.wf;
  // A step back from an embrace keeps the facing direction. Run the
  // same foot contacts in reverse, including across phase zero.
  const backing = { ...a, p: .06, st: { scene: 'friend', go: -1 } };
  for (let i = 0; i < hz / 3; i++) stepGait(backing, stride * dt, dt, true);
  assert.ok(Math.abs(backing.p - (1.06 - 1 / 3)) < 1e-6, 'backwards stride');
  assert.ok(backing.gaitSpeed > 0 && backing.gaitMode === 1);
  backing.st.go = 1;
  for (let i = 0; i < hz / 3; i++) stepGait(backing, stride * dt, dt, true);
  assert.ok(Math.abs(backing.p - .06) < 1e-6);
  for (let i = 0; i < hz; i++) stepGait(a, stride * dt, dt, true);
  assert.ok(Math.abs(a.p - .25) < 1e-6);
  assert.equal(a.gaitMode, 1);
  stepGait(a, 3 * dt, dt, true);
  assert.equal(a.gaitMode, 2);
  stepGait(a, 2.4 * dt, dt, true);
  assert.equal(a.gaitMode, 2, 'no chatter around the walk/run threshold');
  for (let i=0; i<hz; i++) stepGait(a, 3 * dt, dt, true);
  stepGait(a, 0, dt, false);
  stepGait(a, 3 * dt, dt, true);
  writeFade(a, previous, 0, index);
  assert.ok(previous.getZ(0) < .15, 'an interrupted stop keeps the running pose');
  stepGait(a, 0, dt, false);
  stepGait(a, stride * dt, dt, true);
  assert.equal(a.fadeMode, 2, 'decelerating through a pivot keeps the dominant running pose');
  for (let i = 0; i < hz; i++) stepGait(a, stride * dt, dt, true);
  const foot = a.p;
  for (const mode of [-3, -2, -1, 0]) {
    let last = 1;
    for (let i = 0; i < hz; i++) {
      stepGait(a, 0, dt, false, mode);
      assert.equal(a.p, foot, 'idle poses keep support leg phase');
      assert.equal(a.gaitSpeed, 0);
      writeFade(a, previous, 0, index);
      const weight = previous.getZ(0);
      assert.ok(weight <= last && weight >= 0);
      if (!i) assert.ok(weight > .8 && weight < 1);
      if (weight) for (const row of [previous.getX(0), previous.getY(0)]) {
        assert.ok(row >= index * 48 && row < (index + 1) * 48, 'never sample another skeleton');
      }
      last = weight;
    }
    assert.equal(last, 0);
  }
}

const greeter = {x:0,y:0,z:0,yaw:0}, guest = {x:0,y:0,z:5};
assert.equal(seeGuest(greeter,guest,{hits:p=>p.z===1.5}),false);
assert.equal(seeGuest(greeter,{...guest,x:1},{hits:()=>false,kindAt:(x,z)=>z>3 && z<4 ? 1 : 2}),false);
assert.equal(seeGuest(greeter,{...guest,y:5},{}),false);
faceGuest(greeter,guest,8,.033,true,false);
assert.equal(greeter.nodAt,8);
faceGuest(greeter,guest,9,.033,false,false);
assert.ok(!greeter.wv,'a nod counts, no second greeting as the rain stops');

const scene = new THREE.Scene();
const props = await places({ getJ: async p => JSON.parse(fs.readFileSync('public/'+p)), scene, THREE,
  toX:x=>x, toZ:z=>z, wx:()=> 'rain', ok:()=>true, ar:{} });
props.props([],true);
const umbrella = scene.children[0], matrix = new THREE.Matrix4();
// The umbrella passes from one hand to the other over a companion: it never jumps, stays clear of the face, covers both and comes back.
for (const [hM, width] of [[1.74, 1.2], [1.61, .82]]) for (const side of [-1, 1]) for (const lag of [false, true]) {
  const pos = new THREE.Vector3(1320, 15, -211), turn = p => p.applyAxisAngle(new THREE.Vector3(0, 1, 0), 1.7);
  const pair = rainWalk(() => true), dt = lag ? 1/30 : 1/60;
  const a = { ...pos, yaw:1.7, hM, wf:width, _walk:{}, npc:{uuid:'rain0', age:26}, p:.15 };
  const peer = turn(new THREE.Vector3(side * (lag ? 1.05 : .9), 0, lag ? -.71 : 0)).add(pos), move = turn(new THREE.Vector3(0, 0, 1.4 * dt));
  const top = new THREE.Vector3(), last = new THREE.Vector3();
  let shared = false, returned = false;
  for (let i = 0; i * dt < 2.65; i++) {
    a._walk.x = a.x; a._walk.z = a.z;
    const walking = (a.gaitMode = i * dt < 1.15 ? 1 : 0);
    if (walking) { a.x += move.x; a.z += move.z; a.p = (a.p + dt) % 1; peer.add(move); }
    if (i) pair.step(a, peer, walking * move.x, walking * move.z, i * dt, dt);
    pair.place(peer);
    props.props([a], true, i * dt);
    assert.equal(umbrella.count, 1);
    umbrella.getMatrixAt(0, matrix);
    top.setFromMatrixPosition(matrix);
    if (i) assert.ok(top.distanceTo(last) < .10, 'no sudden jump on offering or taking back');
    last.copy(top);
    assert.ok(Math.hypot(top.x - a.x, top.z - a.z) > .25, 'carry the shaft clear of the face');
    if (pair.cover === 1 && a.passGrip?.t === 1) {
      assert.ok(Math.hypot(top.x - peer.x, top.z - peer.z) < .831, 'keep the companion under the canopy');
      shared = true;
    }
    if (shared && !pair.cover && a.soloCanopy && !a.passGrip) returned = true;
  }
  assert.ok(shared && returned);
  props.props([a], false, 2.65);
  assert.ok(!a.passGrip && a.soloCanopy && umbrella.count === 1, 'after the exchange close the solo canopy');
  props.props([a], false, 4.65);
  assert.equal(umbrella.count, 0, 'fully closed umbrella returned to pool');
  assert.ok(!a.passGrip && !a.soloCanopy);
}
// A shared slot may appear for just one sample at the edge of a
// shower. Return a previously held canopy but never create a new
// solo grip for somebody who did not start the exchange.
for (const solo of [false,true]) {
  const walker = { x:0, y:0, z:0, yaw:0, hM:1.7, p:.2, npc:{uuid:'rain0'} };
  if (solo) {
    props.props([walker],true,4);
    assert.ok(walker.soloCanopy);
  }
  walker.sharedCanopy = { x:.48, y:2, z:.26, weight:1 };
  props.props([walker],true,4.1);
  assert.equal(walker.passGrip?.t,0);
  walker.sharedCanopy = null;
  props.props([walker],false,4.2);
  assert.equal(umbrella.count,solo?1:0);
  assert.equal(!!walker.soloCanopy,solo);
  assert.ok(!walker.passGrip);
  props.props([walker],false,6.3);
  assert.equal(umbrella.count,0);
}
// On a shared route in light rain only one person brought an umbrella.
// Try both hands, the taller guest, reversed update order and a crossing.
{
  const game = globalThis.__game;
  try {
    const liveData = { precipMm:.2 };
    globalThis.__game = { weather:{ mode:'rain', liveOn:true, liveData } };
    for (const side of [-1,1]) for (const first of [false,true]) for (const [apart,lag] of [[.84,.1],[.5,-.27],[.98,-.27]]) {
      const a = {x:6,y:5,z:2,hM:1.66,gaitMode:1,p:.2,yaw:0,_cid:'cr:20',npc:{uuid:'first',age:30}};
      const b = {...a,x:a.x+apart*side,z:a.z+lag,hM:1.78,_cid:'cr:100',npc:{uuid:'second',age:31}};
      const all = first ? [a,b] : [b,a];
      a._cp=b; b._cp=a;
      a._wt=b._wt={a,b,na:a.npc,nb:b.npc,ua:a.npc.uuid,ub:b.npc.uuid};
      let t=0;
      const tick=()=>{
        b.wet=true;
        props.props(all,true,t+=1/30);
        assert.equal(umbrella.count,1);
        umbrella.getMatrixAt(0,matrix);
        return new THREE.Vector3().setFromMatrixPosition(matrix);
      };
      let top=tick();
      assert.ok(a.soloCanopy && !b.soloCanopy && b.wet);
      for (let i=0;i<45;i++) {
        a.z+=.04;b.z+=.04;
        const last=top;top=tick();
        assert.ok(top.distanceTo(last)<.11,'raise the same umbrella gradually');
      }
      assert.equal(a.passGrip?.mix,1,'share one grip on the existing walk');
      assert.ok(!b.wet && !b.soloCanopy && !b.passGrip);
      const canopy=a._wt.canopy;
      assert.ok(canopy.since>0 && canopy.since<t && canopy.now===t);
      const firstCover=canopy.since;
      for (const p of all) {
        assert.ok(Math.hypot(p.x-top.x,p.z-top.z)<.59 && top.y>p.y+p.hM+.32);
      }
      b.xg=true;
      for (let i=0;i<35;i++) {
        const last=top;top=tick();
        assert.ok(top.distanceTo(last)<.11,'take back the same umbrella');
      }
      assert.ok(a.soloCanopy && !a.passGrip && b.wet);
      assert.ok(canopy.now<t && canopy.since===firstCover);
      delete b.xg;
      for (const change of [{y:7},{yaw:Math.PI},{sit:true},{_cp:null},{_wt:{}},
        {npc:{...b.npc}},{hH:{}},{x:a.x+1.4},{gaitMode:2},{st:{scene:'friend'}}]) {
        const copy={...b};
        Object.assign(b,change);
        tick();
        assert.ok(!a.passGrip && b.wet);
        for (const k of Object.keys(change)) b[k]=copy[k];
      }
      liveData.precipMm=2;
      props.props(all,true,t+=1/30);
      assert.ok(umbrella.count===2 && b.soloCanopy && !a.passGrip);
      liveData.precipMm=.2;
      // A shower can end while two friends are sharing. Finish the
      // handover before the same canopy tilts, folds and is stowed.
      props.props(all,true,t+=2);
      for (let i=0;i<45;i++) top=tick();
      assert.equal(a.passGrip?.mix,1);
      assert.equal(canopy.since,firstCover,'do not repeat the greeting on the same walk');
      // Allow up to 301 ms for the individual delay after returning.
      for (let i=0;i<42;i++) {
        const last=top;
        props.props(all,false,t+=1/30);
        assert.equal(umbrella.count,1,'no gap when rain stops mid-walk');
        umbrella.getMatrixAt(0,matrix);
        top=new THREE.Vector3().setFromMatrixPosition(matrix);
        assert.ok(top.distanceTo(last)<.22,'steady return before closing');
      }
      assert.ok(!a.passGrip && a.soloCanopy?.solo && a.coverPhase>0);
      props.props(all,false,t+=2);
      assert.ok(!a.soloCanopy && !umbrella.count);
    }
    // A crossing ends the reach, not the need for headroom. The
    // walkers are still side by side until their paths separate.
    for (const side of [-1,1]) {
      const a={x:0,y:0,z:0,hM:1.64,gaitMode:1,p:.17,yaw:0,_cid:'cr:20',npc:{uuid:'first',age:29}};
      const b={...a,x:.8*side,z:.08,hM:1.75,_cid:'cr:100',npc:{uuid:'second',age:30}};
      a._cp=b; b._cp=a;
      a._wt=b._wt={a,b,na:a.npc,nb:b.npc,ua:a.npc.uuid,ub:b.npc.uuid};
      let top;
      for (let i=0;i<132;i++) {
        b.wet=true; b.xg=i>=54;
        if (i===99) { a._cp=b._cp=null; a._wt=b._wt=null; }
        a.p=(a.p+1/30)%1;
        props.props([a,b],true,i/30);
        umbrella.getMatrixAt(0,matrix);
        const next=new THREE.Vector3().setFromMatrixPosition(matrix);
        if (top) assert.ok(next.distanceTo(top)<.11,'keep the same grip on separation');
        top=next;
        if (b._cp && Math.hypot(top.x-b.x,top.z-b.z)<.75)
          assert.ok(top.y-.322>b.hM+.06,'raise the rim clear of the taller walker');
        if (i===92) assert.ok(a.soloCanopy && b.wet && !a.passGrip);
      }
      assert.ok(top.y<a.hM+.46,'lower the umbrella again after separation');
      a._cp=b; b._cp=a;
      a._wt=b._wt={a,b,na:a.npc,nb:b.npc,ua:a.npc.uuid,ub:b.npc.uuid};
      b.npc={...b.npc};
      for (let i=132;i<=147;i++) props.props([a,b],true,i/30);
      assert.ok(a.soloCanopy.y<a.hM+.46,'a new person in a reused slot is not the companion');
    }
    // Bag-capable rigs keep the right arm low, even with no visible
    // bag. Someone to the left can still join under the same umbrella.
    for (const item of [{carry:{w:.1}}, {bagHand:true}]) {
      const a={...item,x:0,y:1,z:0,yaw:0,hM:1.66,gaitMode:1,p:.2,_av:1,_cid:'cr:20',npc:{uuid:'a',age:35}};
      const b={x:-.81,y:1,z:0,yaw:0,hM:1.78,gaitMode:1,p:.4,_cid:'cr:100',npc:{uuid:'b',age:32}};
      const w={a,b,na:a.npc,nb:b.npc,ua:'a',ub:'b'};
      a._cp=b; b._cp=a; a._wt=b._wt=w;
      let t=0;
      props.props([],true,t); // already raining on approach
      const step=()=>{
        b.wet=true;
        props.props([a,b],true,t+=1/30);
        assert.equal(umbrella.count,1);
        assert.ok((a.passGrip||a.soloCanopy).x>a.x);
        assert.ok(!a.passGrip?.exchange,'never ask the right hand to help');
      };
      for(let i=0;i<30;i++) step();
      assert.ok(!a.passGrip && b.wet && !w.canopy);
      b.x=.81;
      for(let i=0;i<36;i++) step();
      assert.ok(a.passGrip?.mix===1 && !b.wet && w.canopy.now===t);
      umbrella.getMatrixAt(0,matrix);
      const top=new THREE.Vector3().setFromMatrixPosition(matrix);
      assert.ok(top.y>b.y+b.hM+.32 && Math.hypot(top.x-b.x,top.z-b.z)<.59);
      b.x=-.81;
      for(let i=0;i<36;i++) step();
      assert.ok(!a.passGrip && a.soloCanopy && b.wet);
    }
    // The usual metre between walkers is just outside the reach of
    // one umbrella. They may step closer, never teleport their feet.
    for (const [side,obstacle] of [[-1],[1],[1,{_arc:2}],[-1,{_np:{}}],[1,{vi:0}],[-1,{d:-1}]]) {
      const pts=[0,0,0,20],ch={p:pts};
      const a={x:0,y:5,z:2,hM:1.7,gaitMode:1,p:.2,yaw:0,_cid:'cr:20',npc:{uuid:'a',age:30},
        pts,ch,vi:1,_tv:1,d:1,ln:.45};
      const b={...a,x:side,_cid:'cr:100',npc:{uuid:'b',age:31},...obstacle};
      const w={a,b,na:a.npc,nb:b.npc,ua:'a',ub:'b'};
      a._cp=b; b._cp=a; a._wt=b._wt=w;
      const gap=(r=1,l=.8)=>side*(pavementOffset(r,l,a.ln,a,0,1)-pavementOffset(r,l,b.ln,b,0,1));
      if(!obstacle)assert.equal(gap(),1);
      const all=side>0?[a,b]:[b,a];
      let t=0;
      while(t<2)props.props(all,true,t+=1/30);
      assert.deepEqual([a.x,b.x],[0,side]);
      assert.ok(!a.passGrip && !w.canopy?.since);
      if (obstacle) {
        assert.deepEqual([a._tv,b._tv],[1,1],'leave a detour or a separate route alone');
        continue;
      }
      assert.equal(a._tv,-1,'the first offer refreshes both walking targets');
      assert.equal(b._tv,-1);
      assert.ok(Math.abs(gap()-.8)<1e-6);
      assert.equal(gap(.4,.4)+0,0);
      a._tv=b._tv=1;
      for(let j=0;j<65;j++) {
        const step=side*Math.min(j,10)*.01;
        a.x=step; b.x=side-step;
        props.props(all,true,t+=1/30);
      }
      assert.equal(a.passGrip?.mix,1);
      assert.equal(w.canopy.now,t);
      assert.equal(a._tv,1); assert.equal(b._tv,1);
      assert.ok(Math.abs(gap()-.8)<1e-6);
      b._crossWalk=true;
      assert.equal(gap()+0,0);
      b._crossWalk=false;
      while(t<7)props.props(all,false,t+=1/30);
      assert.equal(gap(),1);
    }
  } finally {
    if (game===undefined) delete globalThis.__game;
    else globalThis.__game=game;
  }
}
// A quiet nod while walking: a small smooth lean that settles back, with the mood kept.
const lean = q => q < .5 ? -q * .14 : (q - .5) * .44;
for (const [stoop, lift] of [[0,0], [.95,0], [0,.6], [0,.98]]) {
  const a = { yaw:1.7, hdY:1.05, gaitMode:1, gesture:'none', nodAt:7 }, base = stepPosture(a, 6.9, stoop, lift);
  let crowd = lean(base), peak = 0;
  for (let f = 0; f <= 40; f++) {
    const q = stepPosture(a, 7 + f / 60, stoop, lift);
    assert.equal(a.pq, base, 'keep the underlying mood');
    assert.ok(q >= 0 && q < 1 && Math.abs(lean(q) - crowd) < .015, 'continuous lean');
    crowd = lean(q); peak = Math.max(peak, a.nodWeight);
  }
  assert.ok(peak > .5 && a.nodWeight === 0, 'the nod shows and settles ' + peak);
}
// The shortest greeting used to begin with a sudden lean. Both people
// return to their own posture before the pause is over, .2 s apart.
for (const hz of [15, 30, 60, 120]) for (const id of [1, 61]) {
  const dt = 1 / hz, group = [0, 1].map(x => ({ hs0: x ? id : 1, x, z: 0, gu: 'centre', pts: [0, 0, 2, 0] }));
  assert.equal(stepNeighborGreeting(group, 21, dt), 1);
  const prev = group.map(a => lean(stepPosture(a, 21, 0, .7))), start = prev.slice(), peaks = [-1, -1];
  for (let i = 1; i <= 2 * hz; i++) {
    stepNeighborGreeting(group, 21 + i * dt, dt);
    for (const p of group) {
      const q = lean(stepPosture(p, 21 + i * dt, 0, .7));
      assert.ok(Math.abs(q - prev[p.x]) < dt, 'ease across the forward and backward lean encodings');
      if (q > .18 && peaks[p.x] < 0) peaks[p.x] = i;
      if (!p.grT) assert.equal(q, start[p.x]);
      prev[p.x] = q;
    }
  }
  assert.ok(peaks[0] > 0 && Math.abs((peaks[1] - peaks[0]) * dt - .2) < dt);
}
console.log('npc-gait ok: 9 crowd rigs at 30/60/120 Hz, umbrella pass, nod');

for (const hz of [30, 60, 120]) {
  const a = { hs0: 413, wt: 8, ph: true, npc: { age: 35 } };
  const cue = (busy = false) => a.gesture = idleCue(a, 1 / hz, busy, false, 13);
  for (let i = 0; i < hz * 5; i++) assert.equal(cue(), 'phone');
  for (let i = 0; i < hz; i++) cue();
  assert.equal(a.gesture, 'none');
  assert.equal(a.wt, 8);
  cue(true);
  assert.notEqual(cue(), 'phone');
  a.xg = 1;
  assert.equal(cue(), 'none');
}
const rest = (data, wet = false) => idleCue({ wt: 7, hs0: 1, ...data }, .02, false, wet, 13);
assert.equal(rest({ ph: true, wt: 1 }), 'none');
assert.equal(rest({ activity: 'park_leisure' }), 'shade');
assert.equal(rest({ activity: 'commute_transit' }), 'watch');
assert.notEqual(rest({ ph: true }, true), 'phone');
assert.notEqual(rest({ ph: true, npc: { age: 8 } }), 'phone');
assert.equal(rest({ sit: true }), 'none');
const arrivals = new Set();
for (let i = 0; i < 32; i++) {
  const a = { hs0: i, wt: 1e9, ph: true };
  assert.equal(idleCue(a, .01, false, false, 13), 'none');
  arrivals.add(a.restIn);
}
assert.ok(arrivals.size > 15);
console.log('[PASS] staggered rest cues, interruptions, weather, daylight and age');

// A listener's laugh tips the head and shoulders back and bounces, then
// returns to the same posture. It never crosses into the stooped range.
{
  const a = { lauAt: 10 }, base = stepPosture(a, 9, 0, .2), qs = [];
  for (let t = 10; t < 11.3; t += 1 / 60) qs.push(stepPosture(a, t, 0, .2));
  assert.ok(Math.max(...qs) < .5 && Math.max(...qs) > base + .1, 'leans back while laughing');
  let turns = 0; for (let i = 2; i < qs.length; i++) if ((qs[i] - qs[i - 1]) * (qs[i - 1] - qs[i - 2]) < 0) turns++;
  assert.ok(turns >= 6, 'shoulders bounce with the laugh');
  assert.equal(stepPosture(a, 11.4, 0, .2), base);
  assert.ok(a.lauW === 0);
}

await import('./crowd-grip.mjs');
