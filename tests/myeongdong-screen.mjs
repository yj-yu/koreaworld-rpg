// The public screen is supported by the original retail building.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Scene, Vector3 } from 'three';
import { screenSite } from '../scripts/gen-myeongdong-screen.mjs';
import { inspectGlb } from '../public/contribute/asset-checks.mjs';
import { landmarkMeshes, localLandmarkFiles } from './helpers/landmark-meshes.mjs';
import { decodeTerrainOverview } from '../src/chunk-format.js';
import { ChunkCollider, pointInPoly } from '../src/streamer.js';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { planChunkSigns } from '../src/signs.js';
import { heightAt } from '../scripts/bake-props.mjs';
import '../scripts/lib/world-static.mjs';

const read=p=>readFileSync(new URL('../public/'+p,import.meta.url));
const bin=p=>Uint8Array.from(read('chunks/'+p+'.bin')).buffer;
const id='myeongdong-screen',path='models/heroes/'+id+'.glb';
const {p,x,z,high,dem}=screenSite();
const {meta}=JSON.parse(read('data/landmarks-meta.json'));
const candidates=meta.filter(m=>m.id===id||m.glb===path);
assert.equal(candidates.length,1);
const [hero]=candidates;
assert.ok(hero.inline && !hero.far && hero.approxDims && hero.walkableRoof);
assert.ok(!JSON.parse(read('data/world-static.json')).heroLandmarks.some(m=>m.id===id));
const stats=inspectGlb(read(path)),meshes=await landmarkMeshes(hero);
assert.equal(stats.drawCalls,2);
assert.ok(stats.tris<4200 && stats.bytes<104*1024);
assert.deepEqual(stats.textures.map(t=>[t.w,t.h]),[[512,256]]);
const restore=localLandmarkFiles();
const {createLandmarkManager}=await import('../src/landmarks/index.js');
const coll=new ChunkCollider();
const lm=createLandmarkManager({scene:new Scene(),coll});
restore();
const entry=lm.get(id);
assert.ok(Math.hypot(entry.x-x,entry.z-z,entry.y-dem)<.004);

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
const baked=send({type:'build',lod:'near',buffer:bin('c_0_0'),demBuf:bin('height_0_0'),
  extraDemBufs:['height_-1_0','height_0_-1','height_-1_-1'].map(bin)});
coll.setChunk('0,0',baked.coll);
const mass=baked.coll.filter(b=>!b.in&&b.pts&&pointInPoly(x,z,b.pts));
assert.equal(mass.length,1);
const [body]=mass;
assert.deepEqual(Array.from(body.pts),p.flat());
assert.ok(Math.abs(body.top-high-dem)<.003);
assert.equal(coll.roofAt(376,373,Infinity),body.top);
const local=(u,y,v)=>new Vector3(u-x,y,v-z);
const ray=(o,d)=>new Raycaster(o,d).intersectObjects(meshes,false)[0];
const hit=ray(local(373,high+11,379),new Vector3(0,-1,0));
assert.ok(Math.abs(coll.roofAt(373,379,Infinity)-hit.point.y-dem)<.05);
for(const [u,v] of hero.coll[0].pts)assert.ok(pointInPoly(u+x,v+z,body.pts));
const signs=planChunkSigns(JSON.parse(read('chunks/s_0_0.json')),
  {blds:baked.coll,shop:baked.shop,pip:pointInPoly,heightAt,maxSigns:1200})
  .filter(([f,t])=>pointInPoly(f[0]+t*f[8]-f[6]*.5,f[1]+t*f[9]-f[7]*.5,body.pts));
assert.ok(signs.length>=14 && signs.some(row=>row[8]==='스타벅스'));
for(const [f,t,w,,lo,hi] of signs){
  const dir=new Vector3(-f[6],0,-f[7]);
  for(const a of [t-w,t,t+w])for(const h of [lo,hi]){
    const o=local(f[0]+f[8]*a+f[6]*2,h-dem,f[1]+f[9]*a+f[7]*2);
    const hit=ray(o,dir);
    assert.ok(!hit || hit.distance>2.03,'sign blocked');
  }
}
const neighbours=baked.coll.filter(b=>b.pts&&!b.in&&b!==body&&b.x0<389&&b.x1>362&&b.z0<393&&b.z1>366);
const q=new Vector3();
for(const m of meshes){
  const pos=m.geometry.getAttribute('position');
  for(let i=0;i<pos.count;i++){
    q.fromBufferAttribute(pos,i).applyMatrix4(m.matrixWorld);
    const u=q.x+x,v=q.z+z;
    assert.ok(Math.hypot(q.x,q.z)<hero.r && q.y+dem-heightAt(u,v)>4.1);
    if(q.y>high+.02)assert.ok(pointInPoly(u,v,body.pts),'screen overhang');
    for(const b of neighbours)assert.ok(q.y+dem>b.top||!pointInPoly(u,v,b.pts));
  }
}
const glow=meshes.find(m=>m.material.emissiveMap);
assert.equal(glow.material.map.source,glow.material.emissiveMap.source);
assert.equal(glow.material.emissiveMap.channel,1);
for(const u of [368.5,374,379.25])for(const h of [high+1.3,high+7.97]){
  const front=ray(local(u,h,361),new Vector3(0,0,1));
  const back=ray(local(u,h,397),new Vector3(0,0,-1));
  assert.ok(front.object===glow && front.uv.x<.5 && front.uv1.x>.5 && front.uv1.y<.565);
  assert.ok(back && back.object!==glow,'the blank metal return must stay opaque');
}
console.log('Myeongdong screen',signs.length,'clear signs',stats.drawCalls,'draws',stats.tris,'triangles',stats.bytes,'bytes');
