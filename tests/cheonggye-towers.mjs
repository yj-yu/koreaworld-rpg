// The buildings along Cheonggyecheon stand in two models with one draw each, at the mapped outlines, off the roads and off their neighbours.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { decodeChunk } from '../src/chunk-format.js';
import * as T from '../scripts/lib/cheonggye-towers.mjs';

const read=p=>readFileSync('public/'+p), json=p=>JSON.parse(read(p));
execFileSync(process.execPath,['scripts/gen-cheonggye-towers.mjs','--check'],{stdio:'pipe'});
const meta=json('data/landmarks-meta.json').meta, dem=json('data/world-static.json').landmarkDemY, en=json('i18n/en.json');
const inside=(p,a,b)=>{let hit=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [c,d]=p[i],[e,f]=p[j];if((d>b)!==(f>b)&&a<(e-c)*(b-d)/(f-d)+c)hit=!hit;}return hit;};
const solids=[];
for(const [id,[x,z],level] of [['cheonggye-south',T.SOUTH,40.2],['cheonggye-north',T.NORTH,39.5]]) {
  const m=meta.find(m=>m.id===id); assert.ok(m.approxDims&&m.approxFacade&&m.far); assert.ok(en[m.name]);
  for(const c of m.coll)solids.push({pts:c.pts.map(([a,b])=>[a+x,b+z]),h:c.h+dem[id]-level});
}
const top=(a,b)=>Math.max(0,...solids.filter(s=>inside(s.pts,a,b)).map(s=>s.h)), near=(a,b,h)=>assert.ok(Math.abs(top(a,b)-h)<2.1,`${top(a,b)} instead of ${h} at ${a}, ${b}`);
near(21,-258,T.TWIN); near(76,-253,T.TWIN); near(142,-254,T.HYO); near(193,-228,T.CITI-6); near(244,-226,T.KDIC); near(224,-228,T.KDIC-9); near(320,-225,T.TOUR); near(75,-331,T.ELEVEN); near(76,-368,T.TRADE+4); near(298,-316,T.GWAN);
for(let x=0;x<=350;x+=10)assert.equal(top(x,-290),0,'the stream stays free');

const own=new Set([63,72,75,107,129,131,133,134,137]), c=decodeChunk(read('chunks/c_0_-1.bin'));
c.buildings.forEach((b,i)=>{const n=b.pts.length/2;
  if(own.has(i)){assert.ok(b.h<=9,'the old block is gone');
    // Shop fronts stand a hand outside the wall, the stone foot of the deposit insurance hides its block.
    for(let k=0;k<n;k++){const [x,z]=[b.pts[2*k],b.pts[2*k+1]],hit=top(x,z)>0,close=[-.5,.5].some(e=>[-.5,.5].some(f=>top(x+e,z+f)>0));assert.ok(i===134?hit:!hit&&close,`shop front of #${i}`);}return;}
  let a=0,d=0,w=0;for(let k=0;k<n;k++){a+=b.pts[2*k]/n;d+=b.pts[2*k+1]/n;w=Math.max(w,Math.abs(b.pts[2*k]-b.pts[0]));}
  if(w>1)assert.equal(top(a,d),0,`lot #${i} stands in a model`);});
for(const r of c.roads)if(r.c<=5&&!r.b)for(let k=2;k<r.pts.length;k+=2)for(let t=0;t<=1;t+=.1){
  const a=r.pts[k-2]+(r.pts[k]-r.pts[k-2])*t,b=r.pts[k-1]+(r.pts[k+1]-r.pts[k-1])*t;assert.equal(top(a,b),0,`a road runs through a building at ${a}, ${b}`);}
const names=json('chunks/manifest.json').namedBuildings.map(n=>n[3]);
for(const n of ['프리미어플레이스','효령빌딩','씨티은행','예금보험공사','한국관광공사 서울센터','청계11빌딩','한국무역보험공사','관정빌딩'])assert.ok(names.includes(n)&&en[n],n);
let all=0;
for(const [id,most] of [['cheonggye-south',7000],['cheonggye-north',4500]]) {
  const nodes=(await new NodeIO().registerExtensions([KHRMeshQuantization]).readBinary(read(`models/heroes/${id}.glb`))).getRoot().listNodes().filter(n=>n.getMesh());
  assert.equal(nodes.length,1,'one draw'); const n=nodes[0].getMesh().listPrimitives()[0].getIndices().getCount()/3; assert.ok(n<most,`${id}: ${n} triangles`); all+=n;
}
console.log('buildings along Cheonggyecheon ok,',all,'triangles');
