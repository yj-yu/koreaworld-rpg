import assert from 'node:assert/strict';
import * as T from '../src/three-ns.js';
import { createBorder } from '../public/dmz/border.js';
import { ChunkCollider } from '../src/streamer.js';
import { greyHeron, reedVisitor, shallows } from '../public/dmz/heron.js';

// A shallow strike needs a bent neck and planted feet. Test the same
// keyed mesh that is interpolated by the vertex shader.
const build=greyHeron(T);
let frame=build.next(),steps=0;
frame.value.dispose();
while(!frame.done){frame=build.next();steps++;}
const mesh=frame.value,p=mesh.attributes.position,poses=mesh.morphAttributes.position;
assert(steps>=11 && mesh.index.count/3<1900);
assert.equal(poses.length,11);
assert.ok(mesh.index.array.every(i=>i<p.count));
const box=a=>new T.Box3().setFromBufferAttribute(a);
const span=pose=>box(pose).max.z-box(pose).min.z;
for(const a of [p,...poses]){
  assert.equal(a.count,p.count);
  assert(a.array.every(Number.isFinite));
}
assert(box(p).max.y>.78 && box(p).max.y<.9);
assert(box(poses[2]).max.y>.9 && box(poses[2]).max.y<1.03);
let tip=Infinity,toes=0;
for(let i=0;i<p.count;i++){
  if(p.getY(i)<.028){
    toes++;
    for(const a of poses.slice(0,3)){
      assert.equal(a.getX(i),p.getX(i));
      assert.equal(a.getY(i),p.getY(i));
      assert.equal(a.getZ(i),p.getZ(i));
    }
  }
  if(poses[1].getX(i)>.42)tip=Math.min(tip,poses[1].getY(i));
}
assert(toes>8 && tip>=0 && tip<.027,'bill reaches the water');
const flights=poses.slice(3),broad=Math.max(...flights.map(span));
assert(broad>1.7 && broad<1.98);
assert(flights.every(a=>box(a).min.x<-.45 && box(a).max.x<.5),'trailing legs and retracted neck');
mesh.dispose();

const scene=new T.Scene(),site={x:190,z:-140,angle:-12},a=site.angle*Math.PI/180;
const x=site.x+shallows.x*Math.cos(a)-shallows.z*Math.sin(a);
const z=site.z+shallows.x*Math.sin(a)+shallows.z*Math.cos(a);
let loaded=false;
const watch={x:x-9,z},near={x:x-2,z};
const game=globalThis.__game,media=globalThis.matchMedia,settings={matches:false};
try{
  globalThis.matchMedia=()=>settings;
  globalThis.__game={env:{pinnedTod:'noon'},clockH:()=>22,weather:{mode:'clear'}};
  const visit=reedVisitor({scene,THREE:T,terrain:()=>loaded,coverAt:()=>2,heightAt:()=>19},site);
  visit.update(watch,0);
  assert.equal(scene.children.length,0);
  loaded=true;
  visit.update(watch,0);
  assert.equal(scene.children.length,2);
  const water=scene.getObjectByName('DMZ reed pool'),bird=scene.getObjectByName('DMZ grey heron');
  assert(Math.hypot(bird.position.x-x,bird.position.z-z)<.01);
  const preview=bird.geometry;
  let freed=0;
  preview.addEventListener('dispose',()=>freed++);
  for(let i=1;i<20;i++)visit.update(watch,0);
  assert.equal(freed,1);
  assert.notEqual(bird.geometry,preview);
  const shader={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'#include <color_fragment>'};
  water.material.onBeforeCompile(shader);
  visit.update(watch,4.51);
  assert(Math.abs(shader.uniforms.kpPool.value[1]-.454)<.001,'ripple after skipped frame');
  visit.update(watch,4.11);
  assert(bird.morphTargetInfluences[1]>.99,'strike');
  assert(shader.uniforms.kpPool.value[1]<.12,'ripple on contact');
  settings.matches=true;
  visit.update(near,4.13);
  visit.update(near,6.77);
  assert(bird.morphTargetInfluences.every(k=>k===0));
  assert.equal(bird.position.y,19);
  settings.matches=false;
  globalThis.__game.env.pinnedTod='night';
  visit.update(watch,7);
  assert(!bird.visible);
  globalThis.__game.env.pinnedTod='morning';
  visit.update(near,8);
  assert(bird.visible && bird.morphTargetInfluences[2]>.98);
  let last=bird.position.clone();
  for(let j=0;j<230;j++){
    visit.update(near,8+j*.025);
    assert(Math.hypot(last.x-bird.position.x,last.z-bird.position.z)<=6.3*.025+1e-6);
    last.copy(bird.position);
    const w=bird.morphTargetInfluences;
    assert(w.every(k=>k>=0 && k<=1));
    assert(w.reduce((s,v)=>s+v,0)<=1.00001);
  }
  assert(bird.position.y>27);
  visit.update(near,25);
  assert(!bird.visible);
  for(const piece of [bird.geometry,water.geometry,bird.material,water.material])
    piece.addEventListener('dispose',()=>freed++);
  loaded=false;
  visit.update(near,26);
  visit.dispose();
  assert.equal(freed,5);
  assert(!scene.children.length);
} finally {
  if(game===undefined)delete globalThis.__game;else globalThis.__game=game;
  if(media===undefined)delete globalThis.matchMedia;else globalThis.matchMedia=media;
}
// The provider and season may have changed by the time the lazy
// module resolves. Leaving the field must not leave a puddle behind.
const border=createBorder({THREE:T,scene,collider:new ChunkCollider(),loaded:new Map(),
  heightAt:()=>12,terrain:()=>true,coverAt:()=>2,texture:()=>new T.Texture()});
const west={x:-11700,z:-55600,angle:-12,key:'reedGP'},provider={sites:[west]};
const pool=()=>scene.getObjectByName('DMZ reed pool');
border.update(west,provider,'summer',false);
border.update(west,null,'summer',false);
await new Promise(resolve=>setImmediate(resolve));
assert.equal(pool(),undefined);
for(let i=0;i<3;i++)border.update(west,provider,'spring',false);
assert.equal(pool(),undefined);
for(const low of [true,false]) {
  for(let i=0;i<18;i++)border.update(west,provider,'summer',low);
  assert(pool()?.isMesh);
  assert.equal(scene.children.filter(obj=>obj.name==='DMZ grey heron').length,1);
  border.update({x:west.x+130,z:west.z},provider,'summer',low);
  assert.equal(pool(),undefined);
  border.update(west,provider,'summer',low);
  assert(pool()?.isMesh);
  border.update(west,provider,'autumn',low);
  assert.equal(pool(),undefined);
}
border.dispose();
assert(!scene.children.length);
console.log('[PASS] DMZ heron posture, bill contact and ripple, light, reduced motion, flight and disposal');
