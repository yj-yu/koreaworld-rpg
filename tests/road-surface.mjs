import assert from 'node:assert/strict';
import {quadFlip,quadH} from '../src/chunk-decode.js';
import {fitPavement} from '../public/structs/pavement.js';

import {applyHdPaint} from '../public/traffic-ext/hd-paint.js';
import {chunkTerrainOffsets} from '../src/streamer.js';

const {min,max,abs,floor}=Math;
function checkMesh(mesh,ht,steps,select) {
  const {pos:p,idx,detail}=mesh;
  let count=0,low=Infinity,high=-Infinity,area=0;
  for(let m=0;m<idx.length;m+=3) {
    const A=idx[m],B=idx[m+1],C=idx[m+2];
    if(select && (!select[A] || !select[B] || !select[C]))continue;
    if(detail[A]<160)continue;
    const a=A*3,b=B*3,c=C*3,x=p[a],z=p[a+2],y=p[a+1];
    const dx=p[b]-x,dz=p[b+2]-z,dy=p[b+1]-y,X=p[c]-x,Z=p[c+2]-z,Y=p[c+1]-y;
    const s=dz*X-dx*Z;
    assert.ok(s>=-.00001,'Inverted surface '+[x,z,s]);
    area+=s*.5;
    for(let i=0;i<=steps;i++)for(let j=0;i+j<=steps;j++) {
      const u=i/steps,v=j/steps;
      const clearance=y+dy*u+Y*v-ht(x+dx*u+X*v,z+dz*u+Z*v);
      low=min(low,clearance);
      high=max(high,clearance);
      count++;
    }
  }
  return {count,low,high,area};
}
function tileCase(heights,cover,isFlat=false) {
  const n=3,cell=10;
  const ht=(x,z)=>{
    const i=min(1,floor(x/10)),j=min(1,floor(z/10)),q=n*j+i;
    return quadH(heights[q],heights[q+1],heights[q+n],heights[q+n+1],x/10-i,z/10-j,quadFlip(heights,cover,q,n));
  };
  const tile={heights,cover,n,cell,x0:0,z0:0,halo:0};
  // Two adjacent road faces crossing a terrain vertex, then a bridge
  // directly above them. The same ground positions have distinct heights.
  const corners=[[1,2],[1,15],[18,14],[18,2]];
  const a=corners.map(([x,z])=>[x,ht(x,z)+.1,z]);
  const b=corners.map(([x,z])=>[x,22,z]);
  const mesh={
    pos:new Float32Array([...a,...b].flat()),
    uv:new Float32Array([...a,...b].flatMap(([x,,z])=>[x*.2,z*.2+61])),
    norm:new Float32Array(Array.from({length:8},()=>[0,1,0]).flat()),
    detail:new Float32Array(8).fill(800.0625,0,4).fill(808,4),
    col:new Float32Array(Array.from({length:8},()=>[-32.125,.6,2]).flat()),
    idx:new Uint32Array([0,1,2,0,2,3,4,5,6,4,6,7]),bs:[10,10,10,40],
  };
  const original=structuredClone(mesh);
  const before=checkMesh(mesh,ht,20,[1,1,1,1]);
  fitPavement(mesh,[0,4,.1],10,ht,[tile],quadFlip);
  if(isFlat) {
    for(const k in original)assert.deepEqual(mesh[k],original[k]);
    return;
  }
  assert.ok(before.low<0);
  const select=new Uint8Array(mesh.detail.length).fill(1).fill(0,4,8);
  const after=checkMesh(mesh,ht,12,select);
  assert.ok(after.low>.02 && after.high<.225,JSON.stringify(after));
  assert.ok(abs(before.area-after.area)<.0001);
  for(const k of ['pos','uv','detail','col','norm'])assert.deepEqual(mesh[k].subarray(0,original[k].length),original[k]);
  assert.deepEqual(mesh.idx.slice(-6),original.idx.slice(-6));
  for(let i=8;i<mesh.detail.length;i++) {
    assert.equal(mesh.detail[i],800.0625);
    assert.equal(mesh.col[3*i],-32.125);
    assert.equal(mesh.col[3*i+2],2);
    assert.ok(abs(mesh.uv[2*i]-mesh.pos[3*i]*.2)<1e-5);
    assert.ok(abs(mesh.uv[2*i+1]-61-mesh.pos[3*i+2]*.2)<1e-5);
  }
}
tileCase([0,0,0,0,3,0,0,0,0],new Uint8Array(9));
tileCase([0,0,3,0,3,0,0,0,0],new Uint8Array([3,0,0,0,3,0,0,0,0]));
tileCase([1,2,3,2,3,4,3,4,5],new Uint8Array(9),true);

// Survey a two-way road where the terrain crests halfway along the ribbon. Clipped triangles
// must retain the original direction even where no two V coordinates match.
{
  const ht=(x,z)=>.042*(10-abs(z-10));
  const corners=[2,18].flatMap(z=>[17,10,3].map(x=>[x,z]));
  const road={
    pos:Float32Array.from(corners.flatMap(([x,z])=>[x,ht(x,z)+.105,z])),
    uv:Float32Array.from(corners.flatMap(([x,z])=>[(x-10)*.2,z*.2+61])),
    col:Float32Array.from(corners.flatMap(()=>[.12,1,0])),
    norm:Float32Array.from(corners.flatMap(()=>[0,1,0])),
    detail:new Float32Array(6).fill(1120),
    idx:Uint32Array.of(0,1,3,1,4,3,1,2,4,2,5,4),bs:[10,0,10,14],
  };
  const {source,refresh}=fitPavement(road,[0,6,.105],10,ht);
  const base=road.detail.length;
  assert.ok(source.size>8 && base>6);
  const hd={lanes:[[10,3,10,17,501,121],[13,3,13,17,503,212]],stops:[[4,9,9,9]]};
  const result=applyHdPaint(road,hd,6,[],new Set(),source);
  refresh();
  assert.equal(result.lanes,2);
  assert.equal(result.stops,1);
  for(let i=0;i<base;i++)assert.equal(road.col[3*i+2]&34,34);
  for(let i=base;i<road.detail.length;i++) {
    const [x,y,z]=road.pos.subarray(3*i,3*i+3);
    const p=road.pos,idx=road.idx;
    let lift=Infinity;
    for(let m=0;m<idx.length;m+=3) {
      const a=3*idx[m],b=3*idx[m+1],c=3*idx[m+2];
      if(max(a,b,c)>=base*3) continue;
      const dx=x-p[a],dz=z-p[a+2],u=p[b]-p[a],v=p[b+2]-p[a+2],w=p[c]-p[a],q=p[c+2]-p[a+2];
      const det=u*q-v*w, s=(dx*q-dz*w)/det, t=(dz*u-dx*v)/det;
      if(!(s>=-1e-5 && t>=-1e-5 && s+t<=1.00001))continue;
      lift=min(lift,y-p[a+1]*(1-s-t)-p[b+1]*s-p[c+1]*t);
    }
    assert.ok(y>ht(x,z)+.053 && y<ht(x,z)+.128 && abs(lift-.022)<.0001,'HD paint above fitted asphalt '+[x,z,y,lift]);
  }
  assert.ok(road.detail.length>base);
}

// Float32 storage can reverse a very thin front-facing triangle.
{
  const pos=Float32Array.of(184000,.1,265000,184000.1,.1,265000,184000,.1,265000.1);
  const road={pos,idx:Uint32Array.of(0,1,2),detail:new Float32Array(3).fill(561)};
  fitPavement(road,[0,3,.1],10,()=>0);
  assert.deepEqual(road.idx,Uint32Array.of(0,2,1));
}

// The two long Haengju paths and the Olympic highway must use the terrain
// actually visible on the far bank. Keep the same four-tile budget.
for(const [tx,tz,i,j] of [[-30,-7,-15,-5],[-30,-8,-16,-3],[-8,11,-3,5]]) {
  const tiles=chunkTerrainOffsets(tx,tz);
  assert.equal(tiles.length,4);
  assert.equal(new Set(tiles.map(String)).size,4);
  assert.ok(tiles.some(([x,z])=>(tx>>1)+x===i && (tz>>1)+z===j));
}

// These coastal seams previously used different estimates at the same
// world coordinates. Use the packaged inputs and both rendered tiles.
const {regionalChunk}=await import('../scripts/lib/paint-regions.mjs');
const {workerFor}=await import('../scripts/lib/regional-worker.mjs');
const {paintChunk}=await import('../public/traffic-ext/hd-roads.js');
// Approach the Seoul DEM from a cold regional tile. In particular the
// mountain road must not step from a national average to a local valley.
for(const [tx,tz,x,z] of [[-1,-30,0,-14560],[-39,-3,-19000,-1260],[-38,-2,-19000,-700],[-33,-12,-16000,-5950]]) {
  const {groundAt}=await workerFor(await regionalChunk(tx,tz));
  for(let i=-100;i<=100;i+=5) {
    assert.ok(abs(groundAt(x-.001,z+i)-groundAt(x,z+i))<.002,'Seoul seam '+[tx,tz,i]);
  }
}
let samples=0,minimum=Infinity;
for (const [tx,tz,x,z] of [[-65,32,-32000,16490],[-101,484,-50000,242070],[355,550,178000,275480]]) {
  const ch=await regionalChunk(tx,tz);
  const {run,groundAt}=await workerFor(ch);
  for(let i=-1;i<=1;i++)assert.ok(abs(groundAt(x-.001,z+i*10)-groundAt(x,z+i*10))<.002,'Coastal seam '+[tx,tz,i]);
  const {road}=run({paint:await paintChunk(ch)},true);
  const mask=new Uint8Array(road.detail.length);
  for(let i=0;i<mask.length;i++) {
    if(road.detail[i]<160)continue;
    const u=road.pos[i*3],v=road.pos[i*3+2];
    if(abs(u-x)>28 || abs(v-z)>40)continue;
    const clearance=road.pos[i*3+1]-groundAt(u,v);
    if(clearance<.26)mask[i]=1;
  }
  const result=checkMesh(road,groundAt,5,mask);
  assert.ok(result.count>=100 && result.low>.015 && result.high<.26,JSON.stringify(result));
  minimum=min(result.low,minimum);
  samples+=result.count;
}
console.log('Terrain seams, road profiles and paint',samples,'samples, minimum surface offset',minimum.toFixed(3));
