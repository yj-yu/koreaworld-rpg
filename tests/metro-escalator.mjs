// Every flight between a street exit and its hall is a pair of escalators.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { fareHalls } from '../scripts/lib/metro-halls.mjs';
import { entranceRoute, entrySlope } from '../public/metro/metro-concourse.js';
import { measure } from '../public/metro/metro-rail.js';
import { transferMesh } from '../public/metro/metro-tunnel.js';
import { beltAt, beltSteps, carry, phase, stepUnder, turnBelts, LANE, SPEED } from '../public/metro/metro-escalator.js';

const {abs,hypot}=Math;
const WALK=2.1;
let exits=0, level=0, belts=0, even=0, sample;
for(const hall of fareHalls()) {
  const room=hall.plan();
  for(const mouth of room.mouths) {
    const route=entranceRoute(hall.path,room,mouth), {points}=route, name=hall.s.name+' '+mouth.exit.number;
    exits++;
    if(!entrySlope(mouth.exit)) { level++; assert.equal(route.belts.length,0,name); continue; }
    assert.ok(route.belts.length,name+' has no escalator');
    for(let i=1;i<points.length;i++) {
      const a=points[i-1],b=points[i];
      if(abs(a.y-b.y)>1e-6) assert.ok(b.belt,name+' has a stair');
      if(b.belt) assert.ok(Math.cos(a.yaw-b.yaw)>.999,name+' turns on a belt');
      assert.ok(Number.isFinite(b.y) && abs(b.y-a.y)<.25,name+' jumps in height');
    }
    // One height profile from end to end, never up and down again.
    for(const belt of route.belts) {
      belts++;
      for(let k=1;k<belt.ys.length;k++) assert.ok((belt.ys[k]-belt.ys[k-1])*belt.way>=-1e-9,name);
      if(belt.ys.every((y,k)=>!k || abs(y-belt.ys[k-1])>1e-6)) even++;
    }
    const last=points.at(-1);
    assert.ok(abs(last.y-(room.origin.y-5.1))<1e-6,name+' reaches the hall floor');
    if(!sample && route.belts.length===2) sample=route;
  }
}
console.log('exits',exits,'level',level,'escalators',belts,'with one even slope',even);
assert.ok(exits>3500 && belts>=exits-level && even>belts*.9);

// Nobody has to walk, and even standing is quicker than the stairs were.
const belt=sample.belts[1];
assert.equal(beltAt(sample,belt.from),undefined);
for(const lane of [1,-1]) {
  let d=lane>0?belt.from+.01:belt.to-.01, time=0;
  while(beltAt(sample,d)===belt) { d+=carry(belt,d,lane,1/60); time+=1/60; assert.ok(time<60); }
  assert.ok(abs(time-belt.length/SPEED)<.1);
  assert.ok(time<(belt.to-belt.from)/WALK);
}
// The feet move with the tread they stand on, without sliding or bobbing.
for(const lane of [1,-1]) {
  let d=(belt.from+belt.to)/2;
  phase.value=.3;
  const first=stepUnder(belt,d,lane);
  assert.ok(first<=0 && first>-.25);
  for(let i=0;i<60;i++) { d+=carry(belt,d,lane,1/60); turnBelts(1/60); assert.ok(abs(stepUnder(belt,d,lane)-first)<.01); }
}
// Each step ends exactly where the next one starts, so the loop has no seam.
const treads=new Map();
beltSteps(belt,0,Infinity,(quad,hex,up)=>{
  if(!up || abs(hypot(quad[0].x-quad[1].x,quad[0].z-quad[1].z)-.92)>.001) return;
  if(hypot(quad[0].x-quad[3].x,quad[0].z-quad[3].z)<.1) return;
  const lane=Math.sign((quad[0].x+quad[1].x-2*belt.base.x)*Math.cos(belt.base.yaw)-(quad[0].z+quad[1].z-2*belt.base.z)*Math.sin(belt.base.yaw));
  if(!treads.has(lane)) treads.set(lane,[]);
  treads.get(lane).push(quad);
});
assert.equal(treads.size,2);
for(const list of treads.values()) {
  let joined=0;
  for(const a of list) if(list.some(b=>a.every((p,i)=>hypot(p.x+p.glide[0]-b[i].x,p.y+p.glide[1]-b[i].y,p.z+p.glide[2]-b[i].z)<1e-6))) joined++;
  assert.ok(joined>=list.length-2,'steps joined '+joined+' of '+list.length);
}
const mesh=transferMesh(THREE,sample,null,{uniforms:{}}), {position,glide}=mesh.geometry.attributes;
assert.equal(glide.count,position.count);
assert.ok(position.array.every(Number.isFinite) && glide.array.every(Number.isFinite));
const triangles=mesh.geometry.index.count/3;
console.log('triangles of one passage',triangles);
assert.ok(triangles<12000);
// On a transfer stair the safety strip spans the full tread, including
// the inner edge 45 mm back, even when the walls flare out at a landing.
{
  const route=measure([{x:0,y:0,z:0,yaw:0,half:1.2},
    {x:0,y:.15,z:.3,yaw:0,step:true,half:1.6},
    {x:0,y:.3,z:.6,yaw:0,step:true,half:1.2},
    {x:0,y:.45,z:.825,yaw:0,step:true}]);
  const steps=transferMesh(THREE,route,'#326ad2',{uniforms:{}});
  const {position,section}=steps.geometry.attributes;
  const widths=[];
  for(let i=0;i<section.count;i+=4) {
    if(abs(section.getZ(i)-.009)>1e-6 || section.getY(i)>-1) continue;
    for(let j=0;j<4;j++) {
      assert.ok(abs(section.getY(i+j)-position.getX(i+j))<1e-6);
      widths.push(Math.round(position.getX(i+j)*1000));
    }
  }
  assert.deepEqual(widths,[-1600,1600,1540,-1540,
    -1200,1200,1260,-1260,-1150,1150,1160,-1160]);
  steps.geometry.dispose();
  steps.material.dispose();
}
console.log('PASS escalators at every sloping exit, lanes',-LANE,LANE);
