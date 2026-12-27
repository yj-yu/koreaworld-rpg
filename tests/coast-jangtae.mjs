// Jangtaesan. Start off the east steps and walk both ways around the tower.
import assert from 'node:assert/strict';
import * as THREE from '../src/three-ns.js';
import { ChunkCollider } from '../src/streamer.js';
import { createWalking } from '../src/walking.js';
import { createSolids } from '../public/traffic-ext/moving-solids.js';
import { surfaces } from '../public/coast/assemble.js';
import { build, samples } from '../public/coast/jangtae.js';

const x=(127.337302-126.978)*88237.38064104556, z=(37.5665-36.217786)*110950;
const height=(X,Z)=>157-.008*(X-x)+.34*(Z-z);
const map=new Map(samples({x,z}).map(p=>[String(p),height(...p)]));
const {mesh,solids,axis}=build({THREE,x,z,height:(...p)=>map.get(String(p))});
const g=mesh.geometry;
assert.ok(mesh.isMesh && !mesh.children.length && !mesh.material.map && mesh.material.vertexColors);
assert.ok(g.index.count/3<=11500 && solids.length<=400 && map.size<=40);
assert.ok(g.index.array.byteLength+Object.values(g.attributes).reduce((n,t)=>n+t.array.byteLength,0)<520000);
for (const {pts,bottom,top} of solids) {
  assert.ok(Number.isFinite(bottom) && Number.isFinite(top) && top>bottom);
  for(let i=0;i<pts.length;i++) {
    const [a,b]=pts[i], [c,d]=pts[(i+1)%pts.length], [e,f]=pts[(i+2)%pts.length];
    assert.ok((c-a)*(f-d)>(d-b)*(e-c));
  }
}
const {floors,walls}=surfaces({x,z},solids,axis);
const coll=new ChunkCollider(), decks=coll.solids=createSolids(), deck=decks.add(floors);
decks.move(deck,x,0,z,...axis);
coll.addExtra(walls);
mesh.updateMatrixWorld();
const ray=new THREE.Raycaster();
function clearance(u,v,y) {
  ray.ray.origin.set(x+u,y+.4,z+v);
  ray.ray.direction.set(0,-1,0);
  const low=ray.intersectObject(mesh)[0]?.point.y; assert.ok(Math.abs(low-y)<.085,[u,v,y,low].join(","));
  ray.ray.direction.set(0,1,0);
  const limit=ray.intersectObject(mesh)[0];
  assert.ok(!limit || limit.point.y-y>2.1);
}
const st={pos:new THREE.Vector3(),walkPhase:0}, person=new THREE.Group();
for(const limb of ['ll','rl','la','ra']) person.userData[limb]=new THREE.Group();
const ground=(X,Z,h,r)=>Math.max(height(X,Z),decks.top(X,Z,h+r));
const {updateWalk}=createWalking([coll,st,{}, {},new Set(),new THREE.Vector3()],
  [height,ground,()=>{},()=>person],{t:[],lsK:[]});
const p=st.pos;
function start(u,v) {
  p.set(x+u,height(x+u,z+v),z+v);
  Object.assign(st,{onGround:true,vy:0});
}
function walk(u,v,blocked=false) {
  const dx=x+u-p.x, dz=z+v-p.z, d=Math.hypot(dx,dz), n=Math.ceil(d/.13);
  const yaw=Math.atan2(dx,dz);
  Object.assign(st,{camYaw:yaw-Math.PI,yaw});
  for(let j=0;j<n;j++) {
    const y=p.y;
    updateWalk(d/(1.4*n),true);
    assert.ok(Math.abs(p.y-y)<.2);
  }
  const miss=Math.hypot(x+u-p.x,z+v-p.z);
  assert.ok(blocked?miss>.55:miss<.005,[u,v,miss].join(','));
}
const ring=Array.from({length:32},(_,i)=>{
  const a=Math.PI*(4-45*(i+1))/180;
  return [6.77*Math.cos(a),6.77*Math.sin(a)];
});
const route=[
  [180.8,-19.08],[174,-15],[167,-11.4],[161,-10.1],[154,-7.5],[147,-2.8],[139,-7.1],
  [131,-6.6],[123,1.3],[115,.8],[107,-4.1],[98,0],[90,-2],[83,-5.5],[77,-2.6],
  [71,.2],[63,-3.3],[54,-4.6],[45,3.9],[34,4.6],[27,-2],[21,-4.9],[7.35,-1],
  [6.33,-.81],...ring,[6.33,-.81],[3,-1],[0,-2.6],[-3,-1],
];
start(183,-20.4);
for(const [u,v] of route) {
  walk(u,v);
  clearance(u,v,p.y);
}
assert.ok(Math.abs(p.y-184)<.001);
walk(-7,-1,true);
walk(-3,-1);
for(const [u,v] of route.slice(0,-1).reverse()) walk(u,v);
walk(183,-20.4);
assert.ok(Math.abs(p.y-height(p.x,p.z))<.001);
// The ground route remains open beneath the elevated spiral.
start(-15.87,-2.52);
walk(-4.97,-3.41);
walk(14.83,-10.62);
assert.ok(Math.abs(p.y-height(p.x,p.z))<.001);
decks.remove(deck);
coll.removeExtra(walls);
assert.equal(coll.extra.length+decks.list.length,0);
g.dispose();
mesh.material.dispose();
console.log('Jangtaesan skywalk and tower OK');
