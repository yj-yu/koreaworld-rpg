// Seaqurium. 10 m triangles, in decimetres, around the mapped building.
// The same visitor route after an offline start and the detailed tile swap.
import assert from 'node:assert/strict';
import { Vector3, Group } from 'three';
import { createWalking } from '../src/walking.js';
import { createWalkCamera } from '../public/structs/walk-camera.js';
import { approach } from './lib/landmark-walk.mjs';
import { checkCameras } from './lib/door-camera.mjs';
import { readParts } from './lib/packed-surfaces.mjs';

const id = 'aqua-seocheon-mabik';
const overview = [
  41,42,43,44,45,46,47,48,49,50,51,52,53,54,
  41,42,43,44,45,46,47,48,49,50,51,52,53,54,
  41,42,43,44,45,46,47,48,49,50,51,52,53,54,
  41,42,43,44,45,46,47,48,49,50,51,52,53,54,
  42,42,43,44,45,46,47,48,49,51,52,53,54,55,
  42,43,44,45,46,47,48,49,50,51,52,53,54,55,
  42,43,44,45,46,47,48,49,50,51,52,53,54,55,
  42,43,44,45,46,47,48,49,50,51,52,53,54,55,
  42,43,44,45,46,47,48,49,50,51,53,54,55,56,
  42,43,44,45,46,48,49,50,51,52,53,54,55,56,
  43,44,45,46,47,48,49,50,51,52,53,54,55,56,
  43,44,45,46,47,48,49,50,51,52,53,54,55,56,
  43,44,45,46,47,48,49,50,51,52,54,55,56,57,
];
const terrain = [
  65,60,58,54,51,56,59,60,60,60,60,60,60,60,
  65,59,54,51,51,52,56,59,59,59,59,60,60,60,
  65,58,52,50,50,50,52,55,55,55,53,54,55,56,
  66,60,54,52,52,51,50,50,50,50,51,53,54,54,
  69,66,60,58,56,52,50,50,50,50,50,51,52,53,
  74,72,66,62,58,51,50,49,49,49,49,49,49,50,
  81,79,72,66,53,50,49,49,48,48,47,47,47,48,
  69,67,63,57,51,49,48,47,46,46,43,43,45,46,
  66,63,59,54,49,47,46,45,44,43,40,40,43,44,
  61,58,54,50,46,42,40,41,41,40,40,40,42,43,
  59,55,52,48,42,36,36,40,40,40,40,40,40,41,
  58,54,49,45,35,32,33,37,38,39,40,40,40,41,
  58,52,47,40,30,29,30,33,36,38,40,40,40,40,
];

const parts = await readParts(id);
assert.equal(parts.length,1);
assert.ok(parts[0].indices.length/3<=8551 && parts[0].standardCount/3<=2551);

// The circumscribed radius derived from the bounding rectangle grows,
// but no vertex extends past the original mapped 63 m clear circle.
for (const {x,y,z} of parts[0].vertices) assert.ok(Math.hypot(x,z)<63 && y<=27.51);

const {e,site,load,world,walk,floor,heightAt,ray,probe,citizen,lm,coll} =
  await approach(id,-27240,171740,14,13);
const east=(s,n)=>[12+(5*s+12*n)/13,35+(-12*s+5*n)/13];
const plinth=.5, top=6.62;
const point=(s,n,h)=>[...east(s,n),h];
const person=new Group(),pos=new Vector3(),keys=new Set(['KeyW']),noop=()=>{};
const state={pos,camYaw:0,walkPhase:0,yaw:0,onGround:true,vy:0,mode:'walk'};
person.userData=Object.fromEntries(['ra','la','rl','ll'].map(k=>[k,new Group()]));
const {updateWalk}=createWalking([coll,state,{},{},keys,new Vector3()],
  [heightAt,floor,noop,()=>person,noop,noop,noop],{t:[],lsK:[]});

// The same x,z can be on the balcony or in the porch. Start the return
// from the actual ground-floor door, never the highest surface there.
function leave(s,run) {
  const [x,z]=world(...east(s,-1.91)), [u,v]=world(...east(s,4.09));
  pos.set(x,e.y+plinth,z);
  state.vy=0; state.onGround=true; state.camYaw=Math.atan2(u-x,v-z)-Math.PI;
  if (run) keys.add('ShiftLeft'); else keys.delete('ShiftLeft');
  const frames=run?24:90;
  for (let i=0;i<frames;i++) {
    updateWalk(6/(run?5:1.4)/frames);
    assert.ok(state.onGround && Math.abs(pos.y-e.y-plinth)<.002);
  }
  assert.ok(Math.hypot(u-pos.x,v-pos.z)<.01);
}

// A blind step or a gap in the quantized GLB must not hide behind the
// floor above. Cast one short ray from each deck in both index ranges.
function sampleDoor(s,n) {
  const [x,z]=east(s,n);
  const feet=floor(...world(x,z),e.y+plinth,.2)-e.y;
  assert.ok(Math.abs(feet-plinth)<.002);
  for (const low of [true,false]) {
    assert.ok(Math.abs(.21-ray(x,feet+.21,z,0,-1,0,low))<.024);
    assert.ok(ray(x,feet+.21,z,0,1,0,low)>2.9);
    probe(x,z,low);
  }
}

for (const [grid,y] of [[overview,4.72663],[terrain,5.039958]]) {
  const stats=load(grid,y);
  for (const run of [false,true]) {
    for (const s of [33.84,35.71,37.36,39.3]) {
      walk(east(s,18),point(s,-1.91,plinth),run);
      leave(s,run);
    }
    const pair=(a,b)=>{walk(a,b,run); walk(b,a,run);};
    pair(east(36,18),east(36,.48));
    pair(east(3,2.27),east(65,2.27));
    pair(east(-18,2.27),point(3,2.27,plinth));
    for (const dx of [-.49,0,.49]) {
      const foot=point(-1.24+dx,2.27,plinth);
      const a=point(-1.24+dx,-16.23,3.56), b=point(1.24+dx,-16.23,3.56);
      const turn=point(1.24+dx,-2.12,top);
      pair(foot,a); pair(a,b); pair(b,turn);
      pair(turn,point(68,-2.12,top));
    }
    for (const s of [9.12,45.6]) pair(point(s,-2.12,top),point(s,-3.9,top));
  }
  // Ascend the centreline from the natural surface without a curb.
  for (let j=0,last; j<=200; j++) {
    const [x,z]=world(...east(36.5,20.2-.1*j)), h=floor(x,z);
    if (j) assert.ok(Math.abs(last-h)<.0081,'approach step '+[j,last,h]);
    last=h;
  }
  for (const [s,n,h] of [[35.5,-2.33,plinth],[37.5,-2.33,plinth],[9.12,-4.33,top],[45.6,-4.33,top]]) {
    const [u,v]=east(s,n+.9), [x,z]=world(...east(s,n+.17));
    assert.ok(coll.push({x,z},.3,e.y+h+.5),'door contact '+[s,n]);
    for (const low of [true,false]) {
      const at=ray(u,h+1.6,v,-12/13,0,-5/13,low);
      assert.ok(at>.84 && at<1.17,'missing glazing '+[s,n,at]);
    }
  }
  for (const low of [true,false]) {
    for (let j=0;j<18;j++) for (const x of [-1.24,1.24])
      probe(...east(x,-8.5-(j+.5)*.36),low);
    // The handrail must rise with the treads, including the return run.
    for (const n of [-14.42,-11.53,-8.91]) for (const sign of [-1,1]) {
      const [x,z]=east(sign*1.25,n), h=3.56+sign*(n+14.98)*.17/.36;
      const rail=ray(x,h+1.06,z,sign*5/13,0,-sign*12/13,low);
      assert.ok(rail>1 && rail<1.28,'rail profile '+[n,sign,rail]);
    }
    for (let j=1;j<68;j+=2) probe(...east(j,-2.11),low);
    for (let j=-17;j<66;j+=2) probe(...east(j,2.27),low);
    for (let j=1;j<21;j++) probe(...east(36.5,j),low);
  }
  for (const n of [-1.91,-.86,-.33]) {
    sampleDoor(36.5,n);
    citizen(...east(36.5,n));
  }
  for (const n of [.24,2,6,9,13]) citizen(...east(36.5,n));
  for (const sign of [-1,1]) {
    const cam=createWalkCamera(coll);
    for (const s of [11,25.5,36,51,59]) {
      const [x,z]=world(...east(s,-2.12));
      const head=new Vector3(x,e.y+top+1.6,z);
      const dx=sign*5/13, dz=-sign*12/13;
      const eye=head.clone().addScaledVector(new Vector3(dx,0,dz),7);
      cam(eye,head,1/30);
      assert.ok(eye.distanceTo(head)>6.99);
      for (const low of [true,false])
        assert.ok(ray(x-e.x,top+1.6,z-e.z,dx,0,dz,low)>7);
    }
  }
  assert.ok(stats.peak<.18 && stats.clear>3 && stats.gap<.026,JSON.stringify(stats));
  console.log(id,y,stats);
}
lm.dispose();
await checkCameras({[id]:{
  doors:[
    ...[34,35.71,37.36,39.2].map(s=>[...east(s,-2.33),12/13,5/13,plinth]),
    ...[9.12,45.6].map(s=>[...east(s,-4.33),12/13,5/13,top]),
  ],
  posts:[-1.26,-7.18].map(n=>[...east(.88,n),-5/13,12/13,plinth]),
}});
