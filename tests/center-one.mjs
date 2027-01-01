// Exercise the mesh, roof collision and skyline geometry independently. The
// old full-height block filled both the tower gap and the streamside deck.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { validateBytes } from 'gltf-validator';
import { Ray, Vector3 } from 'three';
import { decodeChunk } from '../src/chunk-decode.js';
import { heightAt } from '../scripts/bake-props.mjs';

const id='center-one', json=f=>JSON.parse(readFileSync(f+'.json'));
const {meta,farShapes}=json('public/data/landmarks-meta');
const assets=meta.filter(m=>m.id===id);
assert.equal(assets.length,1);
const [m]=assets, {origin}=json('public/chunks/manifest'), source=json('contributions/assets/'+id);
assert.deepEqual(source.files,[m.glb]);
assert.equal(source.name,json('public/i18n/en')[m.name]+' ('+m.name+')');
assert.ok(m.inline && m.walkableRoof && m.approxFacade && m.approxDims);
assert.equal(m.h,148);
assert.equal(m.coll.length,2);
const x=(m.lon-origin.lon)*origin.kx,z=(origin.lat-m.lat)*origin.kz;
assert.ok(Math.hypot(x-630,z+86)<.001);
const low=decodeChunk(readFileSync('public/chunks/c_1_-1.bin')).buildings[330];
assert.equal(low.h,18);
assert.equal(low.pts.length,28);
const loop=Array.from({length:14},(_,i)=>[low.pts[2*i],low.pts[2*i+1]]);
const mean=f=>loop.reduce((s,p)=>s+f(...p),0)/loop.length;
const base=Math.min(heightAt(mean(x=>x),mean((x,z)=>z)),mean(heightAt));
const dem=json('public/data/world-static').landmarkDemY[id];
assert.ok(Math.abs(dem-heightAt(x,z))<.01 && Math.abs(base-dem-m.yOff)<.015);

const bytes=readFileSync('public/'+m.glb);
const {issues}=await validateBytes(bytes);
assert.equal(issues.numErrors+issues.numWarnings,0);
const io=new NodeIO().registerExtensions([KHRMeshQuantization]);
const root=(await io.readBinary(bytes)).getRoot();
assert.equal(root.listTextures().length,0);
assert.equal(root.listMaterials().filter(m=>m.getEmissiveFactor()[0]>0).length,1);
const vertices=[], faces=[];
let tris=0, draws=0;
for(const node of root.listNodes())for(const p of node.getMesh().listPrimitives()){
  draws++;
  const pos=p.getAttribute('POSITION'), matrix=node.getWorldMatrix(), first=vertices.length;
  for(let i=0;i<pos.getCount();i++){
    const q=pos.getElement(i,[]);
    const axis=j=>matrix[j]*q[0]+matrix[j+4]*q[1]+matrix[j+8]*q[2]+matrix[j+12];
    const v=new Vector3(axis(0),axis(1),axis(2));
    assert.ok(v.y>=4.79 && v.y<=148.1 && Math.hypot(v.x,v.z)<m.r,'shop or culling bounds');
    if(v.y>19)assert.ok(v.x < -4 || v.x > 7,'the gap between towers must stay open');
    vertices.push(v);
  }
  const idx=p.getIndices().getArray();
  tris+=idx.length/3;
  for(let k=0;k<idx.length;k+=3){
    faces.push([vertices[first+idx[k]],vertices[first+idx[k+1]],vertices[first+idx[k+2]]]);
  }
}
const skirt=vertices.filter(v=>Math.abs(v.y-4.8)<.01);
for(const [a,b] of loop)assert.ok(skirt.some(v=>Math.hypot(x+v.x-a,z+v.z-b)<.4),'retail corner missed');
const hit=new Vector3();
function roofAt(x,z){
  const ray=new Ray(new Vector3(x,180,z),new Vector3(0,-1,0));
  // One-sided rays catch inverted faces that disappear from above.
  return faces.reduce((h,[a,b,c])=>ray.intersectTriangle(a,b,c,true,hit)?Math.max(hit.y,h):h,low.h);
}
for(const [i,t] of m.coll.entries()){
  assert.ok(Math.abs(t.h-m.yOff-148)<.01);
  const [op,cx,,cz,w,h,d]=farShapes[id][i];
  assert.equal(op,'b');
  assert.ok(h===148 && w<36 && d<55 && Math.abs(cx)>w/2);
  for(const [a,b] of t.pts){
    assert.ok(vertices.some(v=>v.y===148 && Math.hypot(a-v.x,b-v.z)<.01),'cap does not meet collider');
    const y=roofAt(a*.94+cx*.06,b*.94+cz*.06);
    assert.ok(Math.abs(y+m.yOff-t.h)<.11,'invisible or displaced roof');
  }
}
assert.equal(farShapes[id].length,2);
for(const [a,b] of [[0,-21],[17,-33],[39,-41]])assert.ok(roofAt(a,b)<18.3,'obstructed retail terrace');
const packed=gzipSync(bytes).length;
assert.ok(tris<=10000 && draws<=3 && bytes.length<=400000 && packed<=120000);
console.log('[PASS] Center 1 staggered towers and retail terrace',{tris,draws,bytes:bytes.length,packed});
