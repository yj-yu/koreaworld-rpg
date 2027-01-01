// The towers on Mapo-daero at Dohwa-dong stand in one model with one draw, at the mapped outlines, off the roads and off their neighbours.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { decodeChunk } from '../src/chunk-format.js';
import * as T from '../scripts/lib/dohwa-towers.mjs';

const read=p=>readFileSync('public/'+p), json=p=>JSON.parse(read(p));
execFileSync(process.execPath,['scripts/gen-dohwa-towers.mjs','--check'],{stdio:'pipe'});
const meta=json('data/landmarks-meta.json').meta, dem=json('data/world-static.json').landmarkDemY, en=json('i18n/en.json');
const inside=(p,a,b)=>{let hit=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [c,d]=p[i],[e,f]=p[j];if((d>b)!==(f>b)&&a<(e-c)*(b-d)/(f-d)+c)hit=!hit;}return hit;};
const m=meta.find(m=>m.id==='dohwa-towers'), [X,Z]=T.CENTRE; assert.ok(m.approxDims&&m.approxFacade&&m.far); assert.ok(en[m.name]);
const solids=m.coll.map(c=>({pts:c.pts.map(([a,b])=>[a+X,b+Z]),h:c.h+dem['dohwa-towers']}));
const top=(a,b)=>Math.max(0,...solids.filter(s=>inside(s.pts,a,b)).map(s=>s.h)), near=(a,b,h)=>assert.ok(Math.abs(top(a,b)-h)<2.1,`${top(a,b)} instead of ${h} at ${a}, ${b}`), {LEVEL:L,HEIGHTS:H}=T;
near(-2718,2800,L.trapalace+H.main); near(-2742,2758,L.trapalace+H.main); near(-2690,2770,L.trapalace+H.podium); near(-2712,2734,L.trapalace+H.wing); near(-2722.5,2782,L.trapalace+H.link); near(-2850,2916,L.obelisk+T.OBELISK); near(-2832,2930,L.obelisk+H.wings); near(-2899,2960,L.obelisk+T.OBELISK); near(-2882,2970,L.obelisk+H.wings); near(-2745,2844,L.seongu+T.SEONGU); near(-2790,2887,L.iljin+T.ILJIN); near(-2926,3009,L.daenong+T.DAENONG); near(-2662,2690,L.samchang+T.SAMCHANG); near(-2618,2857,L.garden+T.H2.slab); near(-2623,2873,L.garden+T.GARDEN); near(-2600,2864,L.garden+T.H2.low); near(-2582,2867,L.garden+T.H2.rear); near(-2630,2849,L.garden+7); near(-2676,2895,L.pink+T.PINK);
assert.equal(top(-2700,2830),0,'Mapo-daero stays free'); assert.equal(top(-2731,2781),0,'the court between the towers stays free');

// Lots with street shops carry their fronts a hand outside the wall, the others hide their blocks.
const own={'-6_5':{149:1,19:1,7:1,17:0,143:0,145:0,12:0,11:0},'-6_6':{307:0}}, roads=[];
for(const t of ['-6_5','-6_6']){const c=decodeChunk(read(`chunks/c_${t}.bin`));roads.push(...c.roads);
  c.buildings.forEach((b,i)=>{const n=b.pts.length/2;
    if(i in own[t]){assert.ok(b.h<=9,'the old block is gone');let free=0;
      for(let k=0;k<n;k++){const [x,z]=[b.pts[2*k],b.pts[2*k+1]],hit=top(x,z)>0,close=[-.7,0,.7].some(e=>[-.7,0,.7].some(f=>top(x+e,z+f)>0));free+=!hit&&close;assert.ok(own[t][i]||hit,`wall of #${i}`);}
      if(own[t][i])assert.ok(free>=4,`shop walls of #${i}: ${free}`);return;}
    let a=0,d=0,w=0;for(let k=0;k<n;k++){a+=b.pts[2*k]/n;d+=b.pts[2*k+1]/n;w=Math.max(w,Math.abs(b.pts[2*k]-b.pts[0]));}
    if(w>1)assert.equal(top(a,d),0,`lot #${i} stands in a model`);});}
for(const r of roads)if(r.c<=5&&!r.b)for(let k=2;k<r.pts.length;k+=2)for(let t=0;t<=1;t+=.1){
  const a=r.pts[k-2]+(r.pts[k]-r.pts[k-2])*t,b=r.pts[k-1]+(r.pts[k+1]-r.pts[k-1])*t;assert.equal(top(a,b),0,`a road runs through a building at ${a}, ${b}`);}
assert.ok(!JSON.stringify(json('data/tower-names.json')).includes('김명자'),'no restaurant name on the tower');
const names=json('chunks/manifest.json').namedBuildings.map(n=>n[3]);
for(const n of ['마포트라팰리스','마포 한화 오벨리스크','삼창빌딩','서울가든호텔'])assert.ok(names.includes(n)&&en[n],n);
const nodes=(await new NodeIO().registerExtensions([KHRMeshQuantization]).readBinary(read('models/heroes/dohwa-towers.glb'))).getRoot().listNodes().filter(n=>n.getMesh());
assert.equal(nodes.length,1,'one draw'); const n=nodes[0].getMesh().listPrimitives()[0].getIndices().getCount()/3; assert.ok(n<14900,`${n} triangles`);
console.log('towers at Dohwa-dong ok,',n,'triangles');
