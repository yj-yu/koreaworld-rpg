import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { make as blockYards } from '../public/props/block-yards.js';
import { createWalking } from '../src/walking.js';
import { approach } from './lib/landmark-walk.mjs';
import { checkCameras } from './lib/door-camera.mjs';
import { offlineGround } from './lib/offline-ground.mjs';
import { terracePads } from '../src/korea-stream.js';
import { yeosuPad } from '../scripts/lib/yeosu-terminal.mjs';
import { buildHonamPatch, HONAM_OVERRIDES } from '../scripts/patches/place-honam-landmarks.mjs';

const id = 'terminal-yeosu', floor = 1.95;
const glb = readFileSync('public/models/heroes/'+id+'.glb');
const model = JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)));
assert.equal(model.meshes.length,1);
assert.equal(model.meshes[0].primitives.length,1);
assert.equal(model.materials.length,1);
const prim=model.meshes[0].primitives[0];
assert.ok(model.accessors[prim.indices].count/3<=11576 && glb.length<=640484);
assert.ok(model.nodes[0].extras.standardCount>0 && model.nodes[0].extras.standardCount<model.accessors[prim.indices].count);
assert.ok(model.nodes[0].extras.everyDevice && model.materials[0].emissiveTexture);
const patch=HONAM_OVERRIDES[id];
const placed=buildHonamPatch([],{[id]:patch});
for(const path of ['public/data/landmarks-meta.json','public/data/landmark-tree-clear.json'])
  assert.ok(placed[path]===readFileSync(path,'utf8'),path+' needs the Yeosu override');


const frame = [65130,311510,17,17];
const [x0,z0,nx,nz] = frame;
const pads = JSON.parse(readFileSync('public/data/korea-atlas.json')).cfg.pads;
const [tx,tz,q] = yeosuPad();
assert.deepEqual(pads.filter(([a,b,k])=>a===tx && b===tz && k===q),[yeosuPad()]);
const source = process.argv[2] ? new Map(JSON.parse(readFileSync(process.argv[2])).points
  .map(([x,z,y,c])=>[x+z*1e6,[y,c]])) : null;
const h = new Float32Array(105**2), cover = new Uint8Array(h.length);
const cell=(i,j)=>((z0-tz*1000+20)/10+j)*105+(x0-tx*1000+20)/10+i;
for (let j=0;j<nz;j++) for (let i=0;i<nx;i++) {
  // No raw DEM in source control. Default to two slopes either side of
  // the building, or pass the in-game 10 m pre-grade sample window.
  const [y,c] = source ? source.get(x0+10*i+(z0+10*j)*1e6) :
    [32.8+.08*(j-7)+.38*Math.max(0,7-i)-.09*Math.max(0,i-7),0];
  h[cell(i,j)] = y;
  cover[cell(i,j)] = c;
}
for (const [offset] of yeosuPad()[3]) assert.notEqual(cover[q+offset],3,'pad on water');
terracePads(tx,tz,h,cover,new Uint8Array(h.length),pads);
const detail = Array.from({length:nx*nz},(_,i)=>Math.round(10*h[cell(i%nx,Math.floor(i/nx))]));
const offline = await offlineGround(...frame);


const doors=[-9.32,-7.08,19.97,22.03].map(x=>[x,9.26,0,1,floor]);
// An approach normal to the post at x=15.5 would put the eye inside a
// parked coach. Follow the gaps between their noses instead.
const posts=[[-.1,0],[5.1,0],[10.3,0],[15.5,.58],[20.7,.09],[25.9,-.35],[31.1,-.75],[36.3,0]]
  .map(([x,u])=>[x,-12.6,u,-Math.sqrt(1-u*u),1.8]);
await checkCameras({[id]:{doors,posts,distance:2.24,open:{roof:[1.18]}}});
const {lm,load,walk,probe,ray,citizen,world,coll,e,heightAt,floor:surface} = await approach(id,...frame);

const origin=JSON.parse(readFileSync('public/chunks/manifest.json')).origin;
const trees=JSON.parse(readFileSync('public/data/landmark-tree-clear.json'));
const circles=blockYards({THREE}).siteEx(trees,origin);
assert.equal(patch.treeClear,30);
assert.deepEqual(patch.clearings.map(p=>p[2]),[15,15,10,10]);
for (const p of [[-36,12],[31,11],[0,12],[33,-22],[-12,-45]]) {
  const [x,z]=world(...p);
  assert.ok(circles.some(([a,b,r])=>Math.hypot(a-x,b-z)<r-2),'yard on route '+p);
}

// Turn, wait and descend again in one run without resetting the position.
function visit(route,run) {
  const person = new THREE.Group(), keys = new Set(), pos = new THREE.Vector3();
  const st = {pos,camYaw:0,walkPhase:0,yaw:0,onGround:true,vy:0,mode:'walk'};
  person.userData = Object.fromEntries(['ra','la','rl','ll'].map(l=>[l,new THREE.Group()]));
  const noop=()=>{};
  const {updateWalk} = createWalking([coll,st,{},{},keys,new THREE.Vector3()],
    [heightAt,surface,noop,()=>person,noop,noop,noop],{t:[],lsK:[]});
  const path=route.map(p=>world(...p));
  const [start]=path;
  pos.set(start[0],surface(...start),start[1]);
  for(const [x,z] of path.slice(1).concat(path.slice(0,-1).reverse())) {
    const length = Math.hypot(x-pos.x,z-pos.z), speed = run?5:1.4;
    st.camYaw = Math.atan2(x-pos.x,z-pos.z)-Math.PI;
    keys.add('KeyW');
    if (run) keys.add('ShiftLeft');
    for (let dt=length/speed;dt>0;dt-=1/20) {
      const y=pos.y;
      updateWalk(Math.min(dt,1/20));
      assert.ok(st.onGround && Math.abs(pos.y-y)<.185,'lost footing '+[x,z]);
    }
    keys.clear();
    for (let i=0;i<40;i++) updateWalk(1/20);
    assert.ok(st.onGround && Math.hypot(pos.x-x,pos.z-z)<.015 && Math.abs(pos.y-surface(x,z))<.001,
      'arrival and departure '+[x,z,pos.x,pos.y,pos.z]);
  }
}


// All four paths start on bare pavement. Approach both ends of each step
// bank, the two pairs of doors and the yard from three pedestrian lines.
const routes=[
  [-36,-9.32], [2,-7.08], [10.9,19.97], [31,22.03]
];
for (const grid of [detail,offline,detail]) {
  const stats=load(grid,grid[8*nx+8]/10);
  for (const [outside,door] of routes) {
    for (const run of [false,true]) for (const v of [10.32,10.96,11.55]) {
      const path=[[outside,17],[outside,v],[door,v,floor],[door,9.97,floor]];
      if (v===10.96) visit(path,run);
      for(let i=1;i<path.length;i++) {
        walk(path[i-1],path[i],run);
        walk(path[i],path[i-1],run);
      }
    }
    const inspect=u=>{
      citizen(u,10.96);
      for (const low of [true,false]) probe(u,10.96,low);
    };
    if (outside<0) {
      for(let i=0;i<=104;i++) inspect(-35+24*i/104);
    } else {
      // Compare each side of every riser to the packed GLB. A ray on the
      // vertical face itself can legitimately hit either height.
      const [base,sign,count]=outside===2?[-4.6,1,15]:outside<20?[18,-1,17]:[24,1,16];
      for(let i=0;i<count;i++) for(const offset of [.016,.17,.324])
        inspect(base+sign*(i*.34+offset));
    }
    for (const low of [true,false]) {
      const h=1+floor;
      const glass=ray(door,h+1.57,10.3,0,0,-1,low);
      assert.ok(glass>.92 && glass<1.25,'door face '+glass);
      const beam=ray(door,h+.45,10.74,0,1,0,low);
      assert.ok(beam>2.68 && beam<2.81,'canopy height '+beam);
    }
    const [x,z]=world(door,9.27);
    assert.ok(coll.push({x,z},.32,e.y+floor+.5),'closed exterior '+door);
  }
  for (const x of [8.25,12.6,16.66,21.29,25.21,29.56,34.5]) {
    for (const run of [false,true]) {
      walk([x,-24],[x,-11.2,floor],run);
      walk([x,-11.2,floor],[x,-24],run);
    }
    citizen(x,-11.2);
    for (const low of [true,false]) probe(x,-11.2,low);
  }
  for (const [a,b,c,d] of patch.meta.coll.slice(6,15)) {
    for (const x of [a,b]) for(const z of [(c+d)/2-3.4,(c+d)/2+3.5])
      assert.ok(Math.abs(heightAt(...world(x,z))-e.y-1.8)<.002,'coach tyre '+[x,z]);
  }
  console.log(id,grid===offline?'offline':'detailed',e.y,stats);
  assert.ok(stats.gap<.022 && stats.peak<.17 && stats.clear>2.9,JSON.stringify(stats));
}
lm.dispose();
