import assert from 'node:assert/strict';
import * as T from '../src/three-ns.js';
import { waterDeer, meadowVisitor, verge } from '../public/dmz/water-deer.js';
import { createBorder } from '../public/dmz/border.js';
import { ChunkCollider } from '../src/streamer.js';

const animal=waterDeer(T),{mesh,pose}=animal;
const g=mesh.geometry,{position:p,skinIndex:ids,skinWeight:weights}=g.attributes;
const v=new T.Vector3(),soles=new Map();
assert(g.index.count/3<3600);
assert(g.index.array.every(i=>i<p.count));
assert.equal(mesh.skeleton.bones.length,26);
const last=mesh.skeleton.bones.length-1;
for(let i=0;i<p.count;i++){
  assert(Math.abs(weights.getX(i)+weights.getY(i)-1)<.00001);
  assert(ids.getX(i)<=last && ids.getY(i)<=last);
  if(p.getY(i)<.002 && ids.getX(i)!==last)soles.set(ids.getX(i),i);
}
assert.equal(soles.size,4);
function vertex(i) {
  mesh.getVertexPosition(i,v);
  return v;
}
pose(0,-.7,0,0,0);
let back=0,lo=Infinity,hi=-Infinity;
for(let i=0;i<p.count;i++){
  if(ids.getX(i)===last)continue;
  const {x,y}=vertex(i);
  lo=Math.min(x,lo);hi=Math.max(x,hi);
  if(x>.136 && x<.21)back=Math.max(y,back);
}
assert(hi-lo>.86 && hi-lo<1);
assert(back>.46 && back<.58);
// Sweep a feeding arc including the jaw. Only the grass extends below
// the surface and the lowered nose sits among the blades.
let low=1;
for(let i=0;i<=32;i++){
  pose(i/32,-.7,i/32,.54*(1-i/32),0);
  for(let j=0;j<p.count;j++){
    const {x,y,z}=vertex(j);
    assert(Number.isFinite(x+y+z));
    if(ids.getX(j)===last)continue;
    assert(y>-.00001);
    if(x>.35)low=Math.min(low,y);
  }
}
assert(low>.002 && low<.034);

// Walk a full passage. Each joint keeps its bind length. Feet stay in
// one place during stance even when the other legs are in swing.
const prev=new Map(),swings=new Set(),contact=new Set();
const nodes=mesh.skeleton.bones;
let farthest=0;
for(let j=0;j<=520;j++){
  const t=j*.02-.7,run=pose(t,t,0,0,0);
  assert(run>=farthest && run-farthest<.0081);
  farthest=run;
  const grass=vertex(p.count-1).x+run;
  assert(Math.abs(grass-p.getX(p.count-1))<.000001,'rooted grass');
  let onGround=0;
  for(const [hoof,i] of soles){
    for(let k=hoof-3;k<hoof;k++){
      const a=nodes[k],b=nodes[k+1];
      assert(Math.abs(a.position.distanceTo(b.position)-a.anchor.distanceTo(b.anchor))<1e-7);
    }
    const tip=vertex(i);
    assert(tip.y>=-.000001 && tip.y<.1);
    if(tip.y<.000001){
      onGround++;
      const here=tip.x+run;
      if(prev.has(i))assert(Math.abs(here-prev.get(i))<.000001,'sliding hoof');
      prev.set(i,here);
      contact.add(i);
    }else{
      prev.delete(i);
      if(tip.y>.055)swings.add(i);
    }
  }
  assert(onGround>=2);
  if(j===0||j===520)assert.equal(onGround,4);
}
assert.equal(swings.size,4);
assert.equal(contact.size,4);
assert(farthest>3.54 && farthest<3.55);
animal.dispose();

const site={x:24700,z:-86000,y:304,angle:27,name:'Central post',key:'hillGP'};
const a=site.angle*Math.PI/180;
const at=(u,v)=>({x:site.x+Math.cos(a)*u-Math.sin(a)*v,z:site.z+Math.sin(a)*u+Math.cos(a)*v});
const start=at(verge.x,verge.z),distant=at(6,32),close=at(verge.x,verge.z+2);
const scene=new T.Scene(),group=new T.Group(),post=new T.Group();
post.name=site.name;
const find=()=>scene.getObjectByName('DMZ water deer');
let land=true,code=2;
const env={scene,THREE:T,terrain:()=>land,heightAt:()=>303.94,coverAt:()=>code,
  collider:new ChunkCollider(),texture:()=>new T.Texture(),loaded:new Map()};
const oldGame=globalThis.__game,oldMedia=globalThis.matchMedia;
const pref={matches:false},sky={mode:'clear'},light={pinnedTod:'noon'};
try {
  globalThis.matchMedia=()=>pref;
  globalThis.__game={env:light,weather:sky};
  const visit=meadowVisitor(env,site);
  visit.update(distant,0);
  assert(!find());
  group.add(post);
  scene.add(group);
  group.visible=false;
  visit.update(distant,0);
  assert(!find());
  group.visible=true;
  visit.update(distant,0);
  const deer=find();
  assert(deer?.isSkinnedMesh);
  assert.equal(deer.position.y,303.94);
  assert(Math.hypot(deer.position.x-start.x,deer.position.z-start.z)<.001);
  visit.update(distant,2.25);
  const throat=deer.skeleton.bones[2];
  assert(throat.rotation.z<-1.6);
  visit.update(close,2.26);
  visit.update(close,2.81);
  assert(Math.abs(throat.rotation.z)<.01);
  assert(Math.abs(throat.rotation.y)>.34);
  // Cross just behind its tail. A discontinuous bearing must not snap
  // the head to the opposite shoulder on the next rendered frame.
  const rear=at(verge.x+4,verge.z-.4);
  const angle=throat.rotation.y;
  visit.update(rear,2.82);
  visit.update(rear,2.83);
  assert(Math.abs(angle-throat.rotation.y)<.05);
  visit.update(close,4.11);
  const midway=deer.position.clone(),bones=()=>find().skeleton.bones.map(n=>n.matrixWorld.toArray());
  const pause=bones();
  assert(midway.distanceTo({x:start.x,y:deer.position.y,z:start.z})>.1);
  pref.matches=true;
  visit.update(close,5.11);
  assert(deer.position.equals(midway));
  assert.deepEqual(bones(),pause);
  pref.matches=false;
  visit.update(close,5.12);
  assert(deer.position.distanceTo(midway)<.008);
  visit.update(close,10);
  assert(Math.abs(Math.hypot(deer.position.x-start.x,deer.position.z-start.z)-farthest)<.001);
  let released=0;
  for(const item of [deer.geometry,deer.material,deer.material.map])
    item.addEventListener('dispose',()=>released++);
  light.pinnedTod='night';
  visit.update(close,11);
  assert(!find());
  assert.equal(released,3);
  light.pinnedTod='morning';
  pref.matches=true;
  visit.update(close,12);
  const fixed=bones();
  visit.update(close,24);
  assert.deepEqual(bones(),fixed);
  assert.equal(find().position.x,start.x);
  sky.mode='storm';
  visit.update(close,25);
  assert(!find());
  sky.mode='clear';
  code=3;
  visit.update(close,26);
  assert(!find());
  code=2;
  land=false;
  visit.update(close,27);
  assert(!find());
  land=true;
  visit.dispose();
  const border=createBorder(env),owner={sites:[site]};
  border.update(distant,owner,'summer',false);
  border.update(distant,null,'summer',false);
  await new Promise(resolve=>setImmediate(resolve));
  assert(!find());
  for(const season of ['spring','summer','autumn']){
    border.update(distant,owner,season,false);
    assert(find());
    border.update(at(121,0),owner,season,false);
    assert(!find());
    border.update(distant,owner,season,true);
    assert(find());
    border.update(distant,owner,'bare',true);
    assert(!find());
  }
  border.dispose();
}finally{
  if(oldGame===undefined)delete globalThis.__game;else globalThis.__game=oldGame;
  if(oldMedia===undefined)delete globalThis.matchMedia;else globalThis.matchMedia=oldMedia;
}
console.log('[PASS] DMZ water deer, contact, grazing, alert, short walk, reduced motion and seasonal loading');
