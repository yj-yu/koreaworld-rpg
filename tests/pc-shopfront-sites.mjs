// Run with --country to check the original wall/porch and road meshes,
// sign plans, neighbouring markets and 17 inspection tiles in one worker.
import assert from 'node:assert/strict';
import { BoxGeometry } from 'three';
import { Document } from '@gltf-transform/core';
import { ChunkCollider } from '../src/streamer.js';
import { facesFromShop,placeSigns } from '../src/projecting-signs.js';
import { AWN,shape,stallAwning } from '../public/props/shop-alley-shapes.js';
import { canvasAt } from '../public/props/shop-alley-dress.js';
import { sitePlacement,siteRoads,solidSite } from '../tools/pc/world/site-geometry.mjs';
import { firstSite,siteFinish,sampleSites } from '../tools/pc/world/site-surfaces.mjs';
import { canvasMesh } from '../tools/pc/world/shopfront-canvas.mjs';
import { tileGeometry } from '../tools/pc/world/tile-geometry.mjs';
import { encodeMesh } from '../tools/pc/ue-mesh.mjs';
import { hasShopfrontSites,shopfrontRows,shopfrontSites } from '../tools/pc/world/shopfront-sites.mjs';

const utc=Date.UTC(2026,6,17,4),fail=()=>assert.fail('Unexpected terrain read');
const close=(a,b)=>assert(Math.abs(a-b)<.00015,a+' != '+b);
function context(x=100,z=100) {
  const tx=Math.floor(x/1000),tz=Math.floor(z/1000),key=Math.floor(x/500)+','+Math.floor(z/500);
  const coll=new ChunkCollider();
  const wall={x0:x-3,x1:x+3,z0:z-5,z1:z,k:3,top:12,pts:[x-3,z-5,x+3,z-5,x+3,z,x-3,z]};
  coll.setChunk(key,[wall]);
  const shop={pos:new Float32Array([x-2.25,0,z,x+2.25,0,z,x+2.25,4.2,z,x-2.25,4.2,z]),
    col:new Float32Array(12).fill(.3),norm:new Float32Array([0,0,1,0,0,1,0,0,1,0,0,1]),
    uv:new Float32Array([0,528,1,528,1,529,0,529])};
  return {tx,tz,coll,shop,key,wall,shops:new Map([[key,shop]]),roads:[],heightAt:()=>0};
}

// Compare every picked anchor to the game's undressed placements. The
// geometry is an elevation above this same wall, with no new footprint.
function original(ctx) {
  const {shops,coll,roads,heightAt:H}=ctx,rd=siteRoads(roads),placed=new Map();
  for(const [key,{pos,norm,col}] of shops) {
    const [i,j]=key.split(',').map(Number);
    const faces=facesFromShop({attributes:{position:{array:pos},normal:{array:norm},color:{array:col}}});
    for(const p of placeSigns({faces,bAt:sitePlacement(i,j,coll),rd,H})) {
      const x=p.x+Math.cos(p.yaw)*.25,z=p.z-Math.sin(p.yaw)*.25;
      placed.set([key,x,p.y,z].join('/'),p);
    }
  }
  return placed;
}
function checkRows(ctx,rows,reference=original(ctx)) {
  const seen=new Set();
  for(const it of rows) {
    const key=[it.key,it.x,it.y,it.z].join('/'),src=reference.get(key);
    assert(src && !seen.has(key),key);
    seen.add(key);
    assert.deepEqual(it.tint,canvasAt(src.x,src.z));
    close(it.width,(src.s[2]+2.4)/4-.9);
    close(it.nx,Math.cos(src.yaw));
    close(it.nz,-Math.sin(src.yaw));
    assert(it.open===1 || it.open===.12 || it.open>=.62 && it.open<.756);
    assert([0,1,2].includes(it.weave));
  }
}

function encoded(key,part) {
  const doc=new Document(),scene=doc.createScene();
  const add=tileGeometry(doc,doc.createBuffer(),scene,[0,0,0],true);
  add(key,'prop',siteFinish(part,utc));
  const [node]=scene.listChildren(),[primitive]=node.getMesh().listPrimitives();
  const bytes=encodeMesh(node,primitive);
  assert.equal(bytes.toString('ascii',0,4),'KWM1');
  assert.equal(bytes.readUInt32LE(4),part.pos.length/3);
  for(let v=0;v<part.pos.length/3;v++) {
    const p=16+v*bytes.readUInt32LE(12)*4;
    assert.equal(bytes.readFloatLE(p+24),part.uv[v*2]);
    assert.equal(bytes.readFloatLE(p+28),part.uv[v*2+1]);
    assert.equal(bytes.readFloatLE(p+32),part.finish[v*2]+firstSite);
    assert.equal(bytes.readFloatLE(p+36),part.finish[v*2+1]);
  }
  return bytes.length;
}

function verify(part,ctx) {
  const {pos,col,norm,uv,finish,idx}=part,rd=siteRoads(ctx.roads);
  assert(pos.length && idx.length && pos.every(Number.isFinite) && col.every(c=>c>=0 && c<=1));
  const mat=siteFinish(part,utc);
  let minimum=Infinity,cloth=0;
  for(let i=0;i<pos.length;i+=3) {
    const t=i/3*2;
    close(Math.hypot(norm[i],norm[i+1],norm[i+2]),1);
    const x=ctx.tx*1000+pos[i],z=ctx.tz*1000+pos[i+2];
    assert(!rd(x,z,0,5,0,1) && ctx.coll.kindAt(x,z)!==1,'carriageway at '+x+','+z);
    const gap=pos[i+1]-Math.max(ctx.heightAt(x,z),ctx.coll.sidewalkAt(x,z,2));
    minimum=Math.min(minimum,gap);
    assert(gap>2.2998,'insufficient headroom at '+x+','+z);
    assert.equal(mat.siteTags[t],finish[t]+firstSite);
    if(finish[t]===14) {
      cloth++;
      assert(uv[t]>=0 && uv[t]<=12 && uv[t+1]>.4 && uv[t+1]<=1.101);
      assert([0,1,2].includes(finish[t+1]));
    } else assert(finish[t]===0 && finish[t+1]===0);
  }
  assert(cloth && cloth<pos.length/3);
  for(let i=0;i<idx.length;i+=3) {
    const a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3;
    const u=pos[b]-pos[a],v=pos[b+1]-pos[a+1],w=pos[b+2]-pos[a+2];
    const x=pos[c]-pos[a],y=pos[c+1]-pos[a+1],z=pos[c+2]-pos[a+2];
    const X=v*z-w*y,Y=w*x-u*z,Z=u*y-v*x;
    assert(Math.hypot(X,Y,Z)>1e-7);
    for(const j of [a,b,c]) {
      assert.equal(finish[j/3*2],finish[a/3*2]);
      assert(X*norm[j]+Y*norm[j+1]+Z*norm[j+2]>0,'inverted metal or cloth normal');
    }
  }
  return minimum;
}

const ctx=context(),before=structuredClone([ctx.shops,ctx.coll.byChunk,ctx.roads]);
assert(!hasShopfrontSites(0,0));
assert(!hasShopfrontSites(1,0,ctx.shops) && hasShopfrontSites(0,0,ctx.shops));
assert.deepEqual(shopfrontSites({...ctx,tx:1,heightAt:fail}),[]);
const rows=shopfrontRows(ctx);
assert.equal(rows.length,1);
checkRows(ctx,rows);
const row=rows[0],source=shape(stallAwning,1),first=shopfrontSites(ctx);
assert.equal(first.length,1);
assert.equal(first[0].key,'shop-awnings-0_0');
assert.deepEqual(first,shopfrontSites({...ctx,utc}));
assert.deepEqual([ctx.shops,ctx.coll.byChunk,ctx.roads],before);
for(const open of [1,.715,.12]) for(const straight of [true,false]) {
  const item={...row,open,straight},part=canvasMesh([item],0,0);
  const low=verify(part,ctx);
  close(low,row.y+AWN.top-AWN.drop*open-AWN.hem+(straight?.012:0));
  assert(part.pos.length/3<source.v.length/4);
  // The panel edges at the full, middle and retracted roll positions
  // come from the same source kit and its vertex shader.
  for(const [x,y,z,,,,,,,tag] of source.v) {
    if(tag!==1 && tag!==2 || Math.abs(x)<AWN.L/2-.01) continue;
    const X=row.x+x*row.width/AWN.L,Y=row.y+y+AWN.drop*(1-open)*Math.min(1,Math.max(0,(z-.06)/.94));
    const Z=row.z+(z>.94?z-.94*(1-open):z>.1?.06+(z-.06)*open:z);
    assert(part.pos.some((v,i,p)=>i%3===0 && Math.hypot(v-X,p[i+1]-Y,p[i+2]-Z)<.0001));
  }
}

assert(encoded('shopfront',first[0].part)<7400);
assert.throws(()=>shopfrontSites({...ctx,heightAt:()=>{throw Error('cancel');}}),/cancel/);
assert.deepEqual(shopfrontSites(ctx),first);
const alternate=context(105,500);
assert.equal(shopfrontRows(alternate).length,1);
alternate.coll.setChunk('0,0',[{...alternate.wall,z0:500.1,z1:501,
  pts:[104,500.1,106,500.1,106,501,104,501]}]);
assert.deepEqual(shopfrontSites(alternate),[]);
const duplicate=context();
duplicate.shops.set('1,0',duplicate.shop);
assert.deepEqual(shopfrontSites(duplicate),first);
for(const change of [{k:7},{top:26},{porch:[100,100,1.6]}]) {
  const c=context();
  Object.assign(c.wall,change);
  assert.deepEqual(shopfrontSites(c),[]);
}
const low=context();
low.shop.pos[7]=low.shop.pos[10]=3.94;
assert.equal(original(low).size,1);
assert.deepEqual(shopfrontSites(low),[]);
const street={...ctx,roads:[{w:2,c:3,pts:[[80,102.02],[120,102.02]]}]};
assert.equal(original(street).size,1);
assert.deepEqual(shopfrontSites(street),[]);
const steep=context();
steep.coll.sidewalkAt=(x,z)=>x>101 && z>100.9?.22:-Infinity;
assert.deepEqual(shopfrontSites(steep),[]);
const sign=(lo,name='',floor=1)=>[[0,100,0,0,0,0,0,1,1,0],100,2,.25,lo,4,floor,1,name];
assert.deepEqual(shopfrontSites({...ctx,signs:[sign(3.21)]}),first);
for(const s of [sign(2.9),sign(2.8,'',5),sign(3.21,'카센터'),sign(3.21,'철물점')])
  assert.deepEqual(shopfrontSites({...ctx,signs:[s]}),[]);
const barrier=(key,x,y)=>solidSite(key,[{x,y,z:100.6,yaw:0,s:[.4,.4,.4],col:[1,1,1]}],
  new BoxGeometry(),0,0,()=>[0,0]);
for(const beam of [barrier('market-stalls',100,2.9),barrier('station-fronts',101,3),
  barrier('market-roofs',101,6)]) assert.deepEqual(shopfrontSites({...ctx,existing:[beam]}),[]);
assert.deepEqual(shopfrontSites({...ctx,existing:[barrier('market-stalls',105,2.9)]}),first);
console.log('[PASS] Original shop anchors, folding cloth, KWM1, roads, transom, workshop and market clearances');

if(process.argv.includes('--country')) {
  const {places}=await import('../tools/pc/world/visits.mjs');
  const {openMap,manifest}=await import('../tools/pc/world/terrain.mjs');
  const {localWorker}=await import('../tools/pc/world/local-worker.mjs');
  const {shopRooms}=await import('../tools/pc/world/shop-rooms.mjs');
  const {marketSites,hasMarketSites}=await import('../tools/pc/world/market-sites.mjs');
  const {stationSites,hasStationSites}=await import('../tools/pc/world/station-sites.mjs');
  const map=await openMap(),send=await localWorker(manifest);
  const times=[],styles=new Set();
  let active=0,count=0,verts=0,tris=0,bytes=0,min=Infinity;
  try {
    for(const {key,site,site:{tile:[tx,tz]}} of places) {
      await map.prepare(tx,tz);
      const coll=new ChunkCollider(),roads=[],roadsByChunk=new Map(),signs=[],shops=new Map();
      for(let x=2*tx;x<=2*tx+1;x++) for(let z=2*tz;z<=2*tz+1;z++) {
        const fronts={},job=await map.cell(x,z,'near',fronts);
        const chunk=await send({id:1,...job},'built'),cell=x+','+z;
        if(chunk.shop) {
          chunk.shop.rooms=shopRooms(chunk,job,manifest,send,fronts.rows,signs);
          shops.set(cell,chunk.shop);
        }
        coll.setChunk(cell,chunk.coll,chunk.bounds);
        coll.setRoad(cell,chunk.road,chunk.roadSegs);
        if(chunk.roadSegs?.length) {
          roadsByChunk.set(cell,chunk.roadSegs);
          roads.push(...chunk.roadSegs);
        }
      }
      let live,reference,ms=0;
      const sections=await sampleSites({tx,tz,map,utc,send,coll,roads,roadsByChunk,shops,signs},[
        [hasMarketSites,marketSites,hasMarketSites],[hasStationSites,stationSites,hasStationSites],
        [()=>hasShopfrontSites(tx,tz,shops),args=>{
          // Some faces extend outside their actual owner. The unfiltered
          // reference can request the neighbour's DEM, so evaluate it
          // inside sampleSites where its ground retry is still active.
          reference=original(args);
          live={...args,existing:[...args.existing]};
          const start=performance.now(),built=shopfrontSites(args);
          ms=performance.now()-start;
          return built;
        }]]);
      times.push(ms);
      const owner=sections.filter(s=>s.key.startsWith('shop-awnings-'));
      assert(owner.length<=4);
      if(!live) {
        assert.equal(owner.length,0);
        continue;
      }
      const picked=shopfrontRows(live);
      checkRows(live,picked,reference);
      assert.equal(new Set(picked.map(it=>it.key)).size,owner.length);
      assert(picked.length<=1500);
      if(picked.length) active++;
      count+=picked.length;
      for(const it of picked) styles.add(it.weave+':'+it.straight);
      const near=picked.filter(it=>Math.hypot(it.x-site.x,it.z-site.z)<100).length;
      if(key==='busan' || key==='jeju') assert(near>10,'missing shops near '+key);
      let size=0;
      for(const section of owner) {
        const {part}=section;
        assert.deepEqual(part.siteTags,siteFinish(part,utc).siteTags);
        min=Math.min(min,verify(part,live));
        verts+=part.pos.length/3;
        tris+=part.idx.length/3;
        size+=encoded(section.key,part);
      }
      bytes+=size;
      console.log(key,{shops:picked.length,near,sections:owner.length,ms:Math.round(ms),bytes:size});
    }
  } finally {map.restore();}
  assert.equal(times.length,17);
  assert(active>=15 && count>4500);
  assert.equal(styles.size,6);
  assert(verts<count*130 && bytes<count*7600);
  times.sort((a,b)=>a-b);
  console.log('[PASS] 17 original sites, all faces and UE channels checked',
    {active,count,verts,tris,bytes,min,medianMs:Math.round(times[8]),maxMs:Math.round(times.at(-1))});
}
