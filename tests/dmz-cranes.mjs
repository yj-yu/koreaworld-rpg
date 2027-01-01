import assert from 'node:assert/strict';
import * as T from '../src/three-ns.js';
import { plumage, winterVisitors } from '../public/dmz/cranes.js';

for(const grey of [false,true]) {
  const poses=plumage(T,grey);
  let data=poses.next(),steps=0;
  assert(data.value.isBufferGeometry);
  data.value.dispose();
  while(!data.done) { steps++; data=poses.next(); }
  assert(steps>=10,'cold construction splits across streaming ticks');
  const geo=data.value;
  const {position:body}=geo.attributes;
  const keys=geo.morphAttributes.position;
  assert.equal(keys.length,10);
  assert(geo.index.count/3<1700);
  for(const p of [body,...keys]) {
    assert.equal(p.count,body.count);
    assert(p.array.every(Number.isFinite));
  }
  const bounds=p=>new T.Box3().setFromBufferAttribute(p);
  const height=bounds(body).max.y;
  assert(Math.abs(height-(grey?1.30:1.58))<.015,'ICF adult height');
  let bill=10;
  const feeding=keys[1];
  for(let i=0;i<feeding.count;i++) if(feeding.getX(i)>.3)bill=Math.min(bill,feeding.getY(i));
  assert(bill>=0 && bill<.012,'bill reaches the field');
  const flight=keys.slice(2).map(bounds);
  assert(flight.every(b=>b.min.x<-.74 && b.max.x>1.05),'outstretched neck and trailing feet');
  const span=Math.max(...flight.map(b=>b.max.z-b.min.z));
  assert(span>1.8 && span<2.65);
  assert(Math.max(...flight.map(b=>b.max.y))>1.46);
  assert(Math.min(...flight.map(b=>b.min.y))<.3);
  geo.dispose();
}

const scene=new T.Scene(),owner={},soil={};
const env={THREE:T,scene,heightAt:()=>19,terrain:()=>soil,coverAt:()=>2};
const birds=winterVisitors(env,()=>true);
function land(pos,north) {
  for(let j=0;j<17;j++) birds.update(pos,north,[],j*.16);
}
const west={x:-11700,z:-55573};
land(west,null);
assert.equal(scene.children.length,0,'the northern exhibit needs its provider');
birds.update(west,owner,[],0);
assert.equal(scene.children.length,2,'first streaming tick draws both birds');
let previewFreed=false;
const preview=scene.children[0].geometry;
preview.addEventListener('dispose',()=>{previewFreed=true;});
assert.equal(scene.children[0].position.y,19);
land(west,owner);
assert(previewFreed);
const [a,b]=scene.children;
assert.equal(scene.children.length,2);
assert.equal(a.name,'DMZ red-crowned crane');
assert.equal(a.geometry,b.geometry);
assert.equal(a.material,b.material);
assert.equal(a.position.y,19);
const close={x:-11696,z:-55579};
birds.update(close,owner,[],3);
birds.update(close,owner,[],3.71);
assert(a.position.y>b.position.y,'the birds leave in succession');
for(let t=3.72;t<9;t+=.033) {
  birds.update(close,owner,[],t);
  for(const obj of [a,b]) {
    const weights=obj.morphTargetInfluences;
    assert(weights.every(w=>w>=0 && w<=1));
    assert(weights.reduce((s,w)=>s+w,0)<=1.00001);
    assert(obj.position.y>=19);
  }
}
assert(a.position.y>26 && b.position.y>26);
birds.update(close,owner,[],26);
assert(!a.visible && !b.visible);
land({x:24690,z:-85969},owner);
assert.equal(scene.children.length,2);
assert.equal(scene.children[0].name,'DMZ white-naped crane');
let freed=0;
for(const m of [a.geometry,b.material,scene.children[0].geometry])m.addEventListener('dispose',()=>freed++);
birds.dispose();
assert.equal(freed,3);
assert(!scene.children.length);
env.coverAt=()=>3;
land(west,owner);
assert(!scene.children.length);
console.log('[PASS] DMZ crane anatomy, pecking, wing arc, paired takeoff, visibility and disposal');
