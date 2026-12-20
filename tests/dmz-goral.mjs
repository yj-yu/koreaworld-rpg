// Only the eastern diorama hosts a goral. The public trail map is
// fictional and the animation does not imply a real sighting.
import assert from 'node:assert/strict';
import * as T from '../src/three-ns.js';
import { forestVisitor, longTailedGoral, shelf } from '../public/dmz/goral.js';

const it=longTailedGoral(T);
let result=it.next(),steps=0;
result.value.dispose();
while(!result.done){result=it.next();steps++;}
assert(steps>=7);
const g=result.value,standing=g.attributes.position,poses=g.morphAttributes.position;
assert(g.index.count/3<3500);
assert(g.index.array.every(i=>i<standing.count));
assert.equal(poses.length,7);
assert.equal(g.morphAttributes.normal.length,poses.length);
for(const a of [...poses,...g.morphAttributes.normal]){
  assert.equal(a.count,standing.count);
  assert(a.array.every(Number.isFinite));
}
const bounds=p=>new T.Box3().setFromBufferAttribute(p);
assert(bounds(standing).max.y>1.04 && bounds(standing).max.y<1.15);
const feet=new Set();
let muzzle=Infinity,withers=0;
for(let i=0;i<standing.count;i++){
  const x=standing.getX(i),y=standing.getY(i),z=standing.getZ(i);
  if(y<.01){
    feet.add(Math.sign(x)*2+Math.sign(z));
    for(const p of poses){
      assert.equal(p.getX(i),x);
      assert.equal(p.getZ(i),z);
      assert.equal(p.getY(i),y);
    }
  }
  // Exclude the mobile neck, which overlaps the shoulder in plan.
  if(x>.15 && x<.24 && Math.abs(z)<.01 && poses.every(p=>p.getY(i)===y)){
    withers=Math.max(withers,y);
  }
  if(poses[3].getX(i)>.5)muzzle=Math.min(muzzle,poses[3].getY(i));
}
assert.equal(feet.size,4);
assert(muzzle>.002 && muzzle<.04,'nose reaches vegetation without entering the rock');
assert(withers>.55 && withers<.80,'published adult shoulder height range');
assert(poses.every(p=>bounds(p).min.y>=0));
assert(bounds(poses[4]).min.z<-.23 && bounds(poses[5]).max.z>.23);
g.dispose();

const scene=new T.Scene(),group=new T.Group(),post=new T.Group();
const site={name:'test exhibit',x:432,z:201,angle:-40,y:205};
post.name=site.name;
const env={scene,THREE:T,terrain:()=>true,coverAt:()=>2};
const visitor=forestVisitor(env);
const yaw=site.angle*Math.PI/180;
const at=(a,b)=>({x:site.x+a*Math.cos(yaw)-b*Math.sin(yaw),z:site.z+a*Math.sin(yaw)+b*Math.cos(yaw)});
const rock=at(shelf.x,shelf.z),trail=at(-7.8,26);
const find=()=>scene.getObjectByName('DMZ long-tailed goral');
visitor.update(trail,site);
assert(!find(),'Do not appear while the rock is loading');
scene.add(group);
group.add(post);
group.visible=false;
visitor.update(trail,site);
assert(!find());
group.visible=true;
for(let i=0;i<12;i++)visitor.update(trail,site,i*.1);
const goat=find();
assert(goat?.morphTargetInfluences);
assert.equal(goat.position.y,site.y+shelf.h);
assert(Math.hypot(goat.position.x-rock.x,goat.position.z-rock.z)<.001);
assert(goat.morphTargetInfluences[3]>.7,'grazes when undisturbed');
const near=at(shelf.x,shelf.z+3);
visitor.update(near,site,1.2);
visitor.update(near,site,1.8);
assert(goat.morphTargetInfluences.slice(0,4).every(x=>x===0),'looks up nearby');
assert(Math.max(...goat.morphTargetInfluences.slice(4,6))>.85,'turns to the visitor');
let disposed=0;
for(const m of [goat.geometry,goat.material,goat.material.map])m.addEventListener('dispose',()=>disposed++);
visitor.update(at(150,12),site);
assert(!find());
assert.equal(disposed,3);
visitor.update(trail,site);
assert(find());
visitor.update(trail,null);
assert(!find());
env.coverAt=()=>3;
visitor.update(trail,site);
assert(!find());
visitor.dispose();
console.log('[PASS] DMZ goral, four planted feet, feeding arc, alert pose and release');
