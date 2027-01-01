// 성긴 지형에서 북쪽 난간 뒤로 떨어지거나 데크 밑으로 걸어 들어가지 않아야 한다.
import assert from 'node:assert/strict';
import * as THREE from '../src/three-ns.js';
import { ChunkCollider } from '../src/streamer.js';
import { createWalking } from '../src/walking.js';
import { createSolids } from '../public/traffic-ext/moving-solids.js';
import { surfaces } from '../public/coast/assemble.js';
import { build, samples } from '../public/coast/oido.js';

const x=-25635.6062, z=24505.5265, yaw=-Math.atan2(75.6,257.8), c=Math.cos(yaw), s=Math.sin(yaw);
const at=(u,v)=>[x+c*u+s*v,z-s*u+c*v];
for (const steep of [true,false]) {
  // 북단의 빠른 지형에서는 바다 높이에서 육지 높이 2m까지 약 10m에 걸쳐 오른다.
  const ground=(X,Z)=>steep ? Math.max(0,Math.min(2,1.385+.192*(c*(X-x)-s*(Z-z)))) : 2;
  const readings=new Map(samples({xz:()=>[x,z]}).map(p=>[String(p),ground(...p)]));
  const {mesh,solids}=build({THREE,x,z,height:(...p)=>readings.get(String(p))});
  mesh.updateMatrixWorld();
  const point=(u,h,v)=>new THREE.Vector3(c*u+s*v,h,-s*u+c*v).add(mesh.position);
  const eye=point(3.55,1.65,3), aim=point(2.644,12.93,0);
  const hit=new THREE.Raycaster(eye,aim.sub(eye).normalize()).intersectObject(mesh)[0];
  assert.ok(hit && hit.point.y-mesh.position.y<13.4, '탑신과 전망대 받침 사이 틈');
  const {walls,floors}=surfaces({x,z},solids);
  const coll=new ChunkCollider(), decks=coll.solids=createSolids(), deck=decks.add(floors);
  coll.addExtra(walls);
  decks.move(deck,x,0,z,0,1);
  const surface=(X,Z,Y,d)=>Math.max(ground(X,Z),decks.top(X,Z,Y+d));
  const person=new THREE.Group(), p=new THREE.Vector3(), st={pos:p,walkPhase:0};
  for (const limb of ['ll','rl','la','ra']) person.userData[limb]=new THREE.Group();
  const {updateWalk}=createWalking([coll,st,{},{},new Set(),new THREE.Vector3()],
    [ground,surface,()=>{},()=>person],{t:[],lsK:[]});
  for (const u of [-7,-2,0,2.5,13]) for (const dir of [-1,1]) {
    const [X,Z]=at(u,-9-2*dir), [U,V]=at(u,-9+2*dir);
    const yaw=Math.atan2(U-X,V-Z), guarded=steep && u<2;
    p.set(X,dir<0 ? mesh.position.y : ground(X,Z),Z);
    Object.assign(st,{yaw,camYaw:yaw-Math.PI,vy:0,onGround:true});
    for (let i=0;i<64;i++) {
      const y=p.y;
      updateWalk(4/(64*1.4),true);
      assert.ok(Math.abs(p.y-y)<.35);
    }
    const miss=Math.hypot(p.x-U,p.z-V);
    assert.ok(guarded ? miss>2 : miss<.01);
    assert.ok(Math.abs(p.y-((dir<0)===guarded ? mesh.position.y : ground(p.x,p.z)))<.01);
  }
  decks.remove(deck);
  coll.removeExtra(walls);
  mesh.geometry.dispose();
  mesh.material.dispose();
}
console.log('Oido north edge and landward paths passed');
