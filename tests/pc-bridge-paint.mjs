// A bare approach needs its original markings on the actual walking
// plane. An underpass, a raised span or a second crossing does not.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { encodeChunk,encodeTerrainTile } from '../src/chunk-format.js';
import { yardFittings } from '../tools/pc/world/yard-fittings.mjs';
import { ChunkCollider,decodeSurfaceTile,initTerrainOverview,sampleTri } from '../src/streamer.js';
import { approachOverlap,bridgePaint } from '../tools/pc/world/bridge-paint.mjs';
import { cutPaint,streetChannels } from '../tools/pc/world/road-surface.mjs';
import { roadFittings } from '../tools/pc/world/water-walks.mjs';
import { manifest,openMap } from '../tools/pc/world/terrain.mjs';
import { localWorker } from '../tools/pc/world/local-worker.mjs';
import { places } from '../tools/pc/world/visits.mjs';

const web=readFileSync(new URL('../data/shaders/streamer-shaders/road.1.1.glsl',import.meta.url),'utf8').replace(/\s/g,'');
for(const source of ['max(.145,island)','S(.075-aa,.075+aa,dCStud)','isOne>.5?3.2:3.15','isRbt>.5?4.4:8.','isRbt>.5?.45:.375'])
  assert(web.includes(source),'Check the source bridge markings for '+source);

const terrain=(h=13,c=0)=>encodeTerrainTile({tx:0,tz:0,
  heights:new Float32Array(105**2).fill(h),cover:new Uint8Array(105**2).fill(c)});
const job={lod:'near',demBuf:terrain()};
function sample({x=140,h=12.4,flags=33,d=1912,twice=false,control=0,walk}={}) {
  const pts=[],pos=[],uv=[],col=[],norm=[],detail=[],idx=[];
  for(let j=0;j<9;j++) {
    const z=140+j*3;
    pts.push([x,z]);
    for(const dir of [1,-1]) {
      pos.push(x+dir*11.9,h,z);norm.push(0,1,0);
      uv.push(dir*2.38,j*.6);col.push(.119,1,control);
      detail.push(d);
    }
    const k=j*2;
    if(j) idx.push(k-2,k-1,k,k-1,k+1,k);
  }
  if(twice) idx.push(...idx.slice());
  if(walk!==undefined) {
    // A thin fitted strip entirely between checks on the middle of the
    // road. Its owner has no separate centreline in the adjacent chunks.
    const a=detail.length;
    for(const [x,z] of [[143.67,144.4],[143.67,146.6],[143.91,146.6],[143.91,144.4]]) {
      pos.push(x,12.3,z);norm.push(0,1,0);
      uv.push(.1,.1);col.push(.17,.18,.16);detail.push(walk);
    }
    idx.push(a,a+1,a+2,a,a+2,a+3);
  }
  const road={pos:Float32Array.from(pos),uv:Float32Array.from(uv),col:Float32Array.from(col),
    detail:Float32Array.from(detail),idx:Uint32Array.from(idx),norm:Float32Array.from(norm)};
  return {tx:0,tz:0,road,roadSegs:[{f:flags,c:1,w:23.8,bridge:true,pts,ys:pts.map(()=>h)}],coll:[]};
}

function result(options={},changes={},anchor=[0,0,0],extra,mode='surface') {
  const chunk=sample(options),{road}=chunk,clearings=[];
  if(extra) chunk.roadSegs.push(extra);
  const before=structuredClone(chunk),stats={};
  const finish=bridgePaint({...job,...changes},chunk,stats,clearings,mode);
  const local=road.pos.map((v,i)=>v-anchor[i%3]);
  const view=finish?.(road,local);
  assert.deepEqual(chunk,before);
  if(!view) { assert.equal(clearings.length,0);return; }
  assert.equal(view.idx.length,road.idx.length+3*stats.triangles);
  assert(stats.triangles>0 && stats.vertices>0);
  assert.deepEqual(view.pos.slice(0,local.length),local);
  assert.deepEqual(view.idx.slice(0,road.idx.length),road.idx);
  const {tags}=streetChannels(view,true);
  const {pos,uv,idx}=view;
  let area=0;
  for(let j=road.idx.length;j<idx.length;j+=3) {
    const a=idx[j]*3,b=idx[j+1]*3,c=idx[j+2]*3;
    const s=(pos[b+2]-pos[a+2])*(pos[c]-pos[a])-(pos[b]-pos[a])*(pos[c+2]-pos[a+2]);
    assert(s>0);
    area+=s*.5;
    for(const k of idx.subarray(j,j+3)) {
      assert(k>=road.detail.length && k<view.detail.length);
      assert.equal(tags[2*k],1912);assert.equal(tags[2*k+1],1);
      const x=pos[3*k]+anchor[0],z=pos[3*k+2]+anchor[2],u=5*uv[2*k],v=5*uv[2*k+1];
      assert(Math.abs(pos[3*k+1]-13.002)<.0001);
      assert(Math.abs(x-140-u)<.0002 && Math.abs(z-140-v)<.0002);
      assert(Math.abs(u)<=11.9001 && v>=-.0001 && v<=24.0001);
      if(mode==='surface') continue;
      const magnitude=Math.abs(u);
      const stripe=Math.abs(magnitude-.145)<.0751 || Math.abs(magnitude-11.38)<.0851;
      const dash=[3.8,7.6].some(i=>Math.abs(magnitude-i)<.0751) &&
        (v%8<=3.0001 || v%8>7.9999);
      assert(stripe || dash,'No asphalt in the spaces between lines');
    }
  }
  // Two solid centre lines, two edges, four dashed dividers over 24 m.
  if(mode==='lines') assert(Math.abs(area-(.30+.34)*24-.15*4*9)<.01);
  else if(options.walk===undefined && !changes?.nbBufs && !extra) assert(Math.abs(area-23.8*24)<.01);
  return {view,clearings,area,stats};
}
const reference=result({},null,undefined,undefined,'lines');
const base=result(),shift=result({},null,[1000,0,-1000]);
assert(base.stats.triangles<reference.stats.triangles && base.stats.vertices<reference.stats.vertices);
assert.deepEqual(shift.view.uv,base.view.uv);
assert.deepEqual(shift.view.idx,base.view.idx);
assert.deepEqual(result({twice:true}).view.pos,base.view.pos);
const occupied=approachOverlap(base.clearings);
assert(occupied({x:140,z:151,s:[.1,.1,.1]}));
assert(occupied({x:152,z:151,yaw:Math.PI/4,s:[2,.1,.2]}));
assert(!occupied({x:154,z:151,s:[.1,.1,.1]}));
assert.equal(approachOverlap([]),undefined);
for(const options of [{flags:65},{flags:1},{flags:129},{flags:35},{h:18},{h:8},{x:9},
  {d:1912.25},{d:1913},{control:1}]) assert.equal(result(options),undefined);
for(const changes of [{demBuf:null},{lod:'mid'},{demBuf:terrain(13,3)},{demBuf:terrain(13,1)}])
  assert.equal(result({},changes),undefined);
const other={c:3,w:28,flags:0,pts:[110,152,170,152]};
assert.equal(result({},{nbBufs:[encodeChunk(1,0,[],[other])]}),undefined);
assert.equal(result({},null,[0,0,0],{...other,pts:[[110,152],[170,152]]}),undefined);
// A path, an actual sidewalk, a crossing pad and an unmarked lower lane
// must survive even when their centre misses the original point probes.
for(const walk of [.052,1,2,416]) {
  const section=result({walk});
  const touch=approachOverlap(section.clearings);
  assert(!touch({x:143.79,z:145.5,s:[.239,0,2.199]}));
  assert(touch({x:142.5,z:145.5,s:[.2,0,.2]}));
  assert(Math.abs(section.area-(23.8*24-.24*2.2))<.01,section.area);
}
const lane={c:7,w:1,flags:0,pts:[143,144,144,147]};
for(const section of [result({},{nbBufs:[encodeChunk(1,0,[],[lane])]}),
  result({},null,undefined,{...lane,pts:[[143,144],[144,147]]})]) {
  const touch=approachOverlap(section.clearings);
  assert(!touch({x:143.5,z:145.5,yaw:Math.atan2(1,3),s:[.9,0,3.1]}));
  assert(touch({x:146,z:145.5,s:[.2,0,.2]}));
}

// A bed, its soil and tree must leave together. The same pieces remain
// when the road is above, or when this bed is outside the approach.
const planted=x=>[[1.8,.55,1.8],[1.5,.02,1.5],[0,0,0]].map((s,i)=>({
  x,z:151,y:13.5,s,yaw:0,col:[.25,.3,.15],...(i===2&&{tree:[0,7,0]})
}));
const ctx={tx:0,tz:0,coll:new ChunkCollider(),coverAt:()=>0,heightAt:()=>13};
const yard=approach=>yardFittings({...ctx,approach},[...planted(140),...planted(158)],()=>false,'0_0');
const before=yard(),after=yard(occupied);
assert.equal(before.items.length,4);
assert.deepEqual(after.items,before.items.slice(2));
assert.equal(before.plants.length,2);
assert.deepEqual(after.plants,before.plants.slice(1));

// Sample the actual triangles in metres, independently of the projection
// algorithm. A ribbon can reset its V coordinate at a joint, so compare
// each point to the sheet with the same original UV there.
function sampler({pos,idx,uv,detail,col},start,anchor) {
  const sheets=[];
  for(let i=start;i<idx.length;i+=3) {
    const a=idx[i],b=idx[i+1],c=idx[i+2],tag=detail[a];
    if(tag<10 || tag%16!==8) continue;
    const x=pos[3*a]-anchor[0],z=pos[3*a+2]-anchor[2];
    const u=pos[3*b]-pos[3*a],v=pos[3*b+2]-pos[3*a+2];
    const p=pos[3*c]-pos[3*a],q=pos[3*c+2]-pos[3*a+2],det=u*q-v*p;
    if(Math.abs(det)<1e-9) continue;
    sheets.push({a,b,c,x,z,u,v,p,q,det,tag});
  }
  return (east,south)=>{
    const out=[];
    for(const {a,b,c,x,z,u,v,p,q,det,tag} of sheets) {
      const t=((east-x)*q-(south-z)*p)/det,s=((south-z)*u-(east-x)*v)/det;
      if(t<-.0001 || s<-.0001 || t+s>1.0001) continue;
      const mix=(arr,size,k)=>arr[size*a+k]*(1-t-s)+arr[size*b+k]*t+arr[size*c+k]*s;
      out.push({tag,height:mix(pos,3,1),u:mix(uv,2,0),v:mix(uv,2,1),r:mix(col,3,0)});
    }
    return out;
  };
}
const summary={tiles:0,owners:0,triangles:0,points:0,lanes:0,error:0};
function check(chunk,job,anchor,stats,finish,clearings) {
  const {road}=chunk,part=cutPaint(road);
  const local=part.pos.map((v,i)=>v-anchor[i%3]);
  const view=finish(part,local);
  if(!stats.triangles) return;
  const {pos,idx,detail,uv}=view,g=decodeSurfaceTile(job.demBuf);
  const old=idx.length-stats.triangles*3;
  const source=sampler(road,0,anchor),paving=sampler(view,old,[0,0,0]);
  const collision=new ChunkCollider();
  collision.setRoad(chunk.tx+','+chunk.tz,road,chunk.roadSegs);
  const sample=(x,z,h)=>{
    const y=sampleTri(g.heights,g.n,g.n,g.x0,g.z0,g.cell,x,z,g.cover);
    const diff=Math.abs(h-y-.002);
    assert(diff<.0001,[x,z,h,y].join(','));
    summary.error=Math.max(summary.error,diff);
    summary.points++;
  };
  const fit=approachOverlap(clearings);
  for(let i=old;i<idx.length;i+=3) {
    const tri=[idx[i],idx[i+1],idx[i+2]];
    const [a,b,c]=tri.map(v=>3*v);
    assert((pos[b+2]-pos[a+2])*(pos[c]-pos[a])>(pos[b]-pos[a])*(pos[c+2]-pos[a+2]));
    for(const v of tri) {
      assert(v>=detail.length-stats.vertices && detail[v]%16===8);
      assert(Number.isFinite(uv[2*v]) && Number.isFinite(uv[2*v+1]));
      sample(pos[3*v]+anchor[0],pos[3*v+2]+anchor[2],pos[3*v+1]);
    }
    const mean=k=>(pos[a+k]+pos[b+k]+pos[c+k])/3;
    const x=mean(0)+anchor[0],z=mean(2)+anchor[2];
    sample(x,z,mean(1));
    const avg=k=>(uv[2*tri[0]+k]+uv[2*tri[1]+k]+uv[2*tri[2]+k])/3;
    const top=collision.roadAt(x,z);
    assert(Number.isFinite(top) && mean(1)-top>=-.03 && mean(1)-top<=1.232,'shallow source only');
    assert.equal(collision.kindAt(x,z),1);
    assert(source(mean(0),mean(2)).some(face=>face.tag===detail[tri[0]] &&
      Math.abs(face.height-top)<.03 && Math.abs(face.u-avg(0))<.0002 &&
      Math.abs(face.v-avg(1))<.0002 && Math.abs(face.r-view.col[a])<1e-5),'lost original mapping');
    assert(fit({x,z,s:[.02,.12,.02]}));
  }
  const pack=process.env.KOOP_MAP_PACK;
  if(chunk.tx===334 && chunk.tz===-47 && ['peninsula','peninsula22','peninsula22v1'].includes(pack)) {
    const ref={},paint=bridgePaint(job,chunk,ref,[],'lines')(part,local);
    assert(ref.triangles>150 && ref.triangles>stats.triangles && ref.vertices>stats.vertices);
    for(let j=part.idx.length;j<paint.idx.length;j+=3) {
      const tri=paint.idx.subarray(j,j+3);
      const avg=(arr,n,k)=>tri.reduce((s,a)=>s+arr[a*n+k],0)/3;
      const x=avg(paint.pos,3,0),z=avg(paint.pos,3,2),y=avg(paint.pos,3,1);
      const u=avg(paint.uv,2,0),v=avg(paint.uv,2,1);
      assert(paving(x,z).some(p=>p.tag===paint.detail[tri[0]] && Math.abs(p.height-y)<.0001 &&
        Math.abs(p.u-u)<.0003 && Math.abs(p.v-v)<.0003),'moved line '+[x,z,y,u,v]);
      summary.lanes++;
    }
    // Non-painted pixels on the approach, plus two separate open spans.
    for(const [x,z,depth] of [[438.4444,606.1185,.849985],[436.8937,610.4975,.395442],
      [438.4013,599.1347,.584461],[439,603,.905111]]) {
      const hits=paving(x,z);
      assert.equal(hits.length,1);
      const y=collision.roadAt(x+anchor[0],z+anchor[2]);
      assert(Math.abs(hits[0].height-y-.002-depth)<.001,'changed deck elevation');
    }
    for(const [x,z] of [[437.122,615.9776],[439.2699,584.1164],[456,605]])
      assert.equal(paving(x,z).length,0,'projected outside the buried part');
  }
  const areas=[];
  const combined=roadFittings(job,chunk,areas)(part,local);
  assert.deepEqual(areas,clearings);
  // The same road must survive a second visit and composition with
  // water fittings. Only appended triangles can be new paint.
  assert.deepEqual(combined.pos.slice(-3*stats.vertices),pos.slice(-3*stats.vertices));
  summary.owners++;summary.triangles+=stats.triangles;
}

const country=process.argv.includes('--country'),map=await openMap();
try {
  const file=new URL('../public/'+manifest.terrain.overview,import.meta.url);
  initTerrainOverview(manifest.grid,Uint8Array.from(readFileSync(file)).buffer);
  const send=await localWorker(manifest);
  for(const {key,site:{tile:[tx,tz]}} of places) {
    if(!country && !['gangwon','chungbuk','jeju'].includes(key)) continue;
    const anchor=[tx*1000,0,tz*1000];
    await map.prepare(tx,tz);
    for(const x of [2*tx,2*tx+1]) for(const z of [2*tz,2*tz+1]) {
      const job={id:1,...await map.cell(x,z,'near')};
      const chunk=await send(job,'built'),stats={},clearings=[];
      const before=chunk.road?.pos.slice(),indices=chunk.road?.idx.slice();
      const f=bridgePaint(job,chunk,stats,clearings);
      if(f) check(chunk,job,anchor,stats,f,clearings);
      else assert.equal(clearings.length,0);
      assert.deepEqual(chunk.road?.pos,before);
      assert.deepEqual(chunk.road?.idx,indices);
      if(['peninsula','peninsula22','peninsula22v1'].includes(process.env.KOOP_MAP_PACK)) {
        if(x===334 && z===-47) {
          assert(stats.triangles>150);
          const active=approachOverlap(clearings);
          assert(active({x:167439,z:-23397,s:[1.8,.5,1.8]}));
          assert(!active({x:167439,z:-23351,s:[1.8,.5,1.8]}));
        } else assert(!f,key);
      }
    }
    summary.tiles++;
  }
} finally {map.restore();}
console.log('Bridge approach markings',summary);

