// First visit and return from the coach court, after a terrain change.
// Optional argv[2] is a pre-terrace game sample, never a checked-in DEM.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { heroLandmarkExclusion } from '../src/districts.js';
import { pip } from '../src/street-props.js';
import { createWalking } from '../src/walking.js';
import { terracePads } from '../src/korea-stream.js';
import { approach } from './lib/landmark-walk.mjs';
import { checkCameras } from './lib/door-camera.mjs';
import { offlineGround } from './lib/offline-ground.mjs';

const id='terminal-cheongju';
const source=JSON.parse(readFileSync('scripts/regional-landmarks/bespoke/'+id+'.json'));
const glb=readFileSync('public/'+source.meta.glb);
const model=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)));
assert.equal(model.nodes.length,1);
assert.equal(model.meshes[0].primitives.length,1);
assert.equal(model.materials.length,1);
assert.ok(model.materials[0].emissiveTexture && model.nodes[0].extras.everyDevice);
const {standardCount,detailWithin}=model.nodes[0].extras;
const full=model.accessors[model.meshes[0].primitives[0].indices].count;
assert.ok(standardCount>0 && standardCount<full && standardCount/3<=5988 && detailWithin>180);
assert.ok(source.hero.excludeYards);
const meta=JSON.parse(readFileSync('public/data/landmarks-meta.json')).meta.find(m=>m.id===id);
assert.deepEqual(meta,source.meta);
assert.deepEqual(meta.viewColl,meta.coll.map((_,i)=>i));

const frame=[39930,104130,15,13];
const [x0,z0,nx,nz]=frame;
const pads=JSON.parse(readFileSync('public/data/korea-atlas.json')).cfg.pads;
const nodes=source.pads[0].nodes;
assert.deepEqual(nodes[0],[40000,104170]);
const held=process.argv[2] ? new Map(JSON.parse(readFileSync(process.argv[2])).points
  .map(([x,z,h,c])=>[x+z*1e6,[h,c]])) : null;
const detailed=new Map();
const tz=104;
for (const tx of [39,40]) {
  const x1=tx*1000-20,z1=tz*1000-20;
  const idx=(x,z)=>(x-x1)/10+(z-z1)*10.5;
  const q=idx(...nodes[0]);
  const cells=nodes.filter(([x])=>x>=x1 && x<=x1+1040)
    .map(([x,z])=>[idx(x,z)-q,0]);
  const subset=pads.filter(([a,b,k])=>a===tx && b===tz && k===q);
  assert.deepEqual(subset,[[tx,tz,q,cells,0,[],[],null]]);
  const h=new Float32Array(105**2), cover=new Uint8Array(h.length);
  const samples=[];
  for (let i=0;i<nx;i++) for(let j=0;j<nz;j++) {
    const x=x0+10*i,z=z0+10*j;
    if (x<x1 || x>x1+1040) continue;
    const k=idx(x,z);
    const [y,c]=held ? held.get(x+z*1e6) : [51.8+.35*(i-7)+.44*(j-4),0];
    h[k]=y; cover[k]=c;
    samples.push([i+j*nx,k]);
  }
  for (const [k] of cells) assert.notEqual(cover[q+k],3,'water');
  terracePads(tx,tz,h,cover,new Uint8Array(h.length),subset);
  for (const [i,k] of samples) {
    const dm=Math.round(10*h[k]);
    if (detailed.has(i)) assert.equal(detailed.get(i),dm,'seam on row '+i);
    detailed.set(i,dm);
  }
}
const detail=Array.from({length:nx*nz},(_,i)=>detailed.get(i));
const offline=await offlineGround(...frame);

const kerb=.125;
const front=[-6.4,0,6.4].map(x=>[x,34.7,0,1,kerb]);
const side=Array.from({length:6},(_,j)=>[26.7,-3.32+5*j,1,0,kerb]);
const posts=[[-9.18,40.7,0,1,kerb],[8.9,40.7,0,1,kerb],
  ...[-3.2,3.2].map(x=>[x,34.7,0,1,kerb]),
  ...Array.from({length:6},(_,j)=>[26.98,-5.82+5*j,1,0,kerb]),
  [26.34,24.12,1,0,kerb],
  ...[-32,-16,0,16,32].map(z=>[37,z,1,0,0])];
const doors=[...front,...side];
await checkCameras({[id]:{doors,posts,distance:3.6,open:{roof:[1.38]}}});
const {e,coll,load,walk,world,probe,citizen,ray,heightAt,floor:surface}=await approach(id,...frame);
const pin=[0,44.5];
const worldData=JSON.parse(readFileSync('public/data/world-static.json'));
assert.deepEqual(worldData.heroLandmarks.filter(s=>s.id===id),[source.hero]);
const origin=JSON.parse(readFileSync('public/chunks/manifest.json')).origin;
const {poly}=heroLandmarkExclusion(source.hero,
  lon=>(lon-origin.lon)*origin.kx,lat=>(origin.lat-lat)*origin.kz);
// The procedural car park used to cross this route at v=64.59. The strip
// protects the entrance, preserving the parking area on either side.
for (const v of [44.5,60,64.59,68.5]) {
  for(const x of [-3.8,0,3.8]) assert.ok(pip(...world(x,v),poly));
  for(const x of [-4.2,4.2]) assert.ok(!pip(...world(x,v),poly));
}
const route=[[0,68.5],pin,[0,38.6],[15.2,38.6],[29.7,23.6],[29.7,-4.5]];
// One uninterrupted trip from the street. Stop at the front door and
// the arrival bay, then return around the corner without repositioning.
function visit(run) {
  const person = new THREE.Group(), keys = new Set(), pos = new THREE.Vector3();
  const st = {pos,camYaw:0,walkPhase:0,yaw:0,onGround:true,vy:0,mode:'walk'};
  person.userData = Object.fromEntries(['ra','la','rl','ll'].map(l=>[l,new THREE.Group()]));
  const noop=()=>{};
  const {updateWalk} = createWalking([coll,st,{},{},keys,new THREE.Vector3()],
    [heightAt,surface,noop,()=>person,noop,noop,noop],{t:[],lsK:[]});
  const path = [route[0],pin,[0,35.45],...route.slice(2,5),[29.7,21.68],[27.46,21.68]];
  const [start, ...goals] = path.map(p=>world(...p));
  pos.set(start[0],surface(...start),start[1]);
  for (const [x,z] of [...goals,...goals.slice(0,-1).reverse(),start]) {
    const length = Math.hypot(x-pos.x,z-pos.z), speed = run?5:1.4;
    st.camYaw = Math.atan2(x-pos.x,z-pos.z)-Math.PI;
    keys.add('KeyW');
    if (run) keys.add('ShiftLeft');
    for (let dt=length/speed;dt>0;dt-=1/20) {
      const y=pos.y;
      updateWalk(Math.min(dt,1/20));
      assert.ok(st.onGround && Math.abs(pos.y-y)<.195,'lost footing '+[x,z]);
    }
    keys.clear();
    for (let i=0;i<40;i++) updateWalk(1/20);
    assert.ok(st.onGround && Math.hypot(pos.x-x,pos.z-z)<.015 && Math.abs(pos.y-surface(x,z))<.001,
      'arrival and departure '+[x,z,pos.x,pos.y,pos.z]);
  }
}

for (const grid of [offline,detail,offline]) {
  const datum=grid[(104170-z0)/10*nx+(40000-x0)/10]/10;
  const stats=load(grid,datum);
  const [px,pz]=world(...pin);
  assert.equal(coll.hits({x:px,z:pz},.36,null),false,'pedestrian destination');
  for (const run of [false,true]) {
    visit(run);
    for (const path of [route,[...route].reverse()]) {
      for (let i=1;i<path.length;i++) walk(path[i-1],path[i],run);
    }
    for (const [x,z,u,v] of doors) {
      const outer=[x+(u?3:0),z+(v?3.9:0)];
      const inner=[x+u*.73,z+v*.73,kerb];
      walk(outer,inner,run);
      walk(inner,outer,run);
      const [a,b]=world(x,z);
      assert.ok(coll.push({x:a,z:b},.35,e.y+.55),'closed exterior '+[x,z]);
      assert.ok(ray(inner[0],kerb+1.24,inner[1],-u,0,-v)<1.06,'door pane '+[x,z]);
    }
  }
  for (const offset of [-.57,0,.57]) {
    const path=route.slice(3,5).map(([x,z])=>[x+offset,z+offset]);
    walk(path[0],path[1]);
    walk(path[1],path[0],true);
  }
  for (const [x,z] of [...route.slice(2),...doors.map(([x,z,u,v])=>[x+.85*u,z+.85*v]),
      [29.7,17],[23,31],[28,27],[18.42,37.71],[29.28,26.17]]) {
    assert.ok(Math.abs(heightAt(...world(x,z))-e.y)<.003,'approach grade '+[x,z]);
    citizen(x,z);
    for (const low of [true,false]) probe(x,z,low);
  }
  assert.ok(stats.gap<.019 && stats.clear>2.95,JSON.stringify(stats));
  console.log(id,datum,stats);
}
