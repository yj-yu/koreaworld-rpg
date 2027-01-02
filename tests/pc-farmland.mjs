// A portable replay of public/nature/farmland.js. --country checks the
// source chunk worker and full versus selective neighbours. --visit also
// bakes a pair of isolated seasonal visits without launching an editor.
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {inflateSync} from 'node:zlib';
import {Document} from '@gltf-transform/core';
import {CELL,TUNNELS,SHADE,TUNNEL,DIKE,SHED,SPAN,BALE,FILM,HEDGE,inMarsh} from '../public/nature/farmland-plan.js';
import {PAN,STORE} from '../public/nature/salt-pans.js';
import {RACK} from '../public/nature/drying-racks.js';
import {NET,ROOF,BARE} from '../public/nature/drying-sheds.js';
import {farmGeometry,farmLimit} from '../tools/pc/world/farmland-shapes.mjs';
import {sampleSites,siteFinish,firstSite} from '../tools/pc/world/site-surfaces.mjs';
import {tileGeometry} from '../tools/pc/world/tile-geometry.mjs';
import {encodeMesh} from '../tools/pc/unreal.mjs';
import * as THREE from 'three';
import {createFarmland} from '../public/nature/farmland.js';
import {farmBlocks,farmPieces,farmProvider} from '../tools/pc/world/farmland.mjs';
import {ChunkCollider} from '../src/streamer.js';
import {manifest,openMap} from '../tools/pc/world/terrain.mjs';
const {lat,lon,kx,kz}=manifest.origin;
async function original(ctx) {
  const {tx,tz,utc}=ctx,frames=[];
  const px=(tx+.5)*1000,pz=(tz+.5)*1000,scene=new THREE.Scene();
  const env={THREE,cover:ctx.coverAt,H:ctx.heightAt,free:()=>true,xz:(a,b)=>[(b-lon)*kx,(lat-a)*kz],
    json:async name=>JSON.parse(readFileSync('public/data/'+name)),
    unzip:async name=>Uint8Array.from(inflateSync(readFileSync('public/data/'+name))).buffer};
  const now=Date.now,keys=['__game','requestAnimationFrame','cancelAnimationFrame'];
  const old=keys.map(k=>Object.getOwnPropertyDescriptor(globalThis,k));
  const collider={extra:[]};
  let api;
  try {
    Date.now=()=>utc;
    Object.assign(globalThis,{__game:{streamer:{roadWaysAround:()=>ctx.roads,collider}},
      requestAnimationFrame:f=>frames.push(f),cancelAnimationFrame:()=>{}});
    api=createFarmland(env,scene);
    const ready=({x,z})=>Math.floor(x/1000)===tx && Math.floor(z/1000)===tz;
    api.tick(px,pz,ready,null,0);await new Promise(resolve=>setImmediate(resolve));
    api.tick(px,pz,ready,null,0);
    for(let n=0;frames.length;n++){if(n>2000)throw Error('unbounded update');frames.shift()();}
    const result=[...scene.userData.farms.blocks.values()].filter(b=>b.farm);
    api.tick(0,0,ready,null,0);
    assert.equal(collider.extra.length,0);
    assert.equal(scene.userData.farms.blocks.size,0);
    return result;
  } finally {
    api?.dispose();
    Date.now=now;
    keys.forEach((k,i)=>old[i]?Object.defineProperty(globalThis,k,old[i]):delete globalThis[k]);
  }
}

const winter=Date.UTC(2026,0,17),summer=Date.UTC(2026,6,20),autumn=Date.UTC(2026,8,12);
const flat=(tx,tz,utc=winter)=>({tx,tz,utc,coverAt:()=>11,heightAt:()=>15,
  roads:[],roadsByChunk:new Map(),coll:new ChunkCollider()});
const sort=(p,q)=>p.x-q.x || p.z-q.z || p.kind-q.kind || p.yaw-q.yaw;
const crops=new Set();
let referenceCount=0;

function validate(part,ctx,terrain=false) {
  const {pos,col,idx,norm,uv,finish}=part,n=pos.length/3;
  assert(n>0 && n<=farmLimit && idx.length<=6*n && idx.length%3===0);
  assert(idx.every(i=>i<n) && col.every(c=>c>=0 && c<=1));
  const tagged=siteFinish(part,ctx.utc),doc=new Document(),scene=doc.createScene();
  tileGeometry(doc,doc.createBuffer(),scene,[0,0,0],true)('farm','prop',tagged);
  const node=scene.listChildren()[0],mesh=encodeMesh(node,node.getMesh().listPrimitives()[0]);
  assert.equal(mesh.toString('ascii',0,4),'KWM1');
  assert.equal(mesh.readUInt32LE(4),n);
  for(let i=0;i<n;i++) {
    const k=finish[2*i]-15,l=finish[2*i+1],u=uv[2*i],v=uv[2*i+1];
    crops.add(k);
    assert(k>=0 && k<=11 && k!==TUNNELS && Number.isInteger(k));
    assert(l>=0 && l<=1 && (!l || k===TUNNEL || k===SPAN));
    assert(Number.isFinite(u+v) && Math.abs(Math.hypot(norm[3*i],norm[3*i+1],norm[3*i+2])-1)<1e-5);
    assert.equal(mesh.readFloatLE(16+56*i+32),k+15+firstSite);
    assert.equal(mesh.readFloatLE(16+56*i+36),l);
    for(let j=0;j<2;j++) assert.equal(mesh.readFloatLE(16+56*i+24+j*4),uv[2*i+j]);
    const x=ctx.tx*1000+pos[3*i],y=pos[3*i+1],z=ctx.tz*1000+pos[3*i+2];
    assert(Number.isFinite(x+y+z) && Math.abs(pos[3*i]-500)<620 && Math.abs(pos[3*i+2]-500)<620);
    if(!terrain) continue;
    const cover=ctx.coverAt(x,z);
    assert((cover===11 || cover===12 && (k===PAN || k===STORE)) && !inMarsh(x,z),'non-farm cover at '+[x,z,k]);
    assert(!ctx.coll.kindAt(x,z) && !ctx.centreCollider?.kindAt(x,z),'road at '+[x,z,k]);
    assert(!ctx.coll.hits({x,z},.25),'building at '+[x,z,k]);
    const ground=ctx.heightAt(x,z);
    assert(y>ground-1 && y<ground+7.2,'ground at '+[x,z,k,ground,y]);
  }
  return mesh.length;
}

async function sources() {
  for(const [x,z] of [[32,225],[118,186],[183,128],[43,164],[-64,276]]) {
    const ctx=flat(x,z),plan=farmBlocks(ctx),base=await original(ctx);
    const expected=base.flatMap(b=>b.pieces.filter(p=>p.kind!==TUNNELS)).sort(sort);
    const got=farmPieces(ctx,plan);
    assert.equal(base.length,plan.blocks.length);
    assert.deepEqual(got.slice().sort(sort),expected);
    referenceCount+=got.length;
    const result=farmGeometry(got,ctx,plan.day);
    assert.equal(result.length,1);
    validate(result[0].part,ctx);
    assert.deepEqual(farmGeometry(got,ctx,plan.day),result);
    assert.equal(ctx.coll.extra.length,0);
  }
  // Haean greens and the persimmon houses of Namjang-dong. Changing
  // crop loads must not remove the roof, its posts or an empty rack.
  for(const [tx,tz,kind] of [[102,-80,NET],[101,125,ROOF]]) {
    for(const utc of [Date.UTC(2026,10,18),summer]) {
      const ctx=flat(tx,tz,utc),plan=farmBlocks(ctx),base=await original(ctx);
      const rows=farmPieces(ctx,plan).filter(p=>p.kind===kind || p.lead);
      assert.deepEqual(rows.slice().sort(sort),base.flatMap(b=>b.pieces.filter(p=>p.kind===kind || p.lead)).sort(sort));
      assert(rows.some(p=>p.kind===kind));
      assert(rows.some(p=>p.lead));
      for(const p of rows) if(p.lead) {
        assert(rows.includes(p.lead));
        assert.equal(p.count>=BARE,utc===summer);
      }
      validate(farmGeometry(rows,ctx,plan.day)[0].part,ctx,true);
      const blocked={...ctx,coverAt:()=>3};
      assert.deepEqual(farmPieces(blocked,plan),[]);
      referenceCount+=rows.length;
    }
  }
  for(const [tx,tz] of [[0,0],[-41,449],[-54,-160]]) {
    const ctx=flat(tx,tz);
    ctx.coverAt=ctx.heightAt=()=>assert.fail('unrelated terrain');
    assert.deepEqual(farmBlocks(ctx).blocks,[]);
  }
  const ctx=flat(32,225);
  assert.equal(farmBlocks({...ctx,coverAt:()=>3}).blocks.length,0);
  assert.equal(farmBlocks({...ctx,heightAt:x=>.45*x}).blocks.length,0);
  const tiles=[ctx,{...ctx,tx:33},{...ctx,tz:226},{...ctx,tx:33,tz:226}],seen=new Set();
  for(const tile of tiles) for(const b of farmBlocks(tile).blocks) {
    const key=b.i+','+b.j;
    assert(!seen.has(key));
    seen.add(key);
    assert.equal(Math.floor(b.x/1000),tile.tx);assert.equal(Math.floor(b.z/1000),tile.tz);
  }
  const first=x=>Math.ceil(x*1000/CELL-.5);
  for(let i=first(32);i<first(34);i++) for(let j=first(225);j<first(227);j++)
    assert(seen.has(i+','+j),'missing edge owner');
  assert.equal(seen.size,(first(34)-first(32))*(first(227)-first(225)));
  const before=Date.UTC(2026,0,1)+165*86400000-9*3600000;
  assert.equal(farmBlocks({...ctx,utc:before-1}).day,164);
  assert.equal(farmBlocks({...ctx,utc:before}).day,165);
}

function seasonAndClearance() {
  const ctx=flat(32,225),b=farmBlocks(ctx).blocks[3];
  const {x,z}=b,owners=[];
  for(const [farm,kind,day] of [['spans',SPAN,130],['tunnels',TUNNEL,130],['cattle',SHED,2],
    ['film',FILM,30],['salt',PAN,200],['orchard',HEDGE,106],['ginseng',SHADE,80],
    ['racks',RACK,22],['rice',DIKE,210]]) {
    const plan={day,blocks:[{...b,farm,region:{...b.region,fruit:0,lit:.8}}]};
    const raw=farmPieces(ctx,plan);
    assert(raw.some(p=>p.kind===kind),farm);
    const result=farmGeometry(raw,ctx,day);
    validate(result[0].part,ctx,true);
    if(kind===SPAN) assert(result[0].part.finish.some((n,i)=>i%2 && n>0));
    if(kind===HEDGE) {
      const leaves=farmGeometry(raw,ctx,180)[0].part;
      assert.notDeepEqual(leaves.col,result[0].part.col);
      assert.notDeepEqual(farmGeometry(raw,ctx,2)[0].part.pos,leaves.pos);
    }
    if(kind===FILM || kind===RACK) assert.equal(farmPieces(ctx,{...plan,day:195}).length,0);
    if(kind===DIKE) assert(!raw.some(p=>p.kind===BALE));
    if(kind===TUNNEL) owners.push(plan);
  }
  const [plan]=owners,road={pts:[[x-200,z],[x+200,z]],w:8,c:2};
  const wall={x0:x-8,x1:x+8,z0:z-78,z1:z+78,pts:new Float32Array([x-8,z-78,x+8,z-78,x+8,z+78,x-8,z+78])};
  const key=Math.floor(x/500)+','+Math.floor(z/500);
  ctx.roads.push(road);ctx.roadsByChunk.set(key,[road]);ctx.coll.setChunk(key,[wall]);
  const wet={...ctx,coverAt:(a,b)=>b>z+82?3:11};
  const pieces=farmPieces(wet,plan);
  assert(pieces.length>0);
  for(const p of pieces) {
    assert.equal(Math.abs(p.yaw),0);
    assert(Math.abs(p.z-z)>=p.w*.5+road.w*.5+1.6);
    assert(Math.abs(p.x-x)>=p.l*.5+10 || Math.abs(p.z-z)>=p.w*.5+80);
    assert(p.z+p.w/2<=z+82);
  }
  validate(farmGeometry(pieces,wet,plan.day)[0].part,wet,true);
  assert.equal(ctx.coll.byChunk.get(key)[0],wall);
  assert.equal(ctx.coll.extra.length,0);
}

async function country() {
  const {localWorker}=await import('../tools/pc/world/local-worker.mjs');
  const {fitStreetTrees}=await import('../tools/pc/world/tree-clearance.mjs');
  const {places}=await import('../tools/pc/world/visits.mjs');
  const points=[...places.map(p=>[...p.site.tile,autumn]),
    ...[[118,186],[183,128],[43,164],[-45,285],[23,-72],[-21,281],[-26,107],
      [100,261],[-64,276]].map(p=>[...p,winter])];
  const times=[],owners=new Set(),kinds=new Set();
  let active=0,fast=0,full=0,vertices=0,tris=0,maxBytes=0;
  const map=await openMap();
  try {
    const send=await localWorker(manifest);
    for(const [tx,tz,utc] of points) {
      await map.prepare(tx,tz);
      const source=await map.ground(tx,tz),trees=[];
      const test=farmProvider(tx,tz,source,trees);
      if(!test[0]()) {
        assert.deepEqual(await sampleSites({tx,tz,map:null},[test]),[]);
        continue;
      }
      const coll=new ChunkCollider(),roads=[],roadsByChunk=new Map();
      for(let i=0;i<2;i++) for(let j=0;j<2;j++) {
        const row=await send({id:1,...await map.cell(tx*2+i,tz*2+j,'near')},'built');
        coll.setChunk(row.key,row.coll,row.bounds);
        coll.setRoad(row.key,row.road,row.roadSegs,row.roadCells);
        if(row.roadSegs?.length) roadsByChunk.set(row.key,row.roadSegs);
        roads.push(...row.roadSegs??[]);
        map.clearTrees(row);fitStreetTrees(row);
        for(const m of [row.trees0Mats,row.trees1Mats]) for(let k=0;k<(m?.length||0);k+=16)
          trees.push({location:[(tz*1000-m[k+14])*100,(m[k+12]-tx*1000)*100],scale:[Math.abs(m[k+5])]});
      }
      const nearby=new Map();
      const base={tx,tz,utc,map,coll,roads,roadsByChunk};
      const before=coll.byChunk.size,roadCount=roads.length;
      let captured;
      const record=async(...args)=>{
        const row=await send(...args);
        assert(!nearby.has(row.key),'duplicate owner '+row.key);
        nearby.set(row.key,row);
        return row;
      };
      // A later height-only site (e.g. overhead wires) need not force
      // generation of complete building meshes for road direction.
      const heightOnly=[()=>true,ctx=>{
        assert.equal(ctx.coll,coll);
        assert.equal(ctx.roads,roads);
        assert(Number.isFinite(ctx.heightAt(tx*1000+500,tz*1000+500)));
        return [];
      }];
      const begin=performance.now(),result=await sampleSites({...base,send:record},[test,heightOnly]);
      const time=performance.now()-begin,quick=nearby.size;
      fast+=quick;
      nearby.clear();
      const [near,build,reach]=farmProvider(tx,tz,source,trees);
      const actual=await sampleSites({...base,send:record},[[near,ctx=>{
        captured=ctx;
        return build(ctx);
      },reach]]);
      assert.deepEqual(result,actual,'direction shortcut changed geometry at '+[tx,tz]);
      full+=nearby.size;
      const start=performance.now();
      const reused=await sampleSites({...base,nearby,send:()=>assert.fail('cached owner rebuilt')},
        [farmProvider(tx,tz,source,trees)]);
      const warm=performance.now()-start;
      times.push(warm);
      assert.deepEqual(reused,actual);
      assert.equal(coll.byChunk.size,before);
      assert.equal(roads.length,roadCount);
      assert.equal(coll.extra.length,0);
      if(!actual.length) continue;
      assert.equal(actual.length,1);
      active++;
      const [{part}]=actual;
      const bytes=validate(part,captured,true);
      vertices+=part.pos.length/3;tris+=part.idx.length/3;maxBytes=Math.max(maxBytes,bytes);
      const outputs=new Set();
      for(let i=0;i<part.finish.length;i+=2) {
        const kind=part.finish[i]-15;
        kinds.add(kind);outputs.add(kind);
      }
      for(const owner of farmBlocks(captured).blocks) {
        const key=owner.i+','+owner.j;
        assert(!owners.has(key),'duplicate field across tiles');
        owners.add(key);
      }
      console.log([tx,tz].join('_'),[...outputs].join(','),part.idx.length/3,'triangles,',quick,
        'neighbours,',Math.round(time),'ms live,',warm.toFixed(1),'ms with ring');
    }
    for(const k of [TUNNEL,BALE,SHADE,DIKE,FILM,HEDGE]) assert(kinds.has(k));
    assert(fast<full);
    console.log('[PASS]',points.length,'sites,',active,'with farms,',vertices,'vertices,',tris,'triangles,',
      maxBytes,'max bytes,',fast,'of',full,'neighbours built,',Math.max(...times).toFixed(1),'ms max with ring');
  } finally {map.restore();}
}

function inspectRegion(stem) {
  const meta=JSON.parse(readFileSync(stem+'.json'));
  assert.equal(meta.estimated,true);assert.equal(meta.referenceOnly,true);
  const sites=meta.localSites.filter(s=>s.key==='farmland');
  assert.equal(sites.length,1);
  const bytes=readFileSync(stem+'.kwr'),kinds=new Set(),ground=[];
  const hash=b=>createHash('sha256').update(b).digest('hex');
  assert.equal(bytes.toString('ascii',0,4),'KWR1');
  let offset=16,farm;
  for(let i=0;i<bytes.readUInt32LE(12);i++) {
    const surface=bytes.readUInt32LE(offset),len=bytes.readUInt32LE(offset+4);
    const mesh=bytes.subarray(offset+8,offset+8+len);
    offset+=8+len;
    assert.equal(mesh.toString('ascii',0,4),'KWM1');
    const n=mesh.readUInt32LE(4),stride=56;
    if(surface===0) {
      const xyz=Buffer.alloc(n*12);
      for(let j=0;j<n;j++) mesh.copy(xyz,j*12,16+stride*j,28+stride*j);
      ground.push(hash(xyz));
    }
    if(surface!==7 || mesh.readFloatLE(48)<firstSite+15 || mesh.readFloatLE(48)>firstSite+26) continue;
    assert.equal(farm,undefined);
    assert.equal(mesh.readUInt32LE(8),sites[0].triangles*3);
    farm=hash(mesh);
    for(let j=0;j<n;j++) kinds.add(mesh.readFloatLE(48+j*stride)-firstSite-15);
  }
  assert.equal(offset,bytes.length);
  assert(farm && kinds.has(DIKE));
  assert.equal(ground.length,meta.neighbours?9:1);
  return {ground,farm,kinds};
}

async function visit() {
  const {buildRegion,liveRegions}=await import('../tools/pc/world/region.mjs');
  const dir=mkdtempSync(join(tmpdir(),'koop-farms-')),stem=join(dir,'-45_285');
  const queue=liveRegions();
  try {
    const {inputs}=await buildRegion(-45,285,dir,true,null,winter);
    const sample=inspectRegion(stem);
    assert(sample.kinds.has(BALE) && sample.kinds.has(FILM));
    for(const path of ['tools/pc/world/farmland.mjs','tools/pc/world/farmland-shapes.mjs',
      'tools/pc/world/site-surfaces.mjs','public/nature/farmland.js','public/nature/farmland-plan.js',
      'public/nature/farmland-shapes.js','public/data/nature/farmland.json','public/data/nature/salt-pans.json'])
      assert(inputs?.includes(path),'missing input '+path);
    await buildRegion(-45,285,dir,false,null,winter);
    const first=inspectRegion(stem);
    assert(sample.ground.includes(first.ground[0]));
    assert(first.kinds.has(BALE) && first.kinds.has(FILM));
    await queue.build(-45,285,dir,summer);
    const second=inspectRegion(stem);
    assert(!second.kinds.has(BALE) && !second.kinds.has(FILM));
    assert.notEqual(first.farm,second.farm);
    assert.deepEqual(first.ground,second.ground);
    await queue.build(-45,285,dir,winter);
    assert.deepEqual(inspectRegion(stem),first);
    console.log('[PASS] seasonal inspection, one-shot build, live return, unchanged terrain and tracked inputs');
  } finally {
    await queue.stop();
    rmSync(dir,{recursive:true,force:true});
  }
}

await sources();
seasonAndClearance();
assert.deepEqual([...crops].sort((a,b)=>a-b),[0,1,2,3,4,5,7,8,9,10,11]);
console.log('[PASS]',referenceCount,'source farm pieces, seasons, site channels, tile edges and clearances');
if(process.argv.includes('--country')) await country();
if(process.argv.includes('--visit')) await visit();
