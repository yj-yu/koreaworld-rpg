// Game samples in decimetres. The road, terrain tiles and atlas are unchanged.
// Run with node tests/daejeon-expo-porch.mjs, after register-bespoke.mjs.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { joinFarLists } from '../public/lib/far-lists.js';
import { createWalkCamera } from '../public/structs/walk-camera.js';
import { ChunkCollider, sampleTri } from '../src/streamer.js';
import { createWalking } from '../src/walking.js';
import { localLandmarkFiles } from './helpers/landmark-meshes.mjs';
import '../scripts/lib/world-static.mjs';

const id = 'daejeon-expo-tower', mall = 'daejeon-expo-store';
const dry = [
  499,499,498,498,498,497,497,497,
  499,498,498,498,497,497,496,496,
  498,498,497,497,497,496,496,496,
  497,497,497,496,496,496,496,496,
  497,497,496,496,496,496,496,496,
  496,496,496,495,496,496,496,497,
  496,495,495,495,496,496,496,497,
];
const detailed = [
  426,426,430,433,438,442,446,449,
  426,426,430,433,438,442,446,449,
  426,426,429,432,437,441,445,448,
  426,426,429,432,436,440,444,447,
  425,425,428,431,435,439,443,446,
  424,424,423,429,434,437,439,444,
  423,421,423,429,431,434,439,442,
];
const restore = localLandmarkFiles(), local = globalThis.fetch;
const catalog = JSON.parse(readFileSync('public/data/landmarks-meta.json'));
catalog.meta = catalog.meta.filter(m => m.id === id || m.id === mall);
assert.equal(catalog.meta.length, 2);
globalThis.fetch = async f => (f.url ?? f) === 'data/landmarks-meta.json' ? Response.json(catalog) : local(f);
const origin = JSON.parse(readFileSync('public/chunks/manifest.json')).origin;
const cover = new Uint8Array(56);
let grid = Float32Array.from(dry, h => h / 10);
const ground = (x,z) => sampleTri(grid,8,7,35730,132190,10,x,z,cover);
const { createLandmarkManager } = await import('../src/landmarks/index.js');
const coll = new ChunkCollider();
const lm = createLandmarkManager({scene:new THREE.Scene(), coll, origin, heightAt:ground, hasTerrainAt:()=>true});
const e = lm.get(id), doors = [[2.47,19.72], [5.4,20.33], [8.33,19.72]];
const q = (u,v) => [e.x + u,e.z + v];
const floor = (x,z,y=Infinity,step=.46) => Math.max(ground(x,z),lm.platformAt(x,z,y,step));
const noop = () => {}, keys = new Set(['KeyW']), person = new THREE.Group(), pos = new THREE.Vector3();
person.userData = Object.fromEntries(['ra','la','rl','ll'].map(l => [l,new THREE.Group()]));
const state = {pos,camYaw:0,walkPhase:0,yaw:0,onGround:true,vy:0,mode:'walk'};
const { updateWalk } = createWalking([coll,state,{},{},keys,new THREE.Vector3()],
  [ground,floor,noop,()=>person,noop,noop,noop],{t:[],lsK:[]});
let legs=0, peak=0, minGap=Infinity, gap=0, clearance=Infinity, cameras=0;
function walk([u,v],[x,z],run) {
  if (run) keys.add('ShiftLeft'); else keys.delete('ShiftLeft');
  pos.set(e.x+u,floor(...q(u,v)),e.z+v);
  state.onGround=true; state.vy=0; state.camYaw=Math.atan2(x-u,z-v)-Math.PI;
  const duration = Math.hypot(x-u,z-v)/(run?5:1.4);
  for (let t=0;t<duration;t+=.05) {
    const before = pos.y;
    updateWalk(Math.min(duration-t,.05));
    peak=Math.max(peak,Math.abs(pos.y-before));
    assert.ok(state.onGround && peak < .05, 'step at '+[pos.x-e.x,pos.z-e.z,peak]);
  }
  assert.ok(Math.hypot(pos.x-e.x-x,pos.z-e.z-z)<.02, 'blocked '+[u,v,x,z,pos.x-e.x,pos.z-e.z]);
  legs++;
}
try {
  const obj = await new GLTFLoader().loadAsync(e.glb);
  const lod = await joinFarLists(THREE,obj.parser,obj);
  obj.scene.updateMatrixWorld(true);
  const meshes=obj.scene.getObjectsByProperty('isMesh',true);
  assert.equal(meshes.length,1);
  const mesh=meshes[0], near=mesh.geometry.drawRange.count;
  lod(339**2);
  const far=mesh.geometry.drawRange.count;
  assert.ok(far<near && far>0 && near<=3*(3632+6000));
  assert.ok(readFileSync('public/'+e.glb).length<177240+500000);
  lod(338**2);
  assert.equal(mesh.geometry.drawRange.count,near);
  const a=new THREE.Vector3(), b=new THREE.Vector3(), c=new THREE.Vector3();
  const {index,attributes:{position}}=mesh.geometry;
  for (let i=0;i<index.count;i+=3) {
    a.fromBufferAttribute(position,index.getX(i));
    b.fromBufferAttribute(position,index.getX(i+1)).sub(a);
    c.fromBufferAttribute(position,index.getX(i+2)).sub(a);
    assert.ok(b.cross(c).lengthSq()>0,'collapsed triangle '+i/3);
  }
  console.log('triangles',near/3,far/3);
  function hit(x,y,z,dx,dy,dz) {
    const ray=new THREE.Raycaster(new THREE.Vector3(x,y,z),new THREE.Vector3(dx,dy,dz));
    return ray.intersectObject(mesh,false)[0]?.distance??Infinity;
  }
  function frame(x,z,y,pitch,sign) {
    const head=new THREE.Vector3(e.x+x,e.y+y+1.6,e.z+z);
    const eye=head.clone().addScaledVector(new THREE.Vector3(0,Math.sin(pitch),sign*Math.cos(pitch)),7);
    createWalkCamera(coll)(eye,head,1/30);
    const arm=eye.sub(head), distance=arm.length();
    const room=hit(x,y+1.6,z,...arm.normalize().toArray())-distance;
    minGap=Math.min(minGap,room);
    assert.ok(room>.08 && distance>.4, 'camera through the doorway '+[x,z,y,pitch,sign,distance,room]);
    if (sign>0 && pitch<.1) assert.ok(distance>6.99, 'camera clipped in open forecourt');
    else assert.ok(distance<7, 'no boom stop '+[x,z,pitch,sign]);
    cameras++;
  }
  for (const [profile,expected] of [[dry,49.75371],[detailed,43.51622],[dry,49.75371]]) {
    grid=Float32Array.from(profile,h=>h/10);
    await Promise.all([e,lm.get(mall)].map(k=>lm.ensureNear(k)));
    for (let i=0;i<30;i++) lm.update(e);
    assert.ok(e.nearGroup?.visible && Math.abs(e.y-expected)<.002,'ground '+[e.y,expected]);
    for (const [x,z] of doors) {
      walk([x,39],[x,z+.47],false);
      walk([x,z+.47],[x,39],true);
      assert.ok(coll.push({x:e.x+x,z:e.z+z+.22},.35,e.y+.88), 'missing door');
      for (const distance of [0,340]) {
        lod(distance**2);
        for (let v=z+.5;v<38;v+=.37) {
          const p=q(x,v), h=floor(...p)-e.y;
          const npc=Math.max(ground(...p),lm.platformAt(...p,ground(...p),2.55,true));
          assert.ok(Math.abs(npc-e.y-h)<.002 && !coll.push({x:p[0],z:p[1]},.30,npc+.5), 'citizen '+[x,v]);
          const stone=h+.205-hit(x,h+.205,v,0,-1,0);
          gap=Math.max(gap,Math.abs(h-Math.max(ground(...p)-e.y,stone)));
          assert.ok(gap<.012,'surface '+[x,v,h,stone,distance,gap]);
          clearance=Math.min(clearance,.2+hit(x,h+.2,v,0,1,0));
        }
        for (const d of [1.5, .8]) {
          const v=z+d, h=floor(...q(x,v))-e.y;
          for (const angle of [.12,.28,.55,.8]) frame(x,v,h,angle,-1);
          for (const angle of [.08,.8]) frame(x,v,h,angle,1);
        }
      }
    }
    // The first-floor fins are proud of the old footprint. An angled
    // camera between glass and hedge must not put the eye inside them.
    for (const distance of [0,340]) {
      lod(distance**2);
      for (const x of [-21.9,-13.1,15.3,16.4,21.6]) {
        const z=20.51, y=floor(...q(x,z))-e.y;
        for (const angle of [.055,.8]) frame(x,z,y,angle,-1);
      }
      for (const [x,z] of [[-4.6,29.5],[-5,30.2],[-5.7,30.2],[-6.1,31.4],[-8.8,30.1]]) {
        const p=q(x,z), h=floor(...p)-e.y;
        const stone=h+.205-hit(x,h+.205,z,0,-1,0);
        assert.ok(Math.abs(h-Math.max(ground(...p)-e.y,stone))<.012,'west apron '+[x,z,distance]);
      }
    }
    // A southern cut across the west toe must also meet the ground.
    walk([-4.7,27],[-4.7,38],true);
    for (const x of [-14,18]) {
      assert.ok(coll.push({x:e.x+x,z:e.z+23},.3,e.y+.64),'missing planter');
      walk([x,20.55],[x<0?2.47:8.33,20.55],true);
      walk([x,26],[5.4,26],false);
    }
  }
  assert.ok(clearance>3.45 && clearance<3.7,'shade '+clearance);
  console.log('[PASS]',id,{legs,peak,cameras,minGap,gap,clearance});
} finally {
  lm.dispose();
  restore();
}
