// The routes on both sides of the music fountain share one ground reference.
// Load the detailed surface, the real offline tile, then switch back.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { make as blockYards } from '../public/props/block-yards.js';
import { createWalking } from '../src/walking.js';
import { approach } from './lib/landmark-walk.mjs';
import { checkCameras } from './lib/door-camera.mjs';
import { offlineGround } from './lib/offline-ground.mjs';
import { terracePads } from '../src/korea-stream.js';
import { gwangjuPad } from '../scripts/lib/gwangju-convention.mjs';
import { buildHonamPatch, HONAM_OVERRIDES } from '../scripts/patches/place-honam-landmarks.mjs';

const id = 'civic-gwangju-convention', floor = 5/64;
const glb = readFileSync('public/models/heroes/'+id+'.glb');
const model = JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)));
assert.equal(model.meshes.length,1);
assert.equal(model.meshes[0].primitives.length,1);
assert.equal(model.materials.length,1);
assert.ok(model.nodes[0].extras.everyDevice && model.materials[0].emissiveTexture);
const patch=HONAM_OVERRIDES[id];
const placed=buildHonamPatch([],{[id]:patch});
for(const path of ['public/data/landmarks-meta.json','public/data/landmark-tree-clear.json'])
  assert.ok(placed[path]===readFileSync(path,'utf8'),path+' needs the Gwangju override');

const frame = [-12220,268450,18,20];
const [x0,z0,nx,nz] = frame;
const pads = JSON.parse(readFileSync('public/data/korea-atlas.json')).cfg.pads;
const [tx,tz,q] = gwangjuPad();
assert.deepEqual(pads.filter(([a,b,k])=>a===tx && b===tz && k===q),[gwangjuPad()]);
// Optional pre-grade in-game grid. The default synthetic fall keeps the
// entrance below, and the south corner above, the unmodified pivot.
const source = process.argv[2] ? new Map(JSON.parse(readFileSync(process.argv[2])).points
  .map(([x,z,y])=>[x+z*1e6,y])) : null;
const h = new Float32Array(105**2);
const cell=(i,j)=>((z0-tz*1000+20)/10+j)*105+(x0-tx*1000+20)/10+i;
for (let j=0;j<nz;j++) for (let i=0;i<nx;i++) {
  h[cell(i,j)] = source ? source.get(x0+10*i+(z0+10*j)*1e6) : 17.9 + Math.sign(i-8)*Math.max(0,j-5)*.05;
}
const empty = new Uint8Array(h.length);
terracePads(tx,tz,h,empty,empty,pads);
const detail = Array.from({length:nx*nz},(_,i)=>Math.round(10*h[cell(i%nx,Math.floor(i/nx))]));
const offline = await offlineGround(...frame);

const outward = ([x,z])=>[x,z,.177561,.984110,floor];
const doors = [[-44.0224,62.9888],[-35.8543,61.5151]].map(outward);
const posts = [[-47.604,66.511],[-39.436,65.037],[-31.268,63.563],[-23.100,62.090]].map(outward);
const point = ([x,z,u,v],out,side=0)=>[x+out*u+side*v,z+out*v-side*u];
const pillars = [[11.07,94.38],[17.59,103.26],[24.11,112.14],[30.17,120.38]]
  .map(([x,z])=>[x,z,-.806,.592,floor+2.375]);
await checkCameras({[id]:{doors,posts:[...posts,...pillars],distance:4.5,open:{roof:[1.12]}}});
const {lm,load,walk,probe,ray,citizen,world,coll,e,heightAt,floor:surface} = await approach(id,...frame);

// Approach each bank, release the controls, turn, then leave without moving
// the walker by hand. Repeat with the second surface under the same hall.
function visit(p, run) {
  const person = new THREE.Group(), keys = new Set(), pos = new THREE.Vector3();
  const st = {pos,camYaw:0,walkPhase:0,yaw:0,onGround:true,vy:0,mode:'walk'};
  person.userData = Object.fromEntries(['ra','la','rl','ll'].map(l=>[l,new THREE.Group()]));
  const noop=()=>{};
  const {updateWalk} = createWalking([coll,st,{},{},keys,new THREE.Vector3()],
    [heightAt,surface,noop,()=>person,noop,noop,noop],{t:[],lsK:[]});
  const outer = world(...point(p,21)), inner = world(...point(p,.72));
  pos.set(outer[0],surface(...outer),outer[1]);
  for (const [x,z] of [inner,outer]) {
    const length = Math.hypot(x-pos.x,z-pos.z), speed = run?5:1.4;
    st.camYaw = Math.atan2(x-pos.x,z-pos.z)-Math.PI;
    keys.add('KeyW');
    if (run) keys.add('ShiftLeft');
    for (let dt=length/speed;dt>0;dt-=1/20) {
      const y=pos.y;
      updateWalk(Math.min(dt,1/20));
      assert.ok(st.onGround && Math.abs(pos.y-y)<.14,'lost footing '+[x,z]);
    }
    keys.clear();
    for (let i=0;i<40;i++) updateWalk(1/20);
    assert.ok(st.onGround && Math.hypot(pos.x-x,pos.z-z)<.015 && Math.abs(pos.y-surface(x,z))<.001,
      'arrival and departure '+[x,z,pos.x,pos.y,pos.z]);
  }
}

// The generic yard pass limits a 143 m clearing to 60 m. Check the real
// capped list at the old parked car and tree centres near the front doors.
const origin = JSON.parse(readFileSync('public/chunks/manifest.json')).origin;
const trees = JSON.parse(readFileSync('public/data/landmark-tree-clear.json'));
const circles = blockYards({THREE}).siteEx(trees,origin);
for (const p of [[-34.36,68.65],[-3.32,104.79],[44.02,98.44],[-75.56,26.8]]) {
  const [x,z] = world(...p);
  assert.ok(circles.some(([a,b,r])=>Math.hypot(a-x,b-z)<r-2),'yard in the arcade '+p);
}

for (const grid of [detail,offline,detail]) {
  const stats = load(grid,grid===offline ? 22.265 : 17.9);
  const blocked = ([x,z],y=floor)=>{
    const [u,v]=world(x,z);
    assert.ok(coll.push({x:u,z:v},.35,e.y+y+.5),'walked through '+[x,z]);
  };
  for (const p of posts) blocked(p);
  for (const door of doors) {
    blocked(point(door,-.3));
    for (const run of [true,false]) visit(door,run);
    for (const side of [-1.6,0,1.6]) for (const run of [false,true]) {
      const start = point(door,21,side), end = [...point(door,.72,side),floor];
      walk(start,end,run); walk(end,start,run);
    }
    for (const d of [.72,1,2.1,4,7,12]) {
      const p = point(door,d);
      citizen(...p);
      for (const reduced of [false,true]) probe(...p,reduced);
    }
    for (const reduced of [false,true]) {
      const [x,z] = point(door,1,.48);
      const hit = ray(x,5+floor+1.68,z,-door[2],0,-door[3],reduced);
      assert.ok(hit>.89 && hit<1.02,'glass setback '+hit);
      const canopy = .2+ray(x,5+floor+.2,z,0,1,0,reduced);
      assert.ok(canopy>3.83 && canopy<3.95,'canopy '+canopy);
    }
  }

  // Walk past both doorways, then underneath the wing to the east exit.
  // The former solid shop used to span this entire route.
  const route = [[-67,94],[-56,86],[-45,76],[-23,77],[-8,73],[19,64],[44,59],[58,58]];
  for (const run of [true,false]) for (let i=1;i<route.length;i++) {
    const [x,z] = route[i-1], [u,v] = route[i], d = Math.hypot(u-x,v-z);
    walk(route[i-1],route[i],run); walk(route[i],route[i-1],run);
    for (const eye of [.5,1.6])
      assert.ok(ray(x,5+eye,z,(u-x)/d,0,(v-z)/d,run)>d,'wall across passage '+i);
  }
  for (const [x,z] of route.slice(1,-1)) {
    citizen(x,z);
    for (const reduced of [false,true]) probe(x,z,reduced);
  }
  blocked([-56.4,74.5]);
  blocked([0,86]);
  blocked([11.07,94.38],floor+2.375);
  // Ascend and descend the whole flight in both walking modes. At each
  // tread centre only the 3 cm inset seat pads may lie above the step.
  for (const fraction of [.14,.43,.84]) {
    const at = t=>[-10.502+23.30244*fraction+13.0375*t,95.648+31.46584*fraction-3.525*t];
    for (const run of [true,false]) {
      const bottom = [...at(-.12),floor], top = [...at(1.18),floor+2.375];
      walk(bottom,top,run); walk(top,bottom,run);
    }
    for (let i=0;i<16;i++) {
      const p = at((i+.5)/16);
      citizen(...p);
      for(const reduced of [false,true]) probe(...p,reduced);
    }
  }
  assert.ok(stats.gap<.034 && stats.peak<.15 && stats.clear>2.6,JSON.stringify(stats));
  console.log(id,grid===offline?'offline':'detailed',stats);
}
lm.dispose();
