// Real source colliders, independent projected-road heights and UV axes.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { encodeChunk } from '../src/chunk-format.js';
import { ChunkCollider,initTerrainOverview } from '../src/streamer.js';
import { localWorker } from '../tools/pc/world/local-worker.mjs';
import { manifest,openMap } from '../tools/pc/world/terrain.mjs';
import { cutPaint,streetChannels } from '../tools/pc/world/road-surface.mjs';
import { roadCovers } from '../tools/pc/world/road-covers.mjs';
import { roadInsets } from '../tools/pc/world/road-insets.mjs';
import { places } from '../tools/pc/world/visits.mjs';
import { KIND } from '../public/props-ext/road-covers.js';

const f=a=>Float32Array.from(a),utc=Date.UTC(2026,8,12);
function example(tag=1152,low=false) {
  return {pos:f([0,10,0,0,10,20,20,10.1,20,20,9.95,0]),idx:Uint32Array.of(0,1,2,0,2,3),
    uv:new Float32Array(8),col:f(Array(4).fill([low?-64:0,.5,.2]).flat()),
    norm:f(Array(4).fill([0,1,0]).flat()),detail:f(Array(4).fill(tag))};
}
const row=(kind,x=10,z=10,yaw=.61)=>({kind,x,z,y:10.05,c:Math.cos(yaw),s:Math.sin(yaw),
  length:KIND[kind][0],width:KIND[kind][1]});
const sample=(m,rows=[row(0)])=>roadInsets({tx:0,tz:0,coll:{hasRoad:(x,z)=>x||z?null:m}},rows);
for(const r of [row(0),row(1),row(2)]) {
  const part=sample(example(),[r]),low=sample(example(1152,true),[r]);
  assert.deepEqual(part.idx,low.idx);
  const {idx,pos:p,uv,finish}=part;
  let area=0;
  for(let i=0;i<p.length/3;i++) {
    assert.equal(finish[2*i],0);
    assert.equal(finish[2*i+1],96+r.kind);
    const a=(uv[2*i]-.5)*r.length,b=(uv[2*i+1]-.5)*r.width;
    assert(Math.abs(r.x+a*r.c+b*r.s-p[3*i])<1e-5);
    assert(Math.abs(r.z-a*r.s+b*r.c-p[3*i+2])<1e-5);
    assert(Math.abs(low.pos[3*i+1]+.025-p[3*i+1])<1e-5);
  }
  for(let i=0;i<idx.length;i+=3) {
    const a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3;
    const x=(p[a]+p[b]+p[c])/3,z=(p[a+2]+p[b+2]+p[c+2])/3,y=(p[a+1]+p[b+1]+p[c+1])/3;
    const road=x<z?10+x*.005:10-x*.0025+z*.0075;
    assert(Math.abs(y-road-.002)<1e-5);
    area+=((p[b+2]-p[a+2])*(p[c]-p[a])-(p[b]-p[a])*(p[c+2]-p[a+2]))*.5;
  }
  const expected=r.kind===0 ? 8*.435**2*Math.sin(Math.PI/8) : r.length*r.width;
  assert(Math.abs(area-expected)<1e-5);
  assert.deepEqual(sample(example(),[r,r]),part);
}
for(const tag of [-1,.052,1,2,3,6]) assert.equal(sample(example(tag)),null);
assert.equal(sample({...example(),idx:Uint32Array.of(0,1,2)}),null);
assert.equal(sample(example(),[row(1,0,5)]),null);
assert.deepEqual(roadCovers({tx:0,tz:0,roadsByChunk:new Map()}),[]);
const base={tx:0,tz:0,coll:{hasRoad:(x,z)=>x||z?null:example()}};
const nearby=encodeChunk(-1,0,[],[{c:3,w:7,flags:0,pts:[0,16,25,16]}]);
const distant=encodeChunk(-1,0,[],[{c:3,w:7,flags:0,pts:[0,30,25,30]}]);
const unrelated=roadInsets({...base,roadNeighbours:[distant]},[row(0)]);
assert.deepEqual(unrelated,sample(example()));
assert.equal(roadInsets({...base,roadNeighbours:[nearby]},[row(0)]),null);
const crossing=example();
const above={...crossing,pos:crossing.pos.map((v,i)=>v+(i%3===1?4:0))};
assert.deepEqual(roadInsets({...base,existing:[{part:above}]},[row(0)]),unrelated);
assert.equal(roadInsets({...base,existing:[{part:crossing}]},[row(0)]),null);

function verify({pos:p,norm,uv,idx,siteTags},visual,tx,tz,stats) {
  const bytes=p.length/3*56+idx.byteLength+16;
  assert(bytes<1_000_000,tx+','+tz+' KWM bytes '+bytes);
  const counts=[0,0,0],areas=[0,0,0];
  for(let j=0;j<p.length/3;j++) {
    assert.equal(siteTags[2*j],32);
    assert([96,97,98].includes(siteTags[2*j+1]));
    assert(uv[2*j]>=0 && uv[2*j]<=1 && uv[2*j+1]>=0 && uv[2*j+1]<=1);
    assert(norm[3*j+1]>.98 && Math.abs(Math.hypot(norm[3*j],norm[3*j+1],norm[3*j+2])-1)<1e-6);
  }
  let max=0;
  for(let j=0;j<idx.length;j+=3) {
    const a=idx[j]*3,b=idx[j+1]*3,c=idx[j+2]*3;
    const k=siteTags[idx[j]*2+1]-96;
    assert.equal(k,siteTags[idx[j+1]*2+1]-96);
    assert.equal(k,siteTags[idx[j+2]*2+1]-96);
    const area=((p[b+2]-p[a+2])*(p[c]-p[a])-(p[b]-p[a])*(p[c+2]-p[a+2]))*.5;
    assert(area>1e-8,JSON.stringify([tx,tz,j,k,area,...[a,b,c].map(i=>[...p.slice(i,i+3)])]));
    counts[k]++;
    areas[k]+=area;
    const x=(p[a]+p[b]+p[c])/3+tx*1000,z=(p[a+2]+p[b+2]+p[c+2])/3+tz*1000;
    const y=(p[a+1]+p[b+1]+p[c+1])/3;
    const h=visual.roadAt(x,z);
    const diff=Math.abs(y-h-.002);
    assert(diff<.0005,[tx,tz,x,z,y,h,k].join(','));
    max=Math.max(diff,max);
  }
  for(let i=0;i<3;i++) {
    const expected=i===0 ? 8*.435**2*Math.sin(Math.PI/8) : KIND[i][0]*KIND[i][1];
    assert(Math.abs(areas[i]-stats.kinds[i]*expected)<.02);
    assert.equal(counts[i]===0,stats.kinds[i]===0);
  }
  return {bytes,max};
}

const pack=process.env.KOOP_MAP_PACK,map=await openMap();
const country=process.argv.includes('--country');
// Placement counts from the unmodified web selectors run with the same
// four owner chunks and locally loaded school-zone tables. The offline
// Chungnam sample has no eligible ironwork.
const basic=new Set(['seoul','busan','gyeonggi','gyeongbuk','jeju']);
const expected={
  seoul:[683,683],busan:[960,1025],daegu:[1042,680],incheon:[438,640],
  gwangju:[1115,991],daejeon:[460,370],ulsan:[112,60],sejong:[236,310],
  gyeonggi:[955,1211],gangwon:[442,247],chungbuk:[172,18],chungnam:[0,41],
  jeonbuk:[351,396],jeonnam:[659,506],gyeongbuk:[474,466],gyeongnam:[308,160],
  jeju:[857,870]
};
const total={tiles:0,selected:0,accepted:0,kinds:[0,0,0],triangles:0,maxBytes:0,maxError:0};
try {
  const file=new URL('../public/'+manifest.terrain.overview,import.meta.url);
  initTerrainOverview(manifest.grid,Uint8Array.from(readFileSync(file)).buffer);
  const send=await localWorker(manifest);
  for(const {key,site:{tile:[tx,tz]}} of places) {
    if(!country && !basic.has(key)) continue;
    await map.prepare(tx,tz);
    const coll=new ChunkCollider(),visual=new ChunkCollider(),roadsByChunk=new Map();
    const original=[],roadNeighbours=new Set();
    for(const x of [tx*2,tx*2+1]) for(const z of [tz*2,tz*2+1]) {
      const job={id:1,...await map.cell(x,z,'near')},chunk=await send(job,'built');
      const id=x+','+z,{road,roadSegs}=chunk;
      for(const buf of job.nbBufs??[]) roadNeighbours.add(buf);
      coll.setChunk(id,chunk.coll,chunk.bounds);
      coll.setRoad(id,road,roadSegs);
      if(!road?.detail) continue;
      roadsByChunk.set(id,roadSegs);
      original.push([road,road.pos.slice(),road.idx.slice()]);
      const display=cutPaint(road),pos=display.pos.slice();
      streetChannels(display,true,pos);
      visual.setRoad(id,{...display,pos},roadSegs);
    }
    const stats={},ctx={tx,tz,coll,roadsByChunk,korea:map.korea,utc,roadNeighbours};
    const entries=roadCovers(ctx,stats);
    if(!pack || pack==='peninsula') assert.equal(stats.selected,expected[key][pack?1:0],key);
    if(!pack && key==='chungnam') {
      assert.deepEqual(entries,[]);
      total.tiles++;
      continue;
    }
    assert.equal(entries.length,1,key);
    assert.equal(entries[0].key,'road-covers');
    assert(stats.accepted>0 && stats.accepted<=stats.selected);
    const {bytes,max}=verify(entries[0].part,visual,tx,tz,stats);
    if(key==='gyeongbuk') assert.deepEqual(roadCovers(ctx),entries);
    for(const [road,pos,idx] of original) {
      assert.deepEqual(road.pos,pos);
      assert.deepEqual(road.idx,idx);
    }
    total.tiles++;
    total.selected+=stats.selected;
    total.accepted+=stats.accepted;
    stats.kinds.forEach((n,i)=>total.kinds[i]+=n);
    total.triangles+=entries[0].part.idx.length/3;
    total.maxBytes=Math.max(total.maxBytes,bytes);
    total.maxError=Math.max(total.maxError,max);
  }
  map.survey?.check();
} finally {map.restore();}
assert.equal(total.tiles,country?17:5);
assert(total.kinds.every(n=>n>0));
console.log('Road inserts checked',total);

