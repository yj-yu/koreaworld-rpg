// Compare the three-sample excavation with the uncut plaza. Exercise the
// actual near worker, glass rail, walkable apron and both UV channels.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Scene, Vector3 } from 'three';
import sharp from 'sharp';
import { yunseulSite } from '../scripts/gen-yunseul-manridong.mjs';
import { bakeRow, fitYunseulFixtures } from '../scripts/bake-props.mjs';
import { retailMesh } from '../scripts/lib/myeong-retail.mjs';
import { verifyGlbBuffer } from '../scripts/lib/glb-watermark.mjs';
import { inspectGlb } from '../public/contribute/asset-checks.mjs';
import { landmarkMeshes, localLandmarkFiles } from './helpers/landmark-meshes.mjs';
import { decodeChunk, decodeTerrainOverview, decodeTerrainTile, encodeTerrainTile } from '../src/chunk-format.js';
import { ChunkCollider } from '../src/streamer.js';
import { WORKER_TABLES } from '../src/worker-tables.js';
import '../scripts/lib/world-static.mjs';

const read=p=>readFileSync(new URL('../public/'+p,import.meta.url));
const bin=p=>Uint8Array.from(read('chunks/'+p+'.bin')).buffer;
const id='yunseul-manridong',path='models/heroes/'+id+'.glb';
const site=yunseulSite(),{x,z,dem,original,terrain}=site;
const tile=bin('height_-1_1'),uncut=decodeTerrainTile(tile),t=decodeTerrainTile(tile);
for(const [u,v,a,b] of [[-840,1200,33.3,26],[-830,1200,30.5,25.8],[-830,1210,30.7,25.6]]){
  const i=(v-t.z0)/t.cell*t.n+(u-t.x0)/t.cell;
  assert.ok(Math.abs(t.heights[i]-b)<.001);
  uncut.heights[i]=a;
}
const before=encodeTerrainTile(uncut),after=new Map();
site.fitHeight(after);
assert.ok(Buffer.from(tile).equals(after.get('chunks/height_-1_1.bin')));
for(let i=0;i<720;i++){
  const a=i*Math.PI/360;
  for(const r of [19.1,20,22,25,28,32]){
    const p=[r*Math.cos(a),r*Math.sin(a)];
    assert.equal(terrain(...p),original(...p),'escapes plaza');
  }
}

const {meta,farShapes}=JSON.parse(read('data/landmarks-meta.json'));
const matches=meta.filter(m=>m.id===id||m.glb===path||m.name?.includes('서울을 비추는 만리동'));
assert.equal(matches.length,1);
const [hero]=matches;
assert.ok(hero.inline && !hero.far && !farShapes[id] && hero.approxDims && hero.walkSlope);
assert.ok(hero.plat.length<90 && hero.coll.length===1);
assert.equal(JSON.parse(read('i18n/en.json'))[hero.name],'Yoonseul, Manridong Reflecting Seoul');
for(const panelOpacity of [-1,0,1,Infinity,NaN]){
  assert.throws(()=>retailMesh(id,x,z,{panelOpacity}),/panel opacity/);
}
const glb=read(path),stats=inspectGlb(glb),mark=verifyGlbBuffer(glb);
assert.ok(mark.passed && mark.mode==='layer1+layer2');
assert.equal(stats.drawCalls,3);
assert.ok(stats.tris<9000 && stats.bytes<238*1024);
assert.deepEqual(stats.textures.map(t=>[t.w,t.h]),[[512,512]]);
const meshes=await landmarkMeshes(hero);
const restore=localLandmarkFiles();
const {createLandmarkManager}=await import('../src/landmarks/index.js');
const coll=new ChunkCollider(),lm=createLandmarkManager({scene:new Scene(),coll});
restore();
const entry=lm.get(id);
assert.ok(Math.hypot(entry.x-x,entry.z-z,entry.y-dem)<.004);
assert.equal(entry.footprints.length,1);
const url=new URL('../src/chunk-worker.js',import.meta.url);
let result;
globalThis.self={postMessage:m=>{result=m;},location:{href:url.href}};
await import(url.href);
function send(data){
  self.onmessage({data});
  assert.notEqual(result.type,'error',result.message);
  return result;
}
send({type:'init',overview:decodeTerrainOverview(bin('terrain_overview')),
  tables:WORKER_TABLES,grid:JSON.parse(read('chunks/manifest.json')).grid});
const build=demBuf=>send({type:'build',lod:'near',buffer:bin('c_-2_2'),demBuf,
  extraDemBufs:['height_-2_1','height_-1_0','height_-2_0'].map(bin)});
const a=build(before),b=build(tile);
assert.ok(a.roadSegs.length>100);
assert.deepEqual(b.roadSegs,a.roadSegs,'changed road matching or clearance');
assert.deepEqual(b.road.pos,a.road.pos,'changed downstream street geometry');
assert.deepEqual(b.coll,a.coll,'neighbouring parcel changed');
assert.deepEqual(b.trees0Mats,a.trees0Mats);
assert.deepEqual(b.trees1Mats,a.trees1Mats);
const hut=decodeChunk(bin('c_-2_2')).buildings[45].pts;
for(let j=0;j<hut.length;j+=2){
  const p=[hut[j]-x,hut[j+1]-z];
  assert.ok(Math.hypot(...p)>19.1);
  assert.equal(terrain(...p),original(...p));
}
coll.setChunk('-2,2',b.coll);
const old=new ChunkCollider();
old.setChunk('-2,2',a.coll);
const downward=new Vector3(0,-1,0);
const cast=(u,v,y=9,dir=downward)=>new Raycaster(new Vector3(u,y,v),dir)
  .intersectObjects(meshes,false)[0];
// These two OSM points occupy different surfaces. Replaying the original
// fixture bake must leave the louvers clear and keep the fountain foot in stone.
const slots=JSON.parse(read('chunks/bake-meta.json')).names;
const park='park-drinking-fountain-illustrative-drain-grid',wc='public-toilet';
const local=rows=>rows.filter(r=>Math.hypot(r[1]-x,r[3]-z)<19.02 && [park,wc].includes(slots[r[0]]));
const runtime=local(JSON.parse(read('chunks/bake_-1_1.json')));
assert.deepEqual(runtime,local(JSON.parse(read('chunks/bake.json'))),'runtime fixture drift');
assert.equal(runtime.length,1);
const fountain=runtime[0],f0=[-821.77237,30.7,1216.26718,1.55],w0=[-823.55477,30.5,1206.93629,1.55];
const other=[-813.6,30.5,1206.9,1.55];
assert.deepEqual(fitYunseulFixtures(wc,[w0,other]),[other]);
assert.deepEqual(fitYunseulFixtures(park,[f0]).map(r=>bakeRow(slots.indexOf(park),r)),runtime);
const [,fx,fy,fz]=fountain;
const h=cast(fx-x,fz-z).point.y+dem;
assert.ok(h>=fy && h-fy<.1 && h-terrain(fx-x,fz-z)>.25,'water fountain footing');
assert.ok(Math.abs(lm.platformAt(fx,fz,Infinity,.25,true)-h)<.01);
let largest=0,walks=0,clear=0;
for(let i=0;i<96;i++){
  const angle=i*Math.PI/48,c=Math.cos(angle),s=Math.sin(angle);
  assert.ok(coll.hits({x:x+c*12.24,z:z+s*12.24},.27),'glass fence pass-through');
  let prev=Infinity;
  for(let j=0;j<=66;j++){
    const r=19.38-j*.1,u=r*c,v=r*s;
    const pos={x:x+u,z:z+v};
    if(j%4===0){
      const blocked=coll.hits(pos,.28);
      assert.equal(blocked,old.hits(pos,.28),'new walk blockage '+[i,j]);
      if(r<18.9)assert.ok(!blocked,'inner ring obstructed');
    }
    const y=Math.max(terrain(u,v),lm.platformAt(pos.x,pos.z,prev,.25,true));
    if(Number.isFinite(prev))largest=Math.max(largest,Math.abs(y-prev));
    prev=y;walks++;
    if(j===12||j===36||j===63){
      const hit=cast(u,v);
      assert.ok(hit && Math.abs(hit.point.y+dem-y)<.013,'surface mismatch '+[i,j,y,hit?.point.y+dem]);
      assert.ok(y>terrain(u,v)+.004,'terrain through paving');
      clear++;
    }
  }
}
assert.ok(largest<.08,'walk discontinuity '+largest);


// Check the actual steel slats, floor, lights and clear exterior. A shallow
// blue disc over the old terrain would fail the recess and illumination tests.
const end=20+glb.readUInt32LE(12);
const doc=JSON.parse(glb.subarray(20,end).toString());
const view=doc.bufferViews[doc.images[0].bufferView];
const start=end+8+(view.byteOffset||0);
const atlas=await sharp(glb.subarray(start,start+view.byteLength)).removeAlpha().raw().toBuffer();
const material=meshes.find(m=>m.material.emissiveMap);
const panes=meshes.filter(m=>m.material.transparent);
assert.ok(material && !material.material.transparent && panes.length===1);
assert.ok(panes[0].material.opacity>.12 && panes[0].material.opacity<.25);
function emission(hit){
  assert.equal(hit?.object.material.name,material.material.name);
  assert.ok(Math.abs(hit.uv1.x-hit.uv.x-.5)<.001);
  const j=3*(Math.floor(hit.uv1.y*512)*512+Math.floor(hit.uv1.x*512));
  return [...atlas.slice(j,j+3)];
}
const u=25.65/Math.hypot(25.65,17.1),v=17.1/Math.hypot(25.65,17.1);
const floorHit=cast(0,0);
assert.ok(Math.abs(dem+floorHit.point.y-28.08)<.01,'four-metre gallery lost');
const [r,g,blue]=emission(floorHit);
assert.ok(r>118 && r>g && g>blue);
const under=new Set();
for(let i=0;i<16;i++){
  const s=(i-7.5)*1.5;
  const hit=cast(-s*v,s*u);
  assert.ok(Math.abs(hit.point.y-hero.h)<.005,'slat missing '+i);
  if(i===15)continue;
  const gap=s+.75;
  under.add(cast(-gap*v,gap*u).point.y.toFixed(2));
}
assert.ok(under.size>=6,'missing stepped profile');
const ia=material.geometry.index,day=material.geometry.getAttribute('uv');
let lamps=0;
for(let i=0;i<ia.count;i+=3){
  const j=ia.getX(i);
  if(day.getX(j)*512>244 && day.getY(j)*512<20)lamps++;
}
assert.equal(lamps,280,'expected two triangles for each of 140 inset light strips');
const outside=cast(u*14,v*14,hero.h-.42,new Vector3(-u,0,-v));
assert.ok(outside.object===panes[0] && outside.distance>1.76 && outside.distance<1.91);
console.log('Yunseul',b.roadSegs.length,'road segments unchanged',walks,'walk heights',
  clear,'mesh contacts',largest.toFixed(3),'m maximum step',under.size,'levels sampled',
  stats.tris,'triangles',stats.bytes,'bytes',stats.drawCalls,'draws');
