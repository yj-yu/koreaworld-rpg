// Static Unreal surfaces only. Exercise the real regional encoder, near
// geometry worker, shop planner and both map packs without game state.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BFLAG_GLASS,RFLAG_BRIDGE } from '../src/chunk-format.js';
import { initTerrainOverview } from '../src/streamer.js';
import { openMap,manifest } from '../tools/pc/world/terrain.mjs';
import { localWorker } from '../tools/pc/world/local-worker.mjs';
import { shopRooms } from '../tools/pc/world/shop-rooms.mjs';
import { places } from '../tools/pc/world/visits.mjs';
import { REGIONAL,VECTOR,buildingSources,buildingStreamer } from '../tools/pc/world/building-source.mjs';
import { buildingPicture,buildingPairs } from '../tools/pc/world/building-overlap.mjs';
import { occupancy,serviceBuildings,islandLights } from '../tools/pc/world/building-service.mjs';
import { exposedFaces } from '../tools/pc/world/building-surfaces.mjs';

function lot(source,pts,h=10,hEst=1) {
  const x=pts.filter((_,i)=>i%2===0),z=pts.filter((_,i)=>i%2===1);
  return {i:source,source,b:{k:3,pts,h,hEst},c:{pts,top:h,x0:Math.min(...x),x1:Math.max(...x),
    z0:Math.min(...z),z1:Math.max(...z)}};
}
const square=[0,0,10,0,10,10,0,10],available=()=>false;
const base=lot(REGIONAL,square),twin=lot(VECTOR,square);
const pair=(a,b,roads=[],occupied=available)=>buildingPairs([a,b],roads,null,occupied);
assert.equal(pair(base,twin)[0].overlap,100);
assert.equal(pair(base,lot(REGIONAL,square)).length,0);
assert.equal(pair(base,lot(VECTOR,[9,0,19,0,19,10,9,10])).length,0);
assert.equal(pair(base,lot(VECTOR,[1,1,4,1,4,4,1,4])).length,0);
assert.equal(pair(base,twin,[],c=>c===twin.c).length,0);
assert.equal(pair(lot(REGIONAL,square,10,0),lot(VECTOR,square,18,0)).length,0);
assert.equal(pair(base,lot(VECTOR,square,10,0))[0].primary.source,VECTOR);
const road={c:3,pts:[-10,5,20,5]};
assert.equal(pair(base,twin,[road]).length,0);
assert.equal(pair(base,twin,[{...road,flags:RFLAG_BRIDGE}]).length,1);
const hill=lot(VECTOR,square,8);
hill.c.top=30;
assert.equal(pair(base,hill).length,0);

function surface(pos,norm) {
  return {pos:new Float32Array(pos),norm:Float32Array.from(pos,(_,i)=>norm[i%3]),
    idx:Uint32Array.from({length:pos.length/3},(_,i)=>i)};
}
const roof=[0,10,0,0,10,10,10,10,0];
const double={wall:surface([...roof,...roof],[0,1,0])};
const one=exposedFaces(double,pair(base,twin));
assert.deepEqual([...one.wall.idx],[0,1,2],'Keep exactly one same-facing coplanar roof');
assert.deepEqual([...exposedFaces(double,pair(base,lot(VECTOR,square,10,0))).wall.idx],[3,4,5]);
assert.equal(double.wall.idx.length,6);
assert.equal(one.wall.pos,double.wall.pos);
const smaller=lot(VECTOR,[1,1,9,1,9,9,1,9],8);
const hidden={wall:surface([1,2,1,9,2,1,1,8,1],[0,0,-1])};
assert.equal(exposedFaces(hidden,pair(base,smaller)).wall.idx.length,0);
const court=lot(REGIONAL,[0,0,10,0,10,10,6,10,6,6,4,6,4,10,0,10]);
const visible={wall:surface([0,2,10,10,2,10,0,8,10],[0,0,1])};
assert.equal(pair(court,twin)[0].overlap,92);
assert.equal(exposedFaces(visible,pair(court,twin)),visible,'Wall spans an open courtyard');

const job={key:'0,0',lod:'near',ch:{roads:[]}},site={x:5,z:12};
const info={job,send:assert.fail,chunk:{}};
assert(occupancy({...info,rows:[[5,5,0,1,'test']]})(base.c));
assert(occupancy({...info,send:{signFaces:new Map([[job.key,[[5,5]]]])}})(base.c));
assert(occupancy({...info,signs:[[[5,0,0,0,0,0,0,0,1,0],1]]})(base.c));
assert(occupancy({...info,chunk:{shop:{pos:[0,0,0,10,0,0],rooms:[-1,15,0]}}})(base.c));
assert(occupancy(info)({...base.c,open:true}));
assert(occupancy(info)({...base.c,est:true}));
assert.equal(await serviceBuildings(info,site,[lot(VECTOR,square,10,0)],available),info.chunk);
assert.equal(await serviceBuildings(info,site,[{...base,b:{...base.b,flags:BFLAG_GLASS}}],available),info.chunk);
assert.equal(await serviceBuildings({...info,job:{...job,ch:{roads:[{...road,c:2,w:9}]}}},
  site,[base],available),info.chunk);

const pack=process.env.KOOP_MAP_PACK,country=process.argv.includes('--country');
const sample=new Set(['ulleung-dokdo-lighthouse','seogwipo-marado-lighthouse','wando-dangsa-old-lighthouse']);
const islands=islandLights.filter(s=>sample.has(s.id));
assert.equal(islands.length,3);
const sources=new Map();
const original=await openMap();
try {
  for(const {x,z} of islands) {
    const plain=await original.cell(Math.floor(x/500),Math.floor(z/500));
    assert.equal(buildingSources(plain.buffer),undefined);
    sources.set(plain.key,plain.buffer);
  }
} finally {original.restore();}

function tenants(shop) {
  const out=[];
  if(shop?.rooms) for(let i=0;i<shop.rooms.length;i+=12) if(shop.rooms[i]<-.5 || shop.rooms[i+1] || shop.rooms[i+2])
    out.push([shop.pos.slice(i,i+12),shop.uv.slice(i/12*8,i/12*8+8),shop.rooms.slice(i,i+12)]);
  return out;
}
const totals={chunks:0,buildings:0,service:0,bays:0,hidden:0,duplicates:0,tenants:0};
const map=await openMap(pack,buildingStreamer);
try {
  const file=new URL('../public/'+manifest.terrain.overview,import.meta.url);
  initTerrainOverview(manifest.grid,Uint8Array.from(readFileSync(file)).buffer);
  const send=await localWorker(manifest);
  async function check(x,z,light) {
    const fronts={},signs=[],g=await map.cell(x,z,'near',fronts),job={id:1,...g};
    const bytes=g.buffer.slice(0);
    if(sources.has(g.key)) assert.deepEqual(bytes,sources.get(g.key),'Source chunk unchanged');
    const chunk=await send(job,'built');
    if(chunk.shop) chunk.shop.rooms=shopRooms(chunk,g,manifest,send,fronts.rows,signs);
    const before=tenants(chunk.shop),mounts=structuredClone(signs),stats={};
    // structuredClone copies typed bytes but omits the worker's custom
    // points.h property. Check that source height independently.
    const heights=chunk.coll.map(c=>[c.pts.h,c.top]);
    const args={job,chunk,send,rows:fronts.rows,signs};
    const visual=await buildingPicture({...args,stats});
    assert.deepEqual(structuredClone(signs),mounts);
    assert.deepEqual(chunk.coll.map(c=>[c.pts.h,c.top]),heights);
    assert.deepEqual(g.buffer,bytes);
    assert.deepEqual(tenants(visual.shop),before);
    for(const name of ['coll','bounds','road','roadSegs','roadCells','trees0Mats','trees1Mats'])
      assert.equal(visual[name],chunk[name]);
    const saved=((chunk.shop?.pos.length??0)-(visual.shop?.pos.length??0))/12;
    assert(saved>=0);
    if(!stats.service) assert.equal(visual.shop,chunk.shop);
    if(!stats.service && !stats.hidden) assert.equal(visual,chunk);
    for(const key of ['wall','glass','det','shop']) if(visual[key]!==chunk[key] && visual[key]) {
      const {idx,pos,norm,col,uv}=visual[key];
      assert(idx.every(i=>i>=0 && i<pos.length/3));
      for(const field of [pos,norm,col,uv]) assert(field.every(Number.isFinite));
    }
    if(light) {
      assert(stats.service?.length>0);
      assert.equal(await buildingPicture({...args,job:{...job,lod:'mid'}}),chunk);
      const again=await buildingPicture(args);
      for(const key of ['wall','glass','det','shop']) assert.deepEqual(visual[key],again[key]);
      const s=visual.shop?.pos??[];
      for(let j=0;j<s.length;j+=12)
        assert(Math.hypot((s[j]+s[j+3])*.5-light.x,(s[j+2]+s[j+5])*.5-light.z)>65);
      if(light.id==='seogwipo-marado-lighthouse' && pack==='peninsula') {
        const pair=stats.pairs.find(p=>p.duplicate);
        assert(pair && Math.abs(pair.overlap-833.96)<.1 && pair.small>.94 && stats.hidden>0);
        const labels=buildingSources(job.buffer);
        assert.equal(labels[pair.regional],REGIONAL);
        assert.equal(labels[pair.vector],VECTOR);
        assert.equal(saved,20);
        assert(before.length>0);
      }
      if(light.id==='wando-dangsa-old-lighthouse' && pack==='peninsula') {
        assert.equal(stats.pairs.length,2);
        assert(stats.pairs.every(p=>!p.duplicate));
        assert.equal(stats.hidden,0);
      }
    }
    totals.chunks++;
    totals.buildings+=job.ch.buildings.length;
    totals.bays+=saved;
    totals.service+=stats.service?.length??0;
    totals.hidden+=stats.hidden??0;
    totals.duplicates+=stats.pairs?.filter(p=>p.duplicate).length??0;
    totals.tenants+=before.length;
  }
  for(const light of islands) await check(Math.floor(light.x/500),Math.floor(light.z/500),light);
  if(pack==='peninsula') assert.equal(totals.bays,26);
  if(!pack) {
    assert.equal(totals.bays,10);
    assert.equal(totals.duplicates,0);
  }
  for(const {key,site:{tile:[tx,tz]}} of places) {
    if(!country && !['daegu','seoul'].includes(key)) continue;
    const before={...totals};
    for(const x of [tx*2,tx*2+1]) for(const z of [tz*2,tz*2+1]) await check(x,z);
    assert.equal(totals.service,before.service,'No ordinary neighbourhood changes use');
    if(key==='daegu' && pack==='peninsula') assert(totals.hidden>before.hidden);
  }
  assert(totals.tenants>0);
  map.survey?.check();
} finally {map.restore();}
console.log('Original building surfaces checked',totals);
