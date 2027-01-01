// Board from the promenade, turn along the weather deck and come back.
// Both the broad seats and the narrower stern stair use the real walk loop.
import assert from 'node:assert/strict';
import * as THREE from '../src/three-ns.js';
import { ChunkCollider } from '../src/streamer.js';
import { createWalking } from '../src/walking.js';
import { samples } from '../public/coast/oasis.js';
import { assemble } from '../public/coast/assemble.js';
import { install } from '../public/coast/attach.js';

const x = -25584.53, z = 25074.43, yaw = -Math.atan2(65,193), c = Math.cos(yaw), s = Math.sin(yaw);
const at = (u,v) => [x+c*u+s*v, z-s*u+c*v];
const site = {x, z, id:'oasis', origin:{}}, scene = new THREE.Scene();
const person = new THREE.Group(), st = { pos:new THREE.Vector3(),walkPhase:0 };
for (const limb of ['ll','rl','la','ra']) person.userData[limb] = new THREE.Group();
const kit = new URL('../src/props/scenery-kit.js',import.meta.url).href;
for (const slope of [0,.026]) {
  const ground = (u,v) => Math.max(0, 4.46 + slope*((u-x)*c-(v-z)*s) - .55*Math.max(0,(u-x)*s+(v-z)*c+14));
  const {value} = await assemble(kit,site,samples(site).map(p => ground(...p)));
  assert.ok(value.indices.length/3 <= 10500);
  const coll = new ChunkCollider();
  const remove = install(THREE,scene,{st,streamer:{collider:coll},heightAt:ground},site,value);
  const surface = (u,v,h,r) => Math.max(ground(u,v),coll.solids.top(u,v,h+r));
  const {updateWalk} = createWalking([coll,st,{},{},new Set(),new THREE.Vector3()],
    [ground,surface,()=>{},()=>person], {t:[],lsK:[]});
  function walk(a,b,U,V,start) {
    const [X,Z]=at(a,b),[u,v]=at(U,V), d=Math.hypot(u-X,v-Z), yaw=Math.atan2(u-X,v-Z), steps=Math.ceil(d/.067);
    Object.assign(st,{yaw,camYaw:yaw-Math.PI,onGround:true,vy:0});
    const p=st.pos.set(X,start??ground(X,Z),Z);
    for (let i=0;i<steps;i++) {
      const h=p.y;
      updateWalk(d/(1.4*steps),true);
      assert.ok(Math.abs(p.y-h)<.37);
    }
    assert.ok(Math.hypot(p.x-u,p.z-v)<.01);
    return p.y;
  }
  for (const u of [-20,-13,0,11,19]) {
    const y=walk(u,-25,u,-9);
    assert.ok(Math.abs(y-value.y-1.29)<.001);
    walk(u,-9,u,-25,y);
  }
  for (const u of [15.09,15.95,16.89]) {
    const y=walk(u,-25,u,-3.06);
    assert.ok(Math.abs(y-value.y-3.93)<.001);
    walk(u,-3.06,-15,-3.06,y);
    walk(-15,-3.06,u,-3.06,y);
    walk(u,-3.06,u,-25,y);
  }
  remove();
  assert.equal(coll.solids.list.length+coll.extra.length+scene.children.length,0);
}
console.log('Oido OASIS foredeck, return stairs and cleanup passed');
