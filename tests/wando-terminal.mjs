// Exercise both street doors and the turn round the parking side. The
// quay is an exterior footpath, not an embarkation interaction.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { make as blockYards } from '../public/props/block-yards.js';
import { createWalking } from '../src/walking.js';
import { approach } from './lib/landmark-walk.mjs';
import { checkCameras } from './lib/door-camera.mjs';
import { offlineGround } from './lib/offline-ground.mjs';
import { terracePads } from '../src/korea-stream.js';
import { wandoPad } from '../scripts/lib/wando-terminal.mjs';
import { buildHonamPatch, HONAM_OVERRIDES } from '../scripts/patches/place-honam-landmarks.mjs';

const id = 'ferry-wando-coastal', floor = 5/64;
const glb = readFileSync('public/models/heroes/'+id+'.glb');
const model = JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)));
assert.equal(model.meshes.length,1);
assert.equal(model.meshes[0].primitives.length,1);
assert.equal(model.materials.length,1);
assert.ok(model.nodes[0].extras.everyDevice && model.materials[0].emissiveTexture);
const patch=HONAM_OVERRIDES[id];
const placed=buildHonamPatch([],{[id]:patch});
for(const path of ['public/data/landmarks-meta.json','public/data/landmark-tree-clear.json'])
  assert.ok(placed[path]===readFileSync(path,'utf8'),path+' needs the Wando override');


const frame = [-19190,360490,17,17];
const [x0,z0,nx,nz] = frame;
const pads = JSON.parse(readFileSync('public/data/korea-atlas.json')).cfg.pads;
const [tx,tz,q] = wandoPad();
assert.deepEqual(pads.filter(([a,b,k])=>a===tx && b===tz && k===q),[wandoPad()]);
const source = process.argv[2] ? new Map(JSON.parse(readFileSync(process.argv[2])).points
  .map(([x,z,y,c])=>[x+z*1e6,[y,c]])) : null;
const h = new Float32Array(105**2), cover = new Uint8Array(h.length);
const cell=(i,j)=>((z0-tz*1000+20)/10+j)*105+(x0-tx*1000+20)/10+i;
for (let j=0;j<nz;j++) for (let i=0;i<nx;i++) {
  // No raw DEM in source control. Default to two slopes either side of
  // the building, or pass the in-game 10 m pre-grade sample window.
  const [y,c] = source ? source.get(x0+10*i+(z0+10*j)*1e6) :
    [6-.24*Math.abs(j-8)+.09*(i-8),j===0 ? 3 : 0];
  h[cell(i,j)] = y;
  cover[cell(i,j)] = c;
}
for (const [offset] of wandoPad()[3]) assert.notEqual(cover[q+offset],3,'pad on water');
terracePads(tx,tz,h,cover,new Uint8Array(h.length),pads);
const detail = Array.from({length:nx*nz},(_,i)=>Math.round(10*h[cell(i%nx,Math.floor(i/nx))]));
const offline = await offlineGround(...frame);

const front=([x,z])=>[x,z,.302979,.952997,floor];
const rear=([x,z])=>[x,z,.03634,-.99934,floor];
const doors=[[-8.0068,24.0669],[-3.623,22.6732]].map(front);
const gates=[[26.9046,-26.4842],[18.9099,-26.7749],[10.9152,-27.0656]].map(rear);
const point=([x,z,u,v],out,side=0)=>[x+out*u+side*v,z+out*v-side*u];
const posts=[[-43.4,26.2],[-33,27.6],[-22.6,28.4],[-12.4,28.6],[-4.497,27.516]].map(front);
const ward=[53.4,47.8,42.2,36.6,31,23,15,7,2.6].map(x=>rear([x,-31.62]));
await checkCameras({[id]:{doors:[...doors,...gates],posts:[...posts,...ward],distance:3.3,open:{roof:[1.12]}}});
const {lm,load,walk,probe,ray,citizen,world,coll,e,heightAt,floor:surface} = await approach(id,...frame);

// Approach each bank, release the controls, turn, then leave without moving
// the walker by hand. Repeat with the second surface under the same terminal.
function visit(p, run) {
  const person = new THREE.Group(), keys = new Set(), pos = new THREE.Vector3();
  const st = {pos,camYaw:0,walkPhase:0,yaw:0,onGround:true,vy:0,mode:'walk'};
  person.userData = Object.fromEntries(['ra','la','rl','ll'].map(l=>[l,new THREE.Group()]));
  const noop=()=>{};
  const {updateWalk} = createWalking([coll,st,{},{},keys,new THREE.Vector3()],
    [heightAt,surface,noop,()=>person,noop,noop,noop],{t:[],lsK:[]});
  const outer = world(...point(p,18)), inner = world(...point(p,.72));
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

// Keep the old yard boundary. All points of the street frontage still have
// a buffer under the real placement pass, which limits circles to 60 m.
const origin=JSON.parse(readFileSync('public/chunks/manifest.json')).origin;
const trees=JSON.parse(readFileSync('public/data/landmark-tree-clear.json'));
const circles=blockYards({THREE}).siteEx(trees,origin);
for (const p of [[-44,26],[-12,33],[2,28],[27,5],[42,-15],[32,-31]]) {
  const [x,z]=world(...p);
  assert.ok(circles.some(([a,b,r])=>Math.hypot(a-x,b-z)<r-2),'yard on route '+p);
}

const route=[[-45,24],[-38,24],[-26,24.8],[-17.5,25],[-12.4,26.9],[-8,26],[-3.05,24.48],[2.8,22.65],[17,11.78],[27,4],[39,-7.35],[48,-19.9],[49,-25.6],[49,-29.6],[32,-29.6],[19,-29.6],[5,-29.6]];
for (const grid of [detail,offline,detail]) {
  const stats=load(grid,grid===offline ? 2.6 : 6);
  for (const [x,z] of [...posts,...ward,...doors,...gates]) {
    const [u,v]=world(x,z);
    assert.ok(coll.push({x:u,z:v},.35,e.y+floor+.5),'missing support or glass '+[x,z]);
  }
  for (const item of [...doors,...gates]) {
    const main=doors.includes(item);
    if (main) for (const run of [false,true]) visit(item,run);
    for (const side of [-1,0,1]) for (const run of [false,true]) {
      const start=point(item,main?19:9,side), end=[...point(item,.72,side),floor];
      walk(start,end,run); walk(end,start,run);
    }
    for (const d of [.72,1.15,2,3.3,4.6,6.1,...(main?[9.7,10.15,10.66,11.21]:[])]) {
      const p=point(item,d);
      citizen(...p);
      for (const low of [false,true]) probe(...p,low);
      if (main && d>9.8) {
        const expected=floor+(1/128-floor)*(d-9.8)/1.5;
        assert.ok(Math.abs(surface(...world(...p))-e.y-expected)<.002,'kerb height '+d);
      }
    }
    const [x,z]=point(item,1,.45);
    for (const low of [false,true]) {
      const glass=ray(x,3+floor+1.58,z,-item[2],0,-item[3],low);
      assert.ok(glass>.93 && glass<1.01,'glass setback '+glass);
      const h=.2+ray(x,3+floor+.2,z,0,1,0,low);
      assert.ok(Math.abs(h+floor-(main ? 4 : 3.3))<.008,'canopy '+h);
    }
  }

  // Follow the white colonnade past both door pairs, then the east path.
  // The tip of the covered quay extends beyond the old 58 m cutoff.
  for (const p of [...route,[53,-30.1],[-46.1,27.4]]) {
    citizen(...p);
    assert.ok(Math.abs(surface(...world(...p))-e.y-floor)<.002,'paving '+p);
    for (const low of [false,true]) probe(...p,low);
  }
  for (let i=1;i<route.length;i++) {
    for (const run of [false,true]) {
      walk(route[i-1],route[i],run); walk(route[i],route[i-1],run);
    }
    const [x,z]=route[i-1], [u,v]=route[i], d=Math.hypot(u-x,v-z);
    for (const low of [false,true]) for (const eye of [.43,1.63])
      assert.ok(ray(x,3+floor+eye,z,(u-x)/d,0,(v-z)/d,low)>d,'obstructed route '+i);
  }
  assert.ok(stats.gap<.018 && stats.peak<.105 && stats.clear>2.9,JSON.stringify(stats));
  console.log(id,grid===offline?'offline':'detailed',stats);
}
lm.dispose();
