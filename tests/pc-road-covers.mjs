// Real source colliders, independent projected-road heights and UV axes.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { encodeChunk } from '../src/chunk-format.js';
import * as THREE from 'three';
import { ChunkCollider,createRoadQueries,initTerrainOverview } from '../src/streamer.js';
import { localWorker } from '../tools/pc/world/local-worker.mjs';
import { manifest,openMap } from '../tools/pc/world/terrain.mjs';
import { cutPaint,streetChannels } from '../tools/pc/world/road-surface.mjs';
import { coverRows,roadCovers } from '../tools/pc/world/road-covers.mjs';
import { roadInsets } from '../tools/pc/world/road-insets.mjs';
import { places } from '../tools/pc/world/visits.mjs';
import { createRoadCovers,KIND } from '../public/props-ext/road-covers.js';
import { createSpeedHumps } from '../public/props-ext/speed-humps.js';
import { createFurnitureTiles } from '../public/props-ext/road-furniture-tiles.js';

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

// Replay the browser's actual time-sliced selectors on the same four owner
// chunks. openMap already supplies the offline fetch used by both games.
function sourceReplay() {
  const scene=new THREE.Scene(),frames=[],intervals=[],source={manifest};
  const furniture=createFurnitureTiles(async name=>{
    const reply=await fetch('data/'+name);
    if(!reply.ok) throw Error(name);
    return name.endsWith('.json')?reply.json():reply.arrayBuffer();
  },()=>{});
  const fake={__game:source,document:{baseURI:new URL('../public/',import.meta.url).href},
    requestAnimationFrame:f=>frames.push(f),setInterval:f=>{intervals.push(f);return f;},
    clearInterval:()=>{},reportError:e=>{throw e;}};
  const old=Object.keys(fake).map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]);
  Object.assign(globalThis,fake);
  scene.userData.mappedHumpRows=(a,b)=>furniture.rows('hump',a*500,b*500,a*500+500,b*500+500);
  const humps=createSpeedHumps({THREE},scene),plates=createRoadCovers({THREE},scene);
  async function read({tx,tz,coll,roadsByChunk,korea}) {
    const loaded=new Map([...roadsByChunk].map(([id,rs])=>[id,{lod:'near',rs}]));
    source.streamer={collider:coll,korea,...createRoadQueries(loaded),
      isChunkLoaded:(a,b)=>loaded.has(a+','+b)};
    const x=tx*1000+500,z=tz*1000+500;
    furniture.follow(x,z);
    // Move the school-zone watcher to this site before querying any street.
    source.st={pos:{x,z}};
    intervals.find(f=>f.name==='follow')();
    delete source.st;
    await new Promise(resolve=>setImmediate(resolve));
    const rows=[];
    for(let a=tx*2;a<tx*2+2;a++) for(let b=tz*2;b<tz*2+2;b++) {
      if(!roadsByChunk.get(a+','+b)?.length) continue;
      let chunk;
      for(let turn=0;turn<4096 && !chunk;turn++) {
        chunk=scene.userData.roadCoverRows(a,b);
        if(!chunk) {
          assert(frames.length,'No pending work for '+a+','+b);
          frames.shift()(performance.now());
        }
      }
      assert(chunk,'Unfinished cover selection');
      for(const [x,y,z,yaw,kind,length,width] of chunk) if(kind<3)
        rows.push({x,y,z,c:Math.cos(yaw),s:Math.sin(yaw),length,width,kind});
    }
    return rows;
  }
  function close() {
    plates.dispose();humps.dispose();furniture.dispose();
    for(const [key,desc] of old) if(desc) Object.defineProperty(globalThis,key,desc); else delete globalThis[key];
  }
  return {read,close};
}

const pack=process.env.KOOP_MAP_PACK,map=await openMap();
const country=process.argv.includes('--country');
const basic=new Set(['seoul','busan','gyeonggi','gyeongbuk','jeju']);
const total={tiles:0,selected:0,accepted:0,kinds:[0,0,0],triangles:0,maxBytes:0,maxError:0};
let replay;
try {
  const file=new URL('../public/'+manifest.terrain.overview,import.meta.url);
  initTerrainOverview(manifest.grid,Uint8Array.from(readFileSync(file)).buffer);
  const send=await localWorker(manifest);
  replay=sourceReplay();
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
    const expected=await replay.read(ctx),actual=coverRows(ctx);
    assert.equal(stats.selected,expected.length,key);
    assert.equal(actual.length,expected.length,key);
    // The web overlay rides 18 mm above its road. Native ironwork is inset.
    actual.forEach((p,i)=>assert.deepEqual({...p,y:p.y+.018},expected[i],key+' row '+i));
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
} finally {replay?.close();map.restore();}
assert.equal(total.tiles,country?17:5);
assert(total.kinds.every(n=>n>0));
console.log('Road inserts checked',total);
