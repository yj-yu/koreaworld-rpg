// 남해 다랑이 논. Four 1 km terrain tiles meet at the centre of the fields.
import assert from 'node:assert/strict';
import * as THREE from '../src/three-ns.js';
import { ChunkCollider } from '../src/streamer.js';
import { createWalking } from '../src/walking.js';
import { createSolids } from '../public/traffic-ext/moving-solids.js';
import { surfaces } from '../public/coast/assemble.js';
import { build, ready, samples } from '../public/coast/darang.js';

const x=81000,z=315000;
const height=(X,Z)=>67+.04*(X-x)-.26*(Z-z)-.07*Math.abs(X-x+Z-z+30);
assert.ok(ready({x,z,height}));
for (const east of [-1,1]) for (const south of [-1,1]) {
  const partial=(X,Z)=>height(X,Z)+(east*(X-x)>0 && south*(Z-z)>0?4:0);
  assert.ok(!ready({x,z,height:partial}));
}
const readers=new Map(samples({x,z}).map(p=>[String(p),height(...p)]));
const {mesh,solids,axis}=build({THREE,x,z,height:(...p)=>readers.get(String(p))});
const g=mesh.geometry, {position,normal}=g.attributes;
assert.ok(mesh.isMesh && !mesh.children.length && mesh.material.vertexColors && !mesh.material.map);
assert.ok(readers.size<=220 && g.index.count/3<=9030 && solids.length<=170);
assert.ok(g.index.array.byteLength+Object.values(g.attributes).reduce((n,t)=>n+t.array.byteLength,0)<455000);
mesh.updateMatrixWorld();
const banks=[0,0];
for(let i=0;i<g.index.count;i+=3) {
  const [a,b,c]=[0,1,2].map(k=>new THREE.Vector3().fromBufferAttribute(position,g.index.getX(i+k)));
  const n=new THREE.Vector3().fromBufferAttribute(normal,g.index.getX(i));
  // Both exposed ends of the fields need a sloping stone base. Only
  // count tall faces, never the narrow lip above the grass.
  const span=Math.max(a.y,b.y,c.y)-Math.min(a.y,b.y,c.y);
  if (span>1.4 && Math.abs(n.x)>.9 && n.y>.03) banks[n.x>0 ? 1 : 0]++;
  const v=b.sub(a).cross(c.sub(a));
  assert.ok(v.length()>1e-5 && v.normalize().dot(n)>.99 && n.y>=0);
}
assert.ok(banks.every(n=>n>100));
const {floors,walls}=surfaces({x,z},solids,axis);
assert.equal(walls.length,0);
const coll=new ChunkCollider(),decks=coll.solids=createSolids(),deck=decks.add(floors);
decks.move(deck,x,0,z,...axis);
const ray=new THREE.Raycaster();
function top(X,Z) {
  ray.ray.origin.set(X,150,Z);
  ray.ray.direction.set(0,-1,0);
  return ray.intersectObject(mesh)[0]?.point.y;
}
let area=0;
for(const {pts,top:high,bottom} of solids) {
  const [[a,A],[b,B],[c,C],[d,D]]=pts;
  assert.ok(a===d && b===c && b>a && D>A && C>B && high>bottom);
  area+=(b-a)*(D+C-A-B)/2;
  const X=(a+b)/2,Z=(A+B+C+D)/4,Y=decks.top(X,Z,Infinity);
  assert.ok(Y>height(X,Z) && Y<=high && bottom<height(X,Z));
  assert.ok(Math.abs(top(X,Z)-Y-.024)<.001);
  // The uphill edge can cross a convex ridge on the terrain diagonal.
  for(const t of [.01,.25,.5,.75,.99]) {
    const U=a+(b-a)*t,V=A+(B-A)*t+.01;
    assert.ok(decks.top(U,V,Infinity)-height(U,V)>.12);
  }
}
assert.ok(area>11000 && area<11600);
// Walk from the two village road ends to the fork, then try to step
// straight through the high retaining wall of a seaward plot.
const st={pos:new THREE.Vector3(),walkPhase:0},person=new THREE.Group();
for(const limb of ['ll','rl','la','ra']) person.userData[limb]=new THREE.Group();
const surface=(X,Z,h,r)=>Math.max(height(X,Z),decks.top(X,Z,h+r));
const {updateWalk}=createWalking([coll,st,{}, {},new Set(),new THREE.Vector3()],
  [height,surface,()=>{},()=>person],{t:[],lsK:[]});
const p=st.pos;
function walk(u,v,blocked=false) {
  const dx=x+u-p.x,dz=z+v-p.z,d=Math.hypot(dx,dz),n=Math.ceil(d/.14);
  const yaw=Math.atan2(dx,dz);
  Object.assign(st,{camYaw:yaw-Math.PI,yaw});
  for(let j=0;j<n;j++) updateWalk(d/(1.4*n),true);
  const miss=Math.hypot(x+u-p.x,z+v-p.z);
  assert.ok(blocked?miss>.4:miss<.005,[u,v,miss].join(','));
}
function start(u,v) {
  p.set(x+u,height(x+u,z+v),z+v);
  Object.assign(st,{onGround:true,vy:0});
}
for (const route of [
  [[-88.7,54.4],[-70,57.5],[-57,59.5],[-44,58],[-29,57],[-19,62],[-9,51],[-5,38],
    [3.6,46.3],[17.5,58.7],[29.4,75.7],[42,88],[54,97]],
  [[-70.2,-52.6],[-68,-50],[-50,-45],[-40,-39.5],[-30,-32.5],[-19.7,-26.9],
    [-8.9,-18],[-3,-10.2],[-4,34],[-5,38]],
]) {
  start(...route[0]);
  for (const q of route.slice(1)) walk(...q);
  for (const q of route.slice(0,-1).reverse()) walk(...q);
}
for(const [u,v] of [[-57,59.5],[-30,-32.5],[-5,38],[42,88]]) {
  assert.ok(Math.abs(top(x+u,z+v)-height(x+u,z+v)-.067)<.001);
  assert.equal(decks.top(x+u,z+v,Infinity),-Infinity);
}
start(45,70);
walk(45,64,true);
decks.remove(deck);
assert.equal(decks.list.length,0);
g.dispose();
mesh.material.dispose();
console.log('Namhae terrace floors, lanes and junction OK');
