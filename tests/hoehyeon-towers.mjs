// The towers at Hoehyeon junction stand in one model with one draw, at the mapped outlines, off the roads and off their neighbours.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { decodeChunk } from '../src/chunk-format.js';
import * as T from '../scripts/lib/hoehyeon-towers.mjs';

const read=p=>readFileSync('public/'+p), json=p=>JSON.parse(read(p));
execFileSync(process.execPath,['scripts/gen-hoehyeon-towers.mjs','--check'],{stdio:'pipe'});
const meta=json('data/landmarks-meta.json').meta, dem=json('data/world-static.json').landmarkDemY, en=json('i18n/en.json');
const inside=(p,a,b)=>{let hit=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [c,d]=p[i],[e,f]=p[j];if((d>b)!==(f>b)&&a<(e-c)*(b-d)/(f-d)+c)hit=!hit;}return hit;};
const m=meta.find(m=>m.id==='hoehyeon-towers'), [X,Z]=T.CENTRE; assert.ok(m.approxDims&&m.approxFacade&&m.far); assert.ok(en[m.name]);
const solids=m.coll.map(c=>({pts:c.pts.map(([a,b])=>[a+X,b+Z]),h:c.h+dem['hoehyeon-towers']}));
const top=(a,b)=>Math.max(0,...solids.filter(s=>inside(s.pts,a,b)).map(s=>s.h)), near=(a,b,h)=>assert.ok(Math.abs(top(a,b)-h)<2.1,`${top(a,b)} instead of ${h} at ${a}, ${b}`), {LEVEL:L,HEIGHTS:H}=T;
near(250,680,L.store+T.STORE); near(210,660,L.store+H.podium); near(290,670,L.store+H.podium+7); near(140,680,L.mesa+H.mesaRoof); near(166,664,L.mesa+H.ledge); near(235,800,L.leaders+H.upper); near(240,830,L.leaders+H.upper); near(208,798,L.leaders+H.main); near(386,888,L.east+T.IRIS); near(396,915,L.east+H.wing); near(322,905,L.west+T.IRIS); near(325,932,L.west+H.wing);
assert.equal(top(300,790),0,'the street beside Woori Bank stays free'); assert.equal(top(250,640),0,'the lane behind the old store stays free');

const own=new Set([276,277,357,375,379]), c=decodeChunk(read('chunks/c_0_1.bin'));
c.buildings.forEach((b,i)=>{const n=b.pts.length/2;
  if(own.has(i)){assert.ok(b.h<=9,'the old block is gone');
    // MESA carries its shop fronts a hand outside the wall, the others hide their blocks.
    for(let k=0;k<n;k++){const [x,z]=[b.pts[2*k],b.pts[2*k+1]],hit=top(x,z)>0,close=[-.5,.5].some(e=>[-.5,.5].some(f=>top(x+e,z+f)>0));assert.ok(i===276?!hit&&close:hit,`wall of #${i}`);}return;}
  let a=0,d=0,w=0;for(let k=0;k<n;k++){a+=b.pts[2*k]/n;d+=b.pts[2*k+1]/n;w=Math.max(w,Math.abs(b.pts[2*k]-b.pts[0]));}
  if(w>1)assert.equal(top(a,d),0,`lot #${i} stands in a model`);});
for(const r of c.roads)if(r.c<=5&&!r.b)for(let k=2;k<r.pts.length;k+=2)for(let t=0;t<=1;t+=.1){
  const a=r.pts[k-2]+(r.pts[k]-r.pts[k-2])*t,b=r.pts[k-1]+(r.pts[k+1]-r.pts[k-1])*t;assert.equal(top(a,b),0,`a road runs through a building at ${a}, ${b}`);}
const names=json('chunks/manifest.json').namedBuildings.map(n=>n[3]);
for(const n of ['메사','리더스뷰남산'])assert.ok(names.includes(n)&&en[n],n);
const nodes=(await new NodeIO().registerExtensions([KHRMeshQuantization]).readBinary(read('models/heroes/hoehyeon-towers.glb'))).getRoot().listNodes().filter(n=>n.getMesh());
assert.equal(nodes.length,1,'one draw'); const n=nodes[0].getMesh().listPrimitives()[0].getIndices().getCount()/3; assert.ok(n<13500,`${n} triangles`);
console.log('towers at Hoehyeon junction ok,',n,'triangles');
