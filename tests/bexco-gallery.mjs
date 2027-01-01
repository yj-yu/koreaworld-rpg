// node tests/bexco-gallery.mjs [detailed-terrain.json]
// The fallback terrain comes from the shipped tiles in both modes.
// Exhibition Center 1, west side. The approach follows a curve across two
// terrain tiles. Probe the shipped split mesh and the actual walking camera.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Group, Vector3 } from 'three';
import { createWalking } from '../src/walking.js';
import { approach } from './lib/landmark-walk.mjs';
import { checkCameras } from './lib/door-camera.mjs';
import { offlineGround } from './lib/offline-ground.mjs';
import { terracePads } from '../src/korea-stream.js';
import { sha256Hex, verifyGlbBuffer } from '../scripts/lib/glb-watermark.mjs';
import { bexcoPads } from '../scripts/lib/haeundae/bexco-ground.mjs';

const id = 'civic-busan-bexco', floor = 3/64;
const glb = readFileSync('public/models/heroes/'+id+'.glb');
const model = JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)));
const stamp = JSON.parse(readFileSync('data/asset-watermark-registry.json')).assets.find(x=>x.path==='models/heroes/'+id+'.glb');
assert.equal(stamp.bytes, glb.length);
assert.equal(stamp.sha256, sha256Hex(glb));
assert.ok(verifyGlbBuffer(glb, {blind:true}).passed);
assert.equal(model.meshes.length,1);
assert.equal(model.meshes[0].primitives.length,1);
assert.equal(model.materials.length,1);
assert.ok(model.materials[0].emissiveTexture && model.materials[0].extras.receiveShadow);
const pads = JSON.parse(readFileSync('public/data/korea-atlas.json')).cfg.pads;
const grades = bexcoPads();
for (const row of grades) {
  const [tx,tz,q,steps] = row;
  assert.deepEqual(pads.filter(([x,z,k])=>x===tx && z===tz && k===q),[row]);
  assert.equal(new Set(steps.map(([i])=>i)).size,steps.length);
  assert.ok(steps.every(([i])=>q+i>=0 && q+i<105*105));
}

// A small level patch represents the detailed plaza. The two DEM passes
// must join in the five shared rows. Optionally supply the pre-grade game
// samples to check the actual relief as well, without embedding a heightmap.
const frame = [190280,265940,19,23];
const [x0,z0,nx,nz] = frame;
const source = process.argv[2] ? new Map(JSON.parse(readFileSync(process.argv[2])).points
  .map(([x,z,y])=>[x+z*1e6,y])) : null;
const detail = new Array(nx*nz).fill(null);
for (const tile of [265,266]) {
  const height = new Float32Array(105**2).fill(7.5);
  const cell = (i,j) => ((z0-tile*1000+20)/10+j)*105+(x0-190000+20)/10+i;
  for (let j=0;j<nz;j++) for (let i=0;i<nx;i++) {
    const k = cell(i,j);
    if (source && k>=0 && k<height.length) height[k]=source.get(x0+10*i+(z0+10*j)*1e6);
  }
  const empty = new Uint8Array(height.length);
  terracePads(190,tile,height,empty,empty,pads);
  for (let j=0;j<nz;j++) for (let i=0;i<nx;i++) {
    const k = cell(i,j), p=j*nx+i;
    if (k<0 || k>=height.length) continue;
    const dm = Math.round(10*height[k]);
    if (detail[p]!==null) assert.equal(detail[p],dm,'detailed tile seam '+[i,j]);
    detail[p]=dm;
  }
}
assert.ok(detail.every(Number.isInteger));
const offline = await offlineGround(...frame);

// Local x,z and outward unit vector. Each of the three groups has two
// bays with two pairs of leaves on either side of the middle post.
const doors = [
  [-85.774,11.815,-.86307,.50509],[-81.799,18.613,-.86430,.50298],
  [-70.277,39.466,-.88976,.45642],[-66.340,47.383,-.89971,.43648],
  [-54.305,73.589,-.91694,.39904],[-50.320,82.919,-.92221,.38669],
];
const posts = [
  [-92.102,.899,-.86760,.49726],[-83.768,15.241,-.86315,.50495],
  [-68.322,43.338,-.89557,.44492],[-52.307,78.223,-.91959,.39288],
  [-44.452,97.324,-.92995,.36768],
];
const point = ([x,z,u,v],out,side=0)=>[x+out*u+side*v,z+out*v-side*u];
const pose = (p,out)=>[...point(p,out),p[2],p[3],floor];
await checkCameras({[id]:{doors:doors.map(p=>pose(p,-1.91)),posts:[...posts.map(p=>pose(p,.82)),
  pose([-93.444,-1.435,-.86673,.49878],1),pose([-37.664,115.422,-.94165,.33656],5.7)],
  distance:4.5, open:{roof:[1.08]}}});

const {lm,load,walk,probe,ray,citizen,world,coll,e,heightAt,floor:surface} = await approach(id,...frame);

// Reach the doors, release the controls, then walk out without resetting the
// body. On the uncovered downhill grade gravity can take a frame to settle.
function visit(p, run) {
  const person = new Group(), keys = new Set(), pos = new Vector3();
  const st = {pos,camYaw:0,walkPhase:0,yaw:0,onGround:true,vy:0,mode:'walk'};
  person.userData = Object.fromEntries(['ra','la','rl','ll'].map(l=>[l,new Group()]));
  const noop=()=>{};
  const {updateWalk} = createWalking([coll,st,{},{},keys,new Vector3()],
    [heightAt,surface,noop,()=>person,noop,noop,noop],{t:[],lsK:[]});
  const outer = world(...point(p,21)), inner = world(...point(p,-1.2));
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

for (const grid of [detail,offline,detail]) {
  const stats = load(grid,grid===offline ? 23.75566 : 7.5);
  const blocked = ([x,z]) => {
    const [u,v] = world(x,z);
    assert.ok(coll.push({x:u,z:v},.35,e.y+.6),'walked through '+[x,z]);
  };
  for (const post of posts) blocked(point(post,.8));
  for (const p of doors) {
    blocked(point(p,-1.8));
    for (const run of [false,true]) visit(p,run);
    for (const o of [-1.225,.5,2.7,5.5,8.05,8.37,10,13]) citizen(...point(p,o));
    for (const side of [-1,0,1]) for (const run of [false,true]) {
      const start = [...point(p,21,side)], end = [...point(p,-1.2,side),floor];
      walk(start,end,run); walk(end,start,run);
    }
    for (const low of [true,false]) {
      for (const side of [-.55,.55]) {
        const [x,z] = point(p,7,side);
        const hit = ray(x,1.61,z,-p[2],0,-p[3],low);
        assert.ok(hit>8.92 && hit<9.08,'glass setback '+hit);
      }
      for (const o of [0,3,6.55]) {
        const [x,z]=point(p,o);
        const height=.2+ray(x,floor+.2,z,0,1,0,low);
        assert.ok(height>5.42 && height<6.83,'canopy '+height);
      }
      for (const o of [-1.225,0,1,2,4,5,6.5,7.6,8.1,8.26,9,11,14])
        probe(...point(p,o),low);
    }
  }
  // The west aisle crosses z=266000. Continue behind the pier of the
  // south return without leaving the ground or passing through its foot.
  const north=[-93.444,-1.435,-.86673,.49878], south=[-40.647,107.22,-.93711,.34904];
  const pier=[-37.664,115.422,-.94165,.33656];
  const aisle = [[...point(north,4),floor],...doors.map(p=>[...point(p,4),floor]),
    [...point(south,4),null],[...point(south,1),null],[...point(pier,1),null]];
  assert.ok(world(...aisle[0])[1]<266000 && world(...aisle[1])[1]>266000);
  for (const run of [true,false]) for (let i=1;i<aisle.length;i++) {
    walk(aisle[i-1],aisle[i],run); walk(aisle[i],aisle[i-1],run);
  }
  for (const pos of aisle) citizen(pos[0],pos[1]);
  blocked(point(north,1));
  blocked(point(pier,4));
  assert.ok(stats.peak<.14 && stats.gap<.025 && stats.clear>2.74 && stats.clear<2.83,JSON.stringify(stats));
  console.log(id,grid===offline?'offline':'detailed',stats);
}
lm.dispose();
