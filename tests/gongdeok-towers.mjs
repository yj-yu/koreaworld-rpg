// The towers at Gongdeok junction stand in one model with one draw, at the mapped outlines, off the roads and off their neighbours.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { decodeChunk } from '../src/chunk-format.js';
import * as T from '../scripts/lib/gongdeok-towers.mjs';

const read=p=>readFileSync('public/'+p), json=p=>JSON.parse(read(p));
execFileSync(process.execPath,['scripts/gen-gongdeok-towers.mjs','--check'],{stdio:'pipe'});
const meta=json('data/landmarks-meta.json').meta, dem=json('data/world-static.json').landmarkDemY, en=json('i18n/en.json');
const inside=(p,a,b)=>{let hit=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [c,d]=p[i],[e,f]=p[j];if((d>b)!==(f>b)&&a<(e-c)*(b-d)/(f-d)+c)hit=!hit;}return hit;};
const m=meta.find(m=>m.id==='gongdeok-towers'), [X,Z]=T.CENTRE; assert.ok(m.approxDims&&m.approxFacade&&m.far); assert.ok(en[m.name]);
const solids=m.coll.map(c=>({pts:c.pts.map(([a,b])=>[a+X,b+Z]),h:c.h+dem['gongdeok-towers']}));
const top=(a,b)=>Math.max(0,...solids.filter(s=>inside(s.pts,a,b)).map(s=>s.h)), near=(a,b,h)=>assert.ok(Math.abs(top(a,b)-h)<2.1,`${top(a,b)} instead of ${h} at ${a}, ${b}`), {LEVEL:L}=T;
near(-2333,2578,L.oil+T.OIL); near(-2310,2320,L.hyo+T.HEIGHTS.hyo); near(-2330,2332,L.hyo+T.HYO); near(-2280,2262,L.white+T.WHITE); near(-2240,2187,L.kpx+T.KPX);
assert.equal(top(-2285,2335),0,'Mapo-daero stays free'); assert.equal(top(-2351,2595),0,'the pavement before the hall stays free');

// Lots with street shops carry their fronts a hand outside the wall, the others hide their blocks.
const own={'-5_4':{195:1,197:0,218:0},'-5_5':{1:0}}, roads=[];
for(const t of ['-5_4','-5_5']){const c=decodeChunk(read(`chunks/c_${t}.bin`));roads.push(...c.roads);
  c.buildings.forEach((b,i)=>{const n=b.pts.length/2;
    if(i in own[t]){assert.ok(b.h<=9,'the old block is gone');let free=0;
      for(let k=0;k<n;k++){const [x,z]=[b.pts[2*k],b.pts[2*k+1]],hit=top(x,z)>0,close=[-.7,0,.7].some(e=>[-.7,0,.7].some(f=>top(x+e,z+f)>0));free+=!hit&&close;assert.ok(own[t][i]||hit,`wall of #${i}`);}
      if(own[t][i])assert.ok(free>=4,`shop walls of #${i}: ${free}`);return;}
    let a=0,d=0,w=0;for(let k=0;k<n;k++){a+=b.pts[2*k]/n;d+=b.pts[2*k+1]/n;w=Math.max(w,Math.abs(b.pts[2*k]-b.pts[0]));}
    if(w>1)assert.equal(top(a,d),0,`lot #${i} stands in a model`);});}
for(const r of roads)if(r.c<=5&&!r.b)for(let k=2;k<r.pts.length;k+=2)for(let t=0;t<=1;t+=.1){
  const a=r.pts[k-2]+(r.pts[k]-r.pts[k-2])*t,b=r.pts[k-1]+(r.pts[k+1]-r.pts[k-1])*t;assert.equal(top(a,b),0,`a road runs through a building at ${a}, ${b}`);}
const names=json('chunks/manifest.json').namedBuildings.map(n=>n[3]);
for(const n of ['에쓰오일사옥빌딩','효성빌딩','KPX빌딩'])assert.ok(names.includes(n)&&en[n],n);
const nodes=(await new NodeIO().registerExtensions([KHRMeshQuantization]).readBinary(read('models/heroes/gongdeok-towers.glb'))).getRoot().listNodes().filter(n=>n.getMesh());
assert.equal(nodes.length,1,'one draw'); const n=nodes[0].getMesh().listPrimitives()[0].getIndices().getCount()/3; assert.ok(n<6900,`${n} triangles`);
console.log('towers at Gongdeok junction ok,',n,'triangles');
