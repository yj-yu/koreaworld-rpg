// Former railway crossing. The steel deck and both slopes have to be
// walkable in either direction even without the map's old ground strip.
import assert from 'node:assert/strict';
import * as THREE from '../src/three-ns.js';
import { ChunkCollider } from '../src/streamer.js';
import { createWalking } from '../src/walking.js';
import { survey, assemble } from '../public/coast/assemble.js';
import { install } from '../public/coast/attach.js';

const origin = { lat:37.5665, lon:126.978, kx:88237.38064104556, kz:110950 };
const x = (126.7390031-origin.lon)*origin.kx, z = (origin.lat-37.39644615)*origin.kz;
const site = { id:'sorae', x,z,origin };
const kit = new URL('../src/props/scenery-kit.js',import.meta.url).href;
const {points,ready} = await survey(site);
const heightAt = (u,v) => v < z-72 ? 6.2 : v > z+103 ? 2.45 : 0;
assert.ok(points.length<=42 && !ready({x,z,height:()=>0}) && ready({x,z,height:heightAt}));
const {value} = await assemble(kit,site,points.map(p=>heightAt(...p)));
const {indices,pos,normals,colors,walls,floors} = value;
assert.ok(indices.length/3<=8000 && pos.length===normals.length && pos.length===colors.length);
assert.ok(pos.every(Number.isFinite) && walls.length<=75 && floors.length===7);
const scene = new THREE.Scene(), coll = new ChunkCollider(), P = new THREE.Vector3();
const st = {mode:'walk',pos:P,walkPhase:0}, g = {streamer:{collider:coll},heightAt,st};
const release = install(THREE,scene,g,site,value);
assert.equal(scene.children.length,1);
const mesh=scene.children[0], ray=new THREE.Raycaster(), person=new THREE.Group();
mesh.updateMatrixWorld();
for (const limb of ['la','ra','ll','rl']) person.userData[limb]=new THREE.Group();
const surface=(u,v,h,r)=>Math.max(heightAt(u,v),coll.solids.top(u,v,h+r));
const {updateWalk}=createWalking([coll,st,{},{},new Set(),new THREE.Vector3()],
  [heightAt,surface,()=>{},()=>person],{t:[],lsK:[]});

// Positions on the mapped centre line and its two changes of bearing.
const path=[[-21123.15,18777.97],[-21113.838,18801.021],[-21063.083,18933.928],[-21036.23,18990.93]];
for (const route of [path,path.slice().reverse()]) {
  const [u,v]=route[0];
  P.set(u,heightAt(u,v),v);
  Object.assign(st,{onGround:true,vy:0});
  for(const [X,Z] of route.slice(1)){
    const d=Math.hypot(X-P.x,Z-P.z), n=Math.ceil(d/.07);
    st.camYaw=Math.atan2(X-P.x,Z-P.z)-Math.PI;
    for(let j=0;j<n;j++){
      const y=P.y;
      updateWalk(d/(1.4*n),true);
      assert.ok(Math.abs(P.y-y)<.2 && st.onGround,'continuous deck');
      if (j%73===35) {
        ray.ray.origin.copy(P).y+=1;
        ray.ray.direction.set(0,-1,0);
        const hit=ray.intersectObject(mesh)[0];
        assert.ok(hit && Math.abs(hit.point.y-P.y)<.03,'paving underfoot');
      }
    }
    assert.ok(Math.hypot(X-P.x,Z-P.z)<.01,'no sideways push');
  }
}
const [dx,dz]=value.axis;
assert.ok(coll.solids.top(x,z,8)>6 && coll.solids.top(x,z,3)===-Infinity);
const passage={x:x+dx*91-dz*(-1.5),z:z+dz*91+dx*(-1.5)};
assert.equal(coll.push(passage,.35,3),null,'open space under the southern incline');
release();
release();
assert.equal(scene.children.length+coll.extra.length+coll.solids.list.length,0);
console.log('Sorae deck, glass, landings, underpass and disposal passed');
