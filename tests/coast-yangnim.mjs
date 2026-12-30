// The four displays sit on the lane edges. Keep the market route open,
// and the three clock-shop treads at the height of the drawn stone.
import assert from 'node:assert/strict';
import * as THREE from '../src/three-ns.js';
import { ChunkCollider } from '../src/streamer.js';
import { createWalking } from '../src/walking.js';
import { createSolids } from '../public/traffic-ext/moving-solids.js';
import { surfaces } from '../public/coast/assemble.js';
import { build, samples } from '../public/coast/yangnim.js';

const x=-5394.0993,z=269194.1262;
const height=(a,b)=>51+.012*(a-x)+.007*(b-z);
const points=samples({x,z}), readings=new Map(points.map(q=>[String(q),height(...q)]));
const {mesh,solids}=build({THREE,x,z,height:(...q)=>readings.get(String(q))});
const g=mesh.geometry,{position,normal,color}=g.attributes;
assert.ok(mesh.isMesh && !mesh.children.length && mesh.material.vertexColors && !mesh.material.map);
assert.ok(color.normalized && normal.normalized && !g.attributes.uv && !g.groups.length);
assert.ok(readings.size<=5 && g.index.count/3<9800 && solids.length<=20);
assert.ok(position.count*18+g.index.array.byteLength<500000);
for(let i=0;i<g.index.count;i+=3) {
  const [a,b,c]=[0,1,2].map(k=>new THREE.Vector3().fromBufferAttribute(position,g.index.getX(i+k)));
  const n=new THREE.Vector3().fromBufferAttribute(normal,g.index.getX(i));
  const v=b.sub(a).cross(c.sub(a));
  assert.ok(v.length()>1e-5 && v.normalize().dot(n)>.99);
}
const {floors,walls}=surfaces({x,z},solids);
assert.equal(floors.length,5);
const coll=new ChunkCollider(),decks=coll.solids=createSolids(),deck=decks.add(floors);
decks.move(deck,x,0,z,0,1);
coll.addExtra(walls);
mesh.updateMatrixWorld();
const ray=new THREE.Raycaster();
const st={pos:new THREE.Vector3(),walkPhase:0},person=new THREE.Group(),p=st.pos;
for(const limb of ['ll','rl','la','ra'])person.userData[limb]=new THREE.Group();
const surface=(X,Z,h,r)=>Math.max(height(X,Z),decks.top(X,Z,h+r));
const {updateWalk}=createWalking([coll,st,{}, {},new Set(),new THREE.Vector3()],
  [height,surface,()=>{},()=>person],{t:[],lsK:[]});
function start(u,v) {
  p.set(x+u,height(x+u,z+v),z+v);
  Object.assign(st,{onGround:true,vy:0});
}
function walk(u,v,blocked=false) {
  const dx=x+u-p.x,dz=z+v-p.z,d=Math.hypot(dx,dz),n=Math.ceil(d/.105);
  const yaw=Math.atan2(dx,dz);
  Object.assign(st,{camYaw:yaw-Math.PI,yaw});
  for(let i=0;i<n;i++)updateWalk(d/(1.4*n),true);
  const error=Math.hypot(x+u-p.x,z+v-p.z);
  assert.ok(blocked?error>.32:error<.003,[u,v,error].join(','));
}
const via=[[-32,-8],[-27,-7],[-21,-7],[-13,-8],[-6,-8],[-.8,-6.5],[3.4,.69],[8.95,6.54],[10.5,9.6],[11.85,11.76]];
for(const off of [0,.25,-.25]) {
  start(via[0][0],via[0][1]+off);
  for(const [u,v] of via.slice(1))walk(u,v+off);
  for(const [u,v] of via.slice(0,-1).reverse())walk(u,v+off);
}
// A visitor must stop in front of the brick sign, white wall, metal
// figures and clock display. The treads remain open up to the door.
for(const [a,b,c,d] of [[-28,-6,-28,-3.41],[-9,-3,-9.45,-.84],
  [-21,-5,-21,-3],[1,-9,1,-12.2]]) {
  start(a,b);
  walk(c,d,true);
}
const shop=(u,d)=>[-.816+u*Math.cos(.0512)-d*Math.sin(.0512),-12.205+u*Math.sin(.0512)+d*Math.cos(.0512)];
const base=height(...points[4]);
start(...shop(-1.7,2.1));
for(const [u,d,h] of [[-1.7,1.37,.13],[-1.7,1.06,.26],[-1.7,.73,.39],[-1.7,1.06,.26],[-1.7,1.37,.13],[2.45,.747,.445]]) {
  if(u>0)start(...shop(u,1.22));
  walk(...shop(u,d));
  ray.ray.origin.set(p.x,base+1,p.z);
  ray.ray.direction.set(0,-1,0);
  const top=ray.intersectObject(mesh)[0]?.point.y;
  assert.ok(Math.abs(p.y-top)<.001 && Math.abs(p.y-base-h)<.001);
}
coll.removeExtra(walls);
decks.remove(deck);
assert.ok(!decks.list.length && !coll.extra.length);
start(-28,-6);
walk(-28,-3.41);
g.dispose();
mesh.material.dispose();
console.log('Yangnim Penguin Village lane, doorway and displays OK');
