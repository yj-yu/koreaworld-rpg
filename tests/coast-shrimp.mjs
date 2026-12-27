// Sorae Pier 5. Climb both sides of the lift with the real step and collision rules.
import assert from 'node:assert/strict';
import * as THREE from '../src/three-ns.js';
import { ChunkCollider } from '../src/streamer.js';
import { createWalking } from '../src/walking.js';
import { surfaces } from '../public/coast/assemble.js';
import { createSolids } from '../public/traffic-ext/moving-solids.js';
import { build, samples } from '../public/coast/shrimp.js';

const xz=(a,b)=>[(b-126.978)*88237.38064104556,(37.5665-a)*110950];
const [x,z]=xz(37.3938862015903,126.733752629943);
const yaw=Math.atan2(326.7,287.8), c=Math.cos(yaw), s=Math.sin(yaw);
const at=(u,v)=>[x+c*u+s*v,z-s*u+c*v];
const hill=(X,Z)=>3.7-.083*(X-x)-.051*(Z-z);
const readings=new Map(samples({xz}).map(p=>[String(p),hill(...p)]));
const {mesh,solids}=build({THREE,x,z,height:(...p)=>readings.get(String(p))});
const g=mesh.geometry, base=mesh.position.y;
g.computeBoundingBox();
mesh.updateMatrixWorld();
assert.ok(mesh.isMesh && !mesh.children.length && mesh.material.vertexColors && !g.attributes.uv);
assert.ok(g.index.count/3<=4300 && solids.length<=65 && readings.size<=24);
assert.ok(Math.abs(g.boundingBox.max.y-21)<.01);
for(const {pts,top,bottom} of solids){
  assert.ok(top>bottom);
  for(let i=0;i<pts.length;i++){
    const [a,b]=pts[i], [l,r]=pts[(i+1)%pts.length], [u,v]=pts[(i+2)%pts.length];
    assert.ok((l-a)*(v-b)>(r-b)*(u-a),'convex and positive winding');
  }
}

const coll=new ChunkCollider(), decks=coll.solids=createSolids();
const {walls,floors}=surfaces({x,z},solids), deck=decks.add(floors);
assert.equal(floors[0].top,base);
coll.addExtra(walls);
decks.move(deck,x,0,z,0,1);
const surface=(X,Z,y,r)=>Math.max(hill(X,Z),decks.top(X,Z,y+r));
const ray=new THREE.Raycaster();
for(const u of [-3.395,-1.96,1.96]) for(let i=0;i<15;i++){
  const [X,Z]=at(u,-1.93+4.18*(i+.5)/15);
  const y=base+.19*(u<-3?15-i:16+i);
  ray.ray.origin.set(X,y+.1,Z);
  ray.ray.direction.set(0,-1,0);
  assert.ok(Math.abs(ray.intersectObject(mesh)[0].point.y-y)<.001);
  assert.ok(Math.abs(surface(X,Z,y,.1)-y)<.001);
  ray.ray.direction.set(0,1,0);
  assert.ok((ray.intersectObject(mesh)[0]?.distance??Infinity)>1.9);
}

// Keep the rear landing reachable under the roof, and catch a landing from above.
for (const u of [-3.395,-1.96,1.96]) {
  const [X,Z]=at(u,-2.62);
  const lower=base+2.85, roof=base+5.7;
  assert.ok(Math.abs(surface(X,Z,lower,.2)-lower)<.001);
  ray.ray.origin.set(X,roof+.2,Z);
  ray.ray.direction.set(0,-1,0);
  const hit=ray.intersectObject(mesh)[0].point.y;
  assert.ok(Math.abs(hit-roof)<.001);
  const top=decks.top(X,Z,Infinity);
  assert.ok(Math.abs(top-hit)<.001,`roof ${hit-base}, standing height ${top-base}`);
}

const person=new THREE.Group(), p=new THREE.Vector3(), st={pos:p,onGround:true,walkPhase:0,vy:0};
for(const k of ['la','ra','ll','rl']) person.userData[k]=new THREE.Group();
const {updateWalk}=createWalking([coll,st,{}, {},new Set(),new THREE.Vector3()],
  [hill,surface,()=>{},()=>person],{t:[],lsK:[]});
function go(u,v,blocked=false){
  const [X,Z]=at(u,v), d=Math.hypot(X-p.x,Z-p.z), n=Math.ceil(d/.07);
  st.yaw=Math.atan2(X-p.x,Z-p.z);
  st.camYaw=st.yaw-Math.PI;
  for(let i=0;i<n;i++){
    const y=p.y;
    updateWalk(d/(n*1.4),true);
    assert.ok(Math.abs(p.y-y)<.21);
  }
  const miss=Math.hypot(X-p.x,Z-p.z);
  assert.ok(blocked?miss>.7:miss<.01,'walk to '+[u,v]);
}
const [a,b]=at(0,-18);
p.set(a,hill(a,b),b);
go(0,-6); go(-5.1,-6); go(-5.1,3.5); go(-3.395,3.5); go(-3.395,-2.62);
for(const u of [-1.96,1.96]){
  go(u,-2.62); go(u,3.38); go(0,3.38); go(0,6,true);
  assert.ok(Math.abs(p.y-base-5.7)<.01);
  go(0,3.38); go(u,3.38); go(u,-2.62);
  assert.ok(Math.abs(p.y-base-2.85)<.01);
}
go(-3.395,-2.62); go(-3.395,3.5); go(-5.1,3.5); go(-5.1,-6); go(0,-6); go(0,-18);
assert.ok(Math.abs(p.y-hill(a,b))<.01);
decks.remove(deck);
coll.removeExtra(walls);
assert.equal(decks.top(x,z,Infinity),-Infinity);
g.dispose();
mesh.material.dispose();
console.log('Sorae Shrimp Tower, stairs and lookout passed');
