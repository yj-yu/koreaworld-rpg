// Two small diagonal junctions. Rebuild against the separate 3D branch.
// --root=../data-hdmap/survey-3d is optional. Use --check or --write.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {crossingKey} from '../public/traffic-ext/crossing-paint.js';
import {paintKey} from '../public/traffic-ext/paint-key.js';
import {hdChunk} from '../public/traffic-ext/hd-roads.js';
import {editSeoulRoads} from './lib/edit-seoul-roads.mjs';
import {crossingBox} from './lib/hd-crossings.mjs';
import {survey} from './lib/median-sections.mjs';

const {abs,hypot,round,max}=Math;
const root=process.argv.find(s=>s.startsWith('--root='))?.slice(7);
const write=process.argv.includes('--write');
assert.notEqual(write,process.argv.includes('--check'));
const {tile,save}=editSeoulRoads();

// Garak Daelim. The inner ends of the four B2 stop lines bracket the
// two axes. Use their intersection as an estimated common road node.
// The individual approach widths and all outer endpoints stay fixed.
{
  const {line}=survey(12587,7591,112,root,'B2');
  const [[x,z,h],[a,b,k],[u,v,m],[c,d,n]]=[9399,9184,9416,9197].map(i=>{
    const {p,points:[start]}=line('B2234B41'+i);
    assert.deepEqual([p.kind,p.type,p.updatedate],['530','211','20230818']);
    return start;
  });
  const cross=(a,b,u,v)=>a*v-b*u;
  const det=cross(a-x,b-z,c-u,d-v);
  assert.ok(abs(det)>.95*hypot(a-x,b-z)*hypot(c-u,d-v));
  const t=cross(u-x,v-z,c-u,d-v)/det,s=cross(u-x,v-z,a-x,b-z)/det;
  assert.ok(abs(t-.5)<.1 && abs(s-.5)<.1 && abs(h+t*(k-h)-m-s*(n-m))<.25);
  const node=[x+t*(a-x),z+t*(b-z)].map(q=>round(q*10)/10);
  const {roads}=tile(25,15);
  for(const [i,key,end] of [[93,3487896851,0],[98,1522433314,1],[99,4201358111,0],[101,753587609,1]]) {
    const {c,w,flags,pts}=roads[i],j=end?pts.length-2:0;
    const prior=pts.slice();
    prior.set([12590.1,7594],j);
    assert.equal(paintKey(c,w,flags,prior),key);
    assert.ok(pts[j]===prior[j] && pts[j+1]===prior[j+1] ||
      node.every((x,k)=>Math.fround(x)===pts[j+k]));
    pts.set(node,j);
  }
}

// Confirm the four linked B3 records at the park entrance against
// their common survey and the same HDR1 rows as the offline pack.
const {line}=survey(-6973,1152,75,root,'B3');
globalThis.fetch=async url=>new Response(fs.readFileSync(url));
const {crossings,survey:pack}=await hdChunk({tx:-14,tz:2});
const keys=new Set(pack.outlines.map(([key])=>key));
let lo=Infinity,hi=-Infinity;
for(const i of [5110,5111,5112,5113]) {
  const {p,points:[ring]}=line('B323AD12'+i);
  assert.deepEqual([p.kind,p.type,p.updatedate],['5321','5','20231010']);
  for(const [,,y] of ring){lo=Math.min(lo,y);hi=max(hi,y);}
  const [x,z,u,v,w,h]=crossingBox(ring);
  const near=crossings.filter(([a,b,m,n,r,s])=>hypot(x-a,z-b)<.08 &&
    abs(u*m+v*n)>.99999 && abs(r-w)<.08 && abs(s-h)<.08);
  assert.equal(near.length,1,p.id);
  assert.ok(keys.has(crossingKey(near[0])),p.id);
}
assert.ok(hi-lo<.4);
save(write);
