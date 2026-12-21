// Diagonal junctions. Rebuild against the separate 3D branch.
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
const {tile,map,save}=editSeoulRoads();
const before=structuredClone(map),ids=[];

// Jung-gu Office. The north stop bar spans three incoming lanes.
// Four A2 links depart to the south. Connect the two section centres
// through the opening between the east and west yellow lines. The
// common node, widths outside the bar and approach tapers are estimates.
{
  const {line,lanes}=survey(1794,238,235,root);
  const mark=(id,kind)=>{
    const {p,points}=line('B2237C'+id);
    assert.equal(+p.kind,kind);
    return points;
  };
  const dm=x=>round(10*x)/10;
  const south=[38,39,40,41].map((i,k)=>lanes(['A2237C6090'+i],4-k).at(-1));
  const [a,,,b]=south;
  assert.ok(south.every(([x,z,h],i)=>abs(x-a[0]-3.9*i)<.25 &&
    abs(z-a[1])<1.1 && abs(h-a[2])<.4));
  const [l,r]=mark('609106',530).filter((_,i,p)=>!i || i===p.length-1);
  const northW=dm(hypot(l[0]-r[0],l[1]-r[1]));
  const middle=(p,q)=>[0,1].map(k=>dm((p[k]+q[k])/2));
  const n=middle(l,r),s=middle(a,b);
  const west=mark('630149',501),east=mark('630130',501);
  for(const [end,id] of [[west.at(-1),'630206'],[mark('630129',501).at(-1),'630205']]) {
    const start=mark(id,530)[0];
    assert.ok(hypot(...end.map((x,i)=>x-start[i]))<.1);
  }
  const [u,v]=middle(east[0],mark('630152',501).at(-1));
  const [x,z]=west.at(-1);
  const dx=s[0]-n[0],dz=s[1]-n[1],slope=(v-z)/(u-x);
  const t=(z-n[1]+(n[0]-x)*slope)/(dz-dx*slope);
  assert.ok(abs(t-.5)<.04 && abs(slope)<.1 && abs(northW-15)<.1);
  const node=[dm(n[0]+dx*t),dm(n[1]+dz*t)];
  assert.ok(hypot(node[0]-1794.6,node[1]-238)<.16);
  const rows=tile(3,0).roads;
  function fit(i,key,w,pts,j) {
    const road=rows[i],{c,flags}=road;
    const sig=paintKey(c,road.w,flags,road.pts);
    assert.ok(sig===key || sig===paintKey(c,w,flags,pts),'Jung-gu arm '+i);
    road.w=w;
    road.pts=pts;
    if(j==null)return;
    const header=[c,c===1?18:14];
    assert.deepEqual(map.mapRoads[j].slice(0,2),header);
    assert.equal(map.mapOW[j],c===1?'1':'0');
    map.mapRoads[j]=[...header,...pts.map(round)];
    map.mapW[j]=w;
    ids.push(j);
  }
  const up=[1791.7,196],down=[1802.8,358.1],exit=[1804.7,387.8];
  fit(83,1972453524,15,[1780.3,68.5,1786.3,120.7,1788.1,142.3,...up],875);
  fit(68,1907389754,northW,[...up,...n,...node],870);
  fit(66,1399639957,15.2,[...node,...s,...down],869);
  fit(61,1742452161,15.2,[...down,...exit],868);
  fit(60,2043983690,14.5,[...exit,1805.8,406,1806.3,465],867);
  fit(72,2708315689,11.8,[1726.9,241.1,1755.4,240.5,dm(x),dm(z),...node],871);
  fit(134,4102647153,10.8,[...node,1815,236.5,1845,234.1],930);
  // Retain all four endpoints of the footpaths and the three side
  // street connections when their shared nodes move.
  fit(69,3022040405,2.6,[1776,229.7,...node,1805.8,249.6]);
  fit(71,2622443295,2.6,[1805.7,227.7,...node,1778.7,256.2]);
  for(const [i,key,q] of [[112,3667409597,up],[62,3542963024,down],
    [58,3906239398,exit],[145,155235892,exit]]) {
    fit(i,key,dm(rows[i].w),[...Array.from(rows[i].pts.slice(0,-2),dm),...q]);
  }
}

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
save(write,{before,maxMove:4,ids});
