import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { validateBytes } from 'gltf-validator';
import { Vector3 } from 'three';
import { cellOf, xz, O } from '../scripts/lib/korea-cells.mjs';
import { heroLandmarkExclusion, heroLandmarkHitsBuilding } from '../src/districts.js';
import { route, ground } from '../scripts/gen-everland.mjs';
import { coasterTrack } from '../scripts/lib/park-coaster.mjs';

const load=f=>JSON.parse(readFileSync(f+'.json'));
const id='everland', world=load('public/data/world-static');
const hero=world.heroLandmarks.find(m=>m.id===id);
const m=load('public/data/landmarks-meta').meta.find(a=>a.id===id);
const src=load('contributions/assets/everland');
assert.ok(hero.kr && m.approxDims && m.approxFacade && m.emissiveNight>0);
assert.deepEqual(src.origin,[hero.lon,hero.lat]);
assert.deepEqual(src.files,[m.glb]);
assert.equal(world.landmarkDemY[id],120.93);
const [x,z]=xz(hero.lon,hero.lat);
const polygon=heroLandmarkExclusion(hero,lo=>(lo-O.lon)*O.kx,la=>(O.lat-la)*O.kz);
const cell=cellOf(Math.floor(x/500),Math.floor(z/500));
const hidden=[];
for(const [idx,b] of cell.b.entries()){
  let cx=0,cz=0;
  for(let i=0;i<b.length;i+=2){cx+=b[i]*2/b.length;cz+=b[i+1]*2/b.length;}
  if(heroLandmarkHitsBuilding(polygon,b,cx,cz)) hidden.push(idx);
}
assert.deepEqual(hidden,[44],'Only replace the existing station');
assert.equal(m.coll.length,1);
assert.equal(m.coll[0].h,13);

const path=route(), rails=[];
const frames=coasterTrack(path,{beam:(a,b,r,c)=>{if(c==='track')rails.push([a,b]);},color:'track',gauge:1.44});
assert.equal(rails.length,path.length*2);
const vec=p=>new Vector3(...p);
let clearance=Infinity;
for(let i=0;i<frames.length;i++){
  const {center,up,right,tangent}=frames[i];
  assert.ok(Math.abs(vec(up).dot(vec(right)))<1e-6 && Math.abs(vec(up).dot(vec(tangent)))<1e-6);
  assert.ok(vec(right).dot(vec(frames[(i+1)%frames.length].right))>0,'rail reversal at '+i);
  for(const j of [2*i,2*i+1]){
    assert.deepEqual(rails[j][1],rails[(j+2)%rails.length][0],'open track at '+i);
    assert.ok(Math.abs(vec(rails[j][0]).distanceTo(vec(center))-.72)<.001);
    for(let k=0;k<=4;k++){
      const {x,y,z}=vec(rails[j][0]).lerp(vec(rails[j][1]),k/4);
      clearance=Math.min(clearance,y-ground(x,z));
    }
  }
}
assert.ok(clearance>3,'estimated terrain cuts rail');
assert.ok(Math.max(...path.map(p=>p[1]))>55);
assert.ok(Math.min(...path.map(p=>p[0]))<-110);

// Exercise the shared helper at a vertical tangent, including the join.
const loop=Array.from({length:36},(_,i)=>{
  const t=i*Math.PI/18-Math.PI/2;
  return [Math.cos(t)*12,Math.sin(t)*12,0,.1*Math.cos(t)];
});
const vertical=coasterTrack(loop,{beam:()=>{},parallel:true});
assert.ok(vertical.every((a,i)=>vec(a.right).dot(vec(vertical[(i+1)%36].right))>.99));

const bytes=readFileSync('public/'+m.glb);
const {issues}=await validateBytes(bytes);
assert.equal(issues.numErrors+issues.numWarnings,0);
const root=(await new NodeIO().registerExtensions([KHRMeshQuantization]).readBinary(bytes)).getRoot();
let tris=0, draws=0, roof=0, peak=-Infinity;
for(const node of root.listNodes())for(const prim of node.getMesh().listPrimitives()){
  const pos=prim.getAttribute('POSITION'), norm=prim.getAttribute('NORMAL'), scale=node.getScale()[0];
  draws++;
  tris+=prim.getIndices().getCount()/3;
  for(let i=0;i<pos.getCount();i++){
    const [x,y,z]=pos.getElement(i,[]).map(v=>v*scale);
    assert.ok(Math.hypot(x,z)<m.r && y<=hero.h);
    peak=Math.max(peak,y);
    if(x>53&&x<88&&z>3&&z<31&&y>12.95&&norm.getElement(i,[])[1]>.8)roof++;
  }
}
assert.ok(roof>=4,'station roof invisible from above');
assert.ok(peak>56 && peak<58);
assert.equal(root.listTextures().length,0);
assert.equal(root.listMaterials().filter(a=>a.getEmissiveFactor()[0]>0).length,1);
assert.ok(tris<=20000 && draws<=4 && bytes.length<850*1024);
console.log('[PASS] Everland',{tris,draws,bytes:bytes.length,packed:gzipSync(bytes).length,clearance,peak});
