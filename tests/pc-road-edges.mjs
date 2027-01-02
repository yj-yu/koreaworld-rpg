// Check real cross sections, including a road which extends 70 m outside
// its owning kilometre. No game position, route or collision is adjusted.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { encodeChunk,encodeTerrainTile } from '../src/chunk-format.js';
import { initTerrainOverview } from '../src/streamer.js';
import { roadEdges } from '../tools/pc/world/road-edges.mjs';
import { roadFittings } from '../tools/pc/world/water-walks.mjs';
import { cutPaint,streetChannels } from '../tools/pc/world/road-surface.mjs';
import { localWorker } from '../tools/pc/world/local-worker.mjs';
import { manifest,openMap } from '../tools/pc/world/terrain.mjs';

const dem=(tx=0,c=0)=>encodeTerrainTile({tx,tz:0,
  heights:new Float32Array(105**2).fill(10),cover:new Uint8Array(105**2).fill(c)});
const raw={lod:'near',demBuf:dem()};
function test(tag=1,h=10.23,job=raw,prepare) {
  const road={pos:[],idx:[],norm:[],uv:[],col:[],detail:[]};
  for(let j=0;j<=2;j++) for(const side of [0,1]) {
    road.pos.push(18+side*3,h,94+3*j);road.norm.push(0,1,0);
    road.uv.push(side*3,3*j);road.col.push(.13,.14,.15);road.detail.push(tag);
  }
  road.idx.push(0,2,1,1,2,3,2,4,3,3,4,5);
  for(const k of Object.keys(road)) road[k]=(k==='idx'?Uint32Array:Float32Array).from(road[k]);
  const chunk={road,roadSegs:[{c:2}]},stats={};
  if(prepare) prepare(chunk,road);
  const base=structuredClone(chunk);
  const result=roadEdges(job,chunk,stats)?.(road,road.pos.slice());
  assert.deepEqual(chunk,base);
  if(!result) return;
  validate(result,road,road.pos);
  for(let i=road.pos.length;i<result.pos.length;i+=6) {
    assert(result.pos[i+4]<10 && result.pos[i+4]>9.98);
    assert.equal(result.pos[i+1],Math.fround(h));
  }
  return stats;
}
function validate(out,top,local) {
  assert.deepEqual(out.pos.subarray(0,local.length),local);
  for(const k of ['uv','norm','detail','col','idx'])
    assert.deepEqual(out[k].subarray(0,top[k].length),top[k]);
  for(let i=top.idx.length;i<out.idx.length;i+=3) {
    const p=out.pos,n=out.norm,a=3*out.idx[i],b=3*out.idx[i+1],c=3*out.idx[i+2];
    const nx=(p[b+1]-p[a+1])*(p[c+2]-p[a+2])-(p[b+2]-p[a+2])*(p[c+1]-p[a+1]);
    const nz=(p[b]-p[a])*(p[c+1]-p[a+1])-(p[b+1]-p[a+1])*(p[c]-p[a]);
    assert(nx*n[a]+nz*n[a+2]>0);
    assert.equal(n[a+1],0);
    assert.equal(out.detail[a/3],-1);
  }
}
assert.deepEqual(test(),{spans:4,vertices:14});
assert.equal(test(576,10.1).spans,2);
// The outer edge of a narrowing corner changes both u and v.
const curved=test(1,10.23,raw,(_,r)=>{
  for(const j of [1,3,5]) {
    const width=3-(j-1)*.25;
    r.pos[3*j]=18+width;r.uv[2*j]=width;
  }
});
assert.deepEqual(curved,{spans:4,vertices:14});
function trail({flags=0,offset=0,angle=0,cover=0,height=10.065,own=false,missing=false}={}) {
  const street={c:2,w:12,flags,pts:[18+offset,97,32,97+angle]};
  const job={...raw,demBuf:dem(0,cover)};
  if(!own && !missing) job.nbBufs=[encodeChunk(0,0,[],[street])];
  return test(.052,height,job,(chunk,r)=>{
    chunk.roadSegs=[{c:7,f:0,w:2.6,pts:[[18,77],[18,117]]}];
    if(own) chunk.roadSegs.push({...street,pts:[[18,97],[32,97]]});
    for(let i=0;i<6;i++) {
      r.pos[3*i]=18+(i%2?1.3:-1.3);
      r.uv[2*i]=i%2?.26:-.26;
    }
  });
}
assert.deepEqual(trail(),{spans:4,vertices:12});
assert.deepEqual(trail({own:true}),trail());
for(const args of [{flags:1},{flags:33},{flags:65},{offset:.8},{angle:6},{cover:3},{missing:true},{height:10.2}])
  assert.equal(trail(args),undefined);
for(const d of [2,3,4,6,7,9,-1,-16,1912]) assert.equal(test(d),undefined);
for(const job of [{...raw,lod:'mid'},{lod:'near'},{...raw,demBuf:dem(0,3)},{...raw,demBuf:dem(1)}])
  assert.equal(test(1,10.23,job),undefined);
assert.deepEqual(test(1,10.23,{...raw,demBuf:dem(1),extraDemBufs:[dem()]}),test());
for(const h of [8,10.01,12]) assert.equal(test(1,h),undefined);

const map=await openMap();
try {
  const url=new URL('../public/'+manifest.terrain.overview,import.meta.url);
  initTerrainOverview(manifest.grid,Uint8Array.from(readFileSync(url)).buffer);
  const send=await localWorker(manifest);
  const examples=[[43,174,21685.9893,86929.4714,.002],[30,388,15308.755,194287.5,.002],
    [133,626,66813.4497,313314.0163,.85],
    [133,626,66809.2734375,313320.625,.002],
    [43,173,21687.203125,86926.2109375,.002,'trail']];
  let count=0;
  for(const [a,b,X,Z,limit,kind] of examples) {
    await map.prepare(Math.floor(a/2),Math.floor(b/2));
    const job={id:1,...await map.cell(a,b,'near')},chunk=await send(job,'built');
    const source=chunk.road;
    if(!source?.detail?.length && process.env.KOOP_MAP_PACK!=='peninsula') continue;
    const part=cutPaint(source),offset=[Math.floor(X/1000)*1000,0,Math.floor(Z/1000)*1000];
    const local=part.pos.map((v,i)=>v-offset[i%3]),before=source.pos.slice();
    const fit=roadEdges(job,chunk);
    if(!fit && process.env.KOOP_MAP_PACK!=='peninsula') continue;
    assert(fit);
    const out=fit(part,local);
    validate(out,part,local);
    let distance=Infinity;
    const {idx,pos:p}=out;
    for(let i=part.idx.length;i<idx.length;i+=6) {
      const a=3*idx[i],b=3*idx[i+1];
      if(!kind && out.col[a]<.3) continue;
      const x=p[a]+offset[0]-X,z=p[a+2]+offset[2]-Z,u=p[b]-p[a],v=p[b+2]-p[a+2];
      const t=Math.max(0,Math.min(1,-(x*u+z*v)/(u*u+v*v)));
      distance=Math.min(distance,Math.hypot(x+t*u,z+t*v));
    }
    if(process.env.KOOP_MAP_PACK==='peninsula') {
      assert(distance<limit,job.key+' '+distance);
      if(kind==='trail') {
        // The only evidence for this junction is across the boundary.
        assert.equal(roadEdges({...job,nbBufs:[]},chunk),undefined);
      }
    }
    const combined=roadFittings(job,chunk,[])(part,local);
    assert(combined.idx.length>=idx.length);
    assert(streetChannels(combined,true).tags.includes(-1));
    assert.deepEqual(source.pos,before);
    count++;
  }
  if(process.env.KOOP_MAP_PACK==='peninsula') assert.equal(count,examples.length);
  console.log('Dry road and pavement sections passed',count);
} finally {map.restore();}
