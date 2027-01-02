import assert from 'node:assert/strict';
import * as THREE from 'three';
import {readFileSync} from 'node:fs';
import {grade,parkingB1,blocksGasanEntry} from '../public/structs/parking-b1.js';

const u=.94896354,v=-.31538579;
function local(s,r=0,y=13.3+grade(s)){
  return new THREE.Vector3(-8175.02+s*u-r*v,y,9792.98+s*v+r*u);
}
const near=(actual,want)=>assert.ok(Math.abs(actual-want)<1e-5,`${actual} vs ${want}`);
const st={mode:'drive'},scene=new THREE.Scene(),pieces=[];
const lot=parkingB1({THREE,scene,streamer:{terrainHeightAt:()=>13.3},st},pieces);
const covered=p=>lot.inside(p.x,p.y,p.z);
const at=p=>lot.floor(p.x,p.z);

// Pass the same plan coordinates at street level first.
const street=local(45,0,13.3);
assert.equal(lot.update(street),true);
assert.equal(covered(street),false);
assert.equal(at(street),undefined);
assert.equal(pieces.length,1);
assert.equal(scene.children.length,1);
const body=scene.children[0].children[0].geometry;
assert.ok(body.index.count/3<3400);
assert.equal(grade(0),0);
assert.equal(grade(32),-4.35);
for(const mode of ['drive','walk']){
  st.mode=mode;
  for(let s=0;s<=46;s+=.25){
    const p=local(s);
    lot.update(p);
    if(s>0){
      near(at(p),p.y);
      assert.ok(covered(p));
      assert.ok(Math.abs(grade(s)-grade(s-.25))<=.037501);
    }
  }
  assert.equal(covered(street),false);
  const end=local(62.5,9);
  lot.update(end);
  assert.ok(covered(end));
  const wall=local(19,4),eye=local(17,5,16);
  lot.update(wall);
  assert.ok(covered(wall));
  assert.ok(lot.camera(eye,wall));
  assert.ok(eye.y-at(eye)<3 && eye.y-at(eye)>.6);
  for(let s=19;s>=-2;s-=.25)lot.update(local(s));
  assert.equal(lot.active,false);
  assert.equal(at(local(45)),undefined);
  assert.equal(covered(local(45)),false);
}
let disposed=0;
body.addEventListener('dispose',()=>disposed++);
lot.update(local(0));
assert.equal(lot.update(local(360)),true);
assert.equal(lot.active,false);
assert.equal(scene.children.length,0);
assert.equal(pieces.length,0);
assert.equal(disposed,1);
console.log('PASS Gasan basement, foot and car, grade, walls, camera, cover and unload',body.index.count/3,'triangles');

const tile=readFileSync('public/data/parking/p_-5_4.bin'),blocked=[];
for(let i=8;i<tile.length;i+=6){
  const x=tile.readUInt16LE(i)/20-10000,z=8000+tile.readUInt16LE(i+2)/20;
  if(blocksGasanEntry(x,z))blocked.push([x,z]);
}
assert.deepEqual(blocked.sort((a,b)=>a[0]-b[0]),[[-8188.15,9795.75],[-8182.65,9793.9]]);
