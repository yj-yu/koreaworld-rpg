// Jeonbuk State office and council next door. Walk each south approach,
// then walk back across the same landing after a simulated terrain swap.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { make as blockYards } from '../public/props/block-yards.js';
import { createWalking } from '../src/walking.js';
import { approach } from './lib/landmark-walk.mjs';
import { checkCameras } from './lib/door-camera.mjs';
import { offlineGround } from './lib/offline-ground.mjs';
import { terracePads } from '../src/korea-stream.js';
import { jeonbukPad } from '../scripts/lib/jeonbuk-entry.mjs';
import { buildHonamPatch, HONAM_OVERRIDES } from '../scripts/patches/place-honam-landmarks.mjs';

const id = 'civic-jeonbuk-office', floor = .75;
const glb = readFileSync('public/models/heroes/'+id+'.glb');
const model = JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)));
assert.equal(model.meshes.length,1);
assert.equal(model.meshes[0].primitives.length,1);
assert.equal(model.materials.length,1);
assert.ok(model.nodes[0].extras.everyDevice && model.materials[0].emissiveTexture);
const patch=HONAM_OVERRIDES[id];
const placed=buildHonamPatch([],{[id]:patch});
for(const path of ['public/data/landmarks-meta.json','public/data/landmark-tree-clear.json'])
  assert.ok(placed[path]===readFileSync(path,'utf8'),path+' needs the Jeonbuk override');

const frame = [11460,193680,24,14];
const [x0,z0,nx,nz] = frame;
const pads = JSON.parse(readFileSync('public/data/korea-atlas.json')).cfg.pads;
const [tx,tz,q] = jeonbukPad();
assert.deepEqual(pads.filter(([a,b,k])=>a===tx && b===tz && k===q),[jeonbukPad()]);
const source = process.argv[2] ? new Map(JSON.parse(readFileSync(process.argv[2])).points
  .map(([x,z,y,c])=>[x+z*1e6,[y,c]])) : null;
const h = new Float32Array(105**2), cover = new Uint8Array(h.length);
const cell=(i,j)=>((z0-tz*1000+20)/10+j)*105+(x0-tx*1000+20)/10+i;
for (let j=0;j<nz;j++) for (let i=0;i<nx;i++) {
  // No raw DEM in source control. Default to two slopes either side of
  // the building, or pass the in-game 10 m pre-grade sample window.
  const [y,c] = source ? source.get(x0+10*i+(z0+10*j)*1e6) :
    [23.1+.2*(j-5)-.09*(i-8),0];
  h[cell(i,j)] = y;
  cover[cell(i,j)] = c;
}
for (const [offset] of jeonbukPad()[3]) assert.notEqual(cover[q+offset],3,'pad on water');
terracePads(tx,tz,h,cover,new Uint8Array(h.length),pads);
const detail = Array.from({length:nx*nz},(_,i)=>Math.round(10*h[cell(i%nx,Math.floor(i/nx))]));
const offline = await offlineGround(...frame);

const point=([x,z],out,side=0)=>[x+side,z+out];
const south=(x,z)=>[x,z,0,1,floor];
const hall=[13.65,21,28.35].map(x=>south(x,26));
const council=[90.25,95.75].map(x=>south(x,34.7));
const frontPiers=[10,17.3,24.7,32].map(x=>south(x,33.6));
const returns=[76.5,82,87.5,98.5,104,109.5].map(x=>south(x,36.85));
returns.push(south(93,35.05));
const doors=[...hall,...council], posts=[...frontPiers,...returns];
await checkCameras({[id]:{doors,posts,distance:3.6,open:{roof:[1.43]}}});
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
  const inner = point(p,.72);
  const path = hall.includes(p) ? [[p[0],46],inner] :
    [[81,45],[81,38.35],[p[0],38.35],inner];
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

// Repeat the 60 m cap used by real block placement. Include the eastern
// entrance and the corners of the council wing on both sides of the podium.
const origin=JSON.parse(readFileSync('public/chunks/manifest.json')).origin;
const trees=JSON.parse(readFileSync('public/data/landmark-tree-clear.json'));
const circles=blockYards({THREE}).siteEx(trees,origin);
for (const [lat,lon,r] of patch.clearings) {
  const dx=(lon-origin.lon)*origin.kx-e.x, dz=(origin.lat-lat)*origin.kz-e.z;
  assert.ok(r<=60 && Math.hypot(dx,dz)+r<=134,'widened tree clearance');
}
for (const p of [[13,30],[21,40],[33,45],[54,45],[72,39],[106,35],[122,22],[122,-20],[93,47],[115,42]]) {
  const [x,z]=world(...p);
  assert.ok(circles.some(([a,b,r])=>Math.hypot(x-a,z-b)<r-2),'yard over entry '+p);
}
for (const grid of [detail,offline,detail]) {
  const stats=load(grid,grid===offline ? 29.6 : 23.1);
  for (const [x,z] of [...posts,...doors]) {
    const [u,v]=world(x,z);
    assert.ok(coll.push({x:u,z:v},.35,e.y+floor+.5),'missing support or glass '+[x,z]);
  }
  for (const [x,z] of [[85.37,40.11],[95,39.46],[103,39.43],[108,39.43]]) {
    const [u,v]=world(x,z);
    assert.ok(coll.push({x:u,z:v},.35,e.y+floor+.5),'unprotected edge '+[x,z]);
  }
  const tread = (x,z,expected)=>{
    citizen(x,z);
    for (const low of [false,true]) probe(x,z,low);
    assert.ok(Math.abs(surface(...world(x,z))-e.y-expected)<.002,'step '+[x,z,expected]);
  };
  for (const door of doors) {
    const [x,z]=door, main=hall.includes(door);
    const count=main?5:4, lip=main?44.4:41.2;
    for (const run of [false,true]) {
      visit(door,run);
      for (const side of [-1,0,1]) {
        const start=[x+side,main?lip+3:38.5], end=[x+side,z+.72,floor];
        walk(start,end,run); walk(end,start,run);
      }
    }
    for(let i=0;i<count;i++) tread(main?x:81,lip-.4*i-.2,floor*(i+1)/count);
    for (const d of [.72,1,1.5,2.2,...(main?[4,6.1,7.57,8.8,11.2,15.9]:[3.4])]) tread(x,z+d,floor);
    for (const low of [false,true]) {
      const glass=ray(x+.49,5+floor+1.58,z+1,0,0,-1,low);
      assert.ok(glass>.94 && glass<1,'glass setback '+glass);
      if (main) {
        const soffit=.2+ray(x,5+floor+.2,z+3.6,0,1,0,low);
        assert.ok(Math.abs(soffit+floor-5.832)<.009,'canopy '+soffit);
      }
    }
  }
  // Side returns and the eastern ramp meet the ground without a step.
  for (const [x,z,dir,count] of [[-43.6,37,1,5],[52,37,-1,5],[75.75,38,1,4]]) {
    for (let i=0;i<count;i++) tread(x+dir*(i*.4+.2),z,floor*(i+1)/count);
    for (const run of [false,true]) {
      const a=[x-dir*2,z], b=[x+dir*3,z,floor];
      walk(a,b,run); walk(b,a,run);
    }
  }
  for (let i=0;i<=9;i++) tread(100.25+i,38.35,floor*(1-i/9));
  // The path from the arcade to the neighbouring chamber must be clear
  // at ankle and eye height, including where the two stair ends meet it.
  for (const x of [-40,-29,-23,-21,-19,-13,-8,1]) tread(x,42,floor);
  const route=[[-40,42],[-21,42],[1,42],[1,31],[42,31],[46,37],[67,37],[68,38.3],[91,38.3],[111,38.3]];
  for(let i=1;i<route.length;i++) {
    const a=route[i-1], b=route[i], dx=b[0]-a[0], dz=b[1]-a[1], length=Math.hypot(dx,dz);
    for (const run of [false,true]) {
      walk(a,b,run); walk(b,a,run);
    }
    for (const low of [false,true]) for (const h of [1.16,2.32])
      assert.ok(ray(a[0],5+h,a[1],dx/length,0,dz/length,low)>length,'obstructed link '+i);
  }
  assert.ok(stats.gap<.018 && stats.peak<.195 && stats.clear>2.8,JSON.stringify(stats));
  console.log(id,grid===offline?'offline':'detailed',stats);
}
lm.dispose();
