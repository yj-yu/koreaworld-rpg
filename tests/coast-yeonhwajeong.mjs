// Deokjin Park. Cross the pond by the stairs and return by the side path.
import assert from 'node:assert/strict';
import * as THREE from '../src/three-ns.js';
import { ChunkCollider } from '../src/streamer.js';
import { createWalking } from '../src/walking.js';
import { createSolids } from '../public/traffic-ext/moving-solids.js';
import { install } from '../public/coast/attach.js';
import { assemble, surfaces } from '../public/coast/assemble.js';
import { build, samples } from '../public/coast/yeonhwajeong.js';

const xz = (lat,lon) => [(lon-126.978)*88237.38064104556,(37.5665-lat)*110950];
const [x,z] = xz(35.84909482,127.12333331);
const a = Math.atan2(19.4,29.4), c = Math.cos(a), s = Math.sin(a);
const at = (u,v) => [x+u*c-v*s,z+u*s+v*c];
// The regional DEM reports the bed, while the separate lake mesh is at 25.4 m.
function height(X,Z) {
  const u=(X-x)*c+(Z-z)*s, v=-(X-x)*s+(Z-z)*c;
  if (v < -96 || v>160) return 26.34+.008*u;
  if (Math.abs(v)<19 && Math.abs(u)<27) return 26.9+.015*u;
  return 24.30;
}
const map = new Map(samples({xz}).map(p=>[String(p),height(...p)]));
const { mesh, solids, axis } = build({THREE,x,z,height:(...p)=>map.get(String(p))});
const g = mesh.geometry;
assert.ok(mesh.isMesh && !mesh.children.length && mesh.material.vertexColors && !mesh.material.map);
assert.ok(g.index.count/3<=11000 && map.size<=24 && solids.length<=220);
assert.ok(g.index.array.byteLength+Object.values(g.attributes).reduce((n,t)=>n+t.array.byteLength,0)<650000);
for (const {pts,bottom,top} of solids) {
  assert.ok(Number.isFinite(bottom) && Number.isFinite(top) && top>bottom);
  for (let j=0;j<pts.length;j++) {
    const [a,b]=pts[j], [p,q]=pts[(j+1)%pts.length], [r,t]=pts[(j+2)%pts.length];
    assert.ok((p-a)*(t-q)>(q-b)*(r-p));
  }
}
const {walls,floors}=surfaces({x,z},solids,axis), coll=new ChunkCollider();
const decks=coll.solids=createSolids(), deck=decks.add(floors);
decks.move(deck,x,0,z,...axis);
coll.addExtra(walls);
mesh.updateMatrixWorld();
const ray=new THREE.Raycaster();
for (const [u,v] of [[24.32,-87],[24.32,-56],[24.32,-47.5],[36,-48],
  [24.32,-19],[24.32,-12.5],[-7,4.5],[-7,15],[24,21.5],[15,39],[7,56],[-11,63],[22.5,128]]) {
  const [X,Z]=at(u,v), y=decks.top(X,Z,Infinity);
  assert.ok(y>26.25);
  for (const dir of [-1,1]) {
    ray.ray.origin.set(X,y+.7,Z);
    ray.ray.direction.set(0,dir,0);
    const hit=ray.intersectObject(mesh)[0];
    if (dir<0) assert.ok(Math.abs(hit.point.y-y)<.002);
    else assert.ok(!hit || hit.point.y-y>2.45);
  }
}

const st={pos:new THREE.Vector3(),walkPhase:0}, person=new THREE.Group();
for(const limb of ['ll','rl','la','ra']) person.userData[limb]=new THREE.Group();
const ground=(x,z,h,r)=>Math.max(height(x,z),decks.top(x,z,h+r));
const {updateWalk}=createWalking([coll,st,{}, {},new Set(),new THREE.Vector3()],
  [height,ground,()=>{},()=>person],{t:[],lsK:[]});
const p=st.pos,[X,Z]=at(1,-101);
p.set(X,height(X,Z),Z);
Object.assign(st,{onGround:true,vy:0});
function walk(u,v,blocked=false) {
  const [X,Z]=at(u,v), dx=X-p.x, dz=Z-p.z, d=Math.hypot(dx,dz);
  const yaw=Math.atan2(dx,dz), n=Math.ceil(d/.1);
  Object.assign(st,{camYaw:yaw-Math.PI,yaw});
  for(let j=0;j<n;j++){
    const y=p.y;
    updateWalk(d/(1.4*n),true);
    assert.ok(p.y-y<.3 && p.y>25.8);
  }
  const miss=Math.hypot(X-p.x,Z-p.z);
  assert.ok(blocked?miss>.68:miss<.005, [u,v,miss].join(','));
}
walk(24.32,-101); walk(24.32,-47.5);
assert.ok(p.y>29.5);
walk(27,-47.5,true); walk(24.32,-47.5); walk(24.32,4.5);
walk(-14,4.5); walk(-7,4.5); walk(-7,16);
assert.ok(Math.abs(p.y-mesh.position.y-.48)<.002);
walk(-7,20,true); walk(-7,4.5); walk(6,4.5); walk(6,-4,true); walk(6,4.5);
for (const pos of [[24,4.5],[24,34.7],[15,34.7],[15,44.2],[7,44.2],[7,63],
  [-11,63],[7,63],[7,109],[22.5,109],[22.5,169],[22.5,109],[7,109],[7,44.2],
  [15,44.2],[15,34.7],[24,34.7],[24,-33],[36,-33],[36,-62],[24.32,-62],[24.32,-101],[34,-101]]) walk(...pos);
assert.ok(Math.abs(p.y-height(p.x,p.z))<.01);
// A late mesh can find someone inside the foundation. The same trip
// below a bridge span must be left alone, as must a visitor in flight.
const site = { id: 'yeonhwajeong', x, z, origin: { lat: 37.5665, lon: 126.978, kx: 88237.38064104556, kz: 110950 } };
const kit = new URL('../src/props/scenery-kit.js', import.meta.url);
const { value } = await assemble(kit, site, [...map.values()]);
for (const [u,v,grounded,offset] of [[7,4,true,0],[-7,4.5,true,.48],[7,4,false,null],[24.32,-45,true,null],[7,64,true,null]]) {
  const [X,Z]=at(u,v), underneath=24.3;
  const st={ pos:new THREE.Vector3(X,underneath,Z), mode:'walk', onGround:grounded };
  const collider = new ChunkCollider(), scene = new THREE.Scene();
  const remove = install(THREE, scene, { st, streamer:{ collider }, heightAt:()=>underneath }, site, value);
  assert.ok(Math.abs(st.pos.y - (offset === null ? underneath : value.y+offset)) < .002);
  remove();
  assert.equal(scene.children.length,0);
  assert.equal(collider.solids.list.length,0);
  assert.equal(collider.extra.length,0);
}

console.log('Yeonhwajeong bridge, bypass, gateways and pavilion OK');
