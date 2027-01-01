// Use the actual museum mesh, generated street data and collision code.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Scene } from 'three';
import { inspectGlb } from '../public/contribute/asset-checks.mjs';
import { decodeTerrainTile, ROOF_PALETTE } from '../src/chunk-format.js';
import { ChunkCollider, sampleTri } from '../src/streamer.js';
import { WORLD_STATIC } from '../scripts/lib/world-static.mjs';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { localLandmarkFiles } from './helpers/landmark-meshes.mjs';

const read=p=>readFileSync(new URL('../public/'+p,import.meta.url));
const json=p=>JSON.parse(read(p+'.json'));
const chunk=key=>Uint8Array.from(read('chunks/'+key+'.bin')).buffer;
const id='bank-of-korea';
const manifest=json('chunks/manifest'), doc=json('data/landmarks-meta');
assert.equal(doc.meta.filter(m=>m.id===id).length,1);
const {heights,n,x0,z0,cell,cover}=decodeTerrainTile(chunk('height_0_0'));
const heightAt=(x,z)=>sampleTri(heights,n,n,x0,z0,cell,x,z,cover);

const coll=new ChunkCollider();
let result;
globalThis.self={postMessage:m=>{result=m;}};
await import('../src/chunk-worker.js');
self.onmessage({data:{type:'init',grid:manifest.grid,tables:WORKER_TABLES,roofPalette:ROOF_PALETTE}});
const demBuf=chunk('height_0_0'), extraDemBufs=['1_0','0_1','1_1','-1_0','0_-1'].map(k=>chunk('height_'+k));
for(const i of [0,1]){
  self.onmessage({data:{type:'build',lod:'near',buffer:chunk('c_0_'+i),demBuf,extraDemBufs}});
  assert.equal(result.type,'built',result.message);
  coll.setRoad('0,'+i,result.road,result.roadSegs);
  coll.setChunk('0,'+i,result.coll);
}
delete globalThis.self;
const restore=localLandmarkFiles(), load=globalThis.fetch;
globalThis.fetch=async input=>(input.url??input)==='data/landmarks-meta.json'
  ? Response.json({...doc,meta:doc.meta.filter(m=>m.id===id)}) : load(input);
const {createLandmarkManager}=await import('../src/landmarks/index.js');
const lm=createLandmarkManager({scene:new Scene(),coll,heightAt,nearScale:()=>.6});


const e=lm.get(id), c=Math.cos(e.ry),s=Math.sin(e.ry);
assert.equal(e.ry,.639);
assert.ok(Math.abs(e.y-WORLD_STATIC.landmarkDemY[id])<.01);
assert.ok(Math.abs(heightAt(e.x,e.z)-e.y)<.005,'ground changes as landmark streams in');
assert.ok(JSON.stringify(e.coll).length<1500,'local collisions must be immediately available');
const pos=(u,d)=>({x:e.x+(u+3)*c+d*s,z:e.z-(u+3)*s+d*c});
const ray=new Raycaster();
ray.ray.direction.set(0,-1,0);
let steps=0,rays=0,step=0,gap=0;
function probe(path){
  let last;
  for(const [i,[u,d]] of path.entries()){
    const p=pos(u,d),{x,z}=p, ground=heightAt(x,z);
    const platform=lm.platformAt(x,z,last,1.2);
    assert.equal(platform,lm.platformAt(x,z,last,1.2,true),'NPC plane at '+[u,d]);
    const y=Math.max(ground,platform);
    assert.ok(!coll.push(p,.35,y+.5),'blocked at '+[u,d]);
    if(last!==undefined)step=Math.max(step,Math.abs(y-last));
    steps++;
    if(Number.isFinite(platform)){
      assert.equal(coll.roadAt(x,z),-Infinity,'existing path beneath '+[u,d]);
      if(e.nearLoaded && i%5===1){
        ray.ray.origin.set(x,e.y+1.72,z);
        const hit=ray.intersectObject(e.nearGroup)[0];
        assert.ok(hit,'missing granite at '+[u,d]);
        const offset=Math.abs(hit.point.y-y);
        assert.ok(offset<.03,'slab gap '+offset+' at '+[u,d]);
        gap=Math.max(gap,offset);
        rays++;
      }
    }
    last=y;
  }
}
function run(){
  // Central stairs, both curved approaches and the short upper flight.
  for(const u of [-.77,0,.77]){
    const path=Array.from({length:141},(_,k)=>[u,29.24-.08*k]);
    probe(path);
    probe(path.reverse());
    const p=pos(u,18.12);
    assert.ok(Math.abs(lm.platformAt(p.x,p.z)-e.y-.75)<.001);
    assert.ok(coll.hits(pos(u,17.42),.35),'museum doors');
  }
  for(const sign of [-1,1]){
    for(const d of [18.57,23.8])assert.ok(coll.hits(pos(3.23*sign,d),.35),'column');
    assert.ok(coll.hits(pos(8.86*sign,19.52),.35),'planted bed');
    // The high stone cheeks stay solid, with no new obstacle outside the approach.
    for(const r of [3.24,7.03]){
      const a=Math.PI/4;
      assert.ok(coll.hits(pos(sign*(4.54+(r+.65)*Math.sin(a)),28-r*Math.cos(a)-1.91*Math.sin(a)**2),.15));
    }
    for(const r of [4.08,5.135,6.10]){
      const path=[[sign*(5.19+r),26.31]];
      for(let i=0;i<96;i++){
        const a=Math.PI*(95.5-i)/192;
        path.push([sign*(4.54+(r+.65)*Math.sin(a)),28-r*Math.cos(a)-1.91*Math.sin(a)**2]);
      }
      for(let i=1;i<=26;i++)path.push([sign*4.54,28-r+(r-6.1)*i/26]);
      for(let i=1;i<=50;i++)path.push([sign*4.54*(1-i/50),21.90]);
      for(let i=1;i<=48;i++)path.push([0,21.90-.08*i]);
      probe(path);
      probe(path.reverse());
    }
  }
}
run();
const close=pos(0,31);
await lm.ensureNear(close);
lm.update(close);
restore();
assert.ok(e.nearLoaded && e.nearGroup.visible);
e.nearGroup.updateMatrixWorld(true);
run();
assert.ok(rays>300 && step<.17,'grade '+step+' rays '+rays);
const lamp=e.nearGroup.children.find(m=>m.material.name==='Night_Glow_Portico');
assert.ok(lamp.material.map&&lamp.material.emissiveMap);
assert.equal(lamp.material.emissiveIntensity,0);
lm.setTod({id:'night'});
assert.ok(lamp.material.emissiveIntensity>0);
const stats=inspectGlb(read(e.glb));
assert.equal(stats.drawCalls,6);
assert.ok(stats.ext.includes('EXT_meshopt_compression'));
assert.ok(stats.tris<26000 && stats.bytes<350000);
assert.deepEqual(stats.textures.map(t=>[t.w,t.h]),[[256,128],[256,128]]);

// The joints sit in the original plane behind the window reveals. Sample
// actual linear vertex colours to catch a flat export or lost contact bake.
function granite(u,y){
  const p=pos(u,32);
  ray.ray.origin.set(p.x,e.y+y,p.z);
  ray.ray.direction.set(-s,0,-c);
  const hit=ray.intersectObject(e.nearGroup)[0];
  assert.equal(hit.object.material.name,'Museum_granite');
  if(Math.abs(u)>7)assert.ok(Math.abs(hit.distance-14.85)<.01);
  const col=hit.object.geometry.attributes.color;
  const weights=hit.barycoord.toArray();
  return [hit.face.a,hit.face.b,hit.face.c].reduce((v,j,i)=>
    v+weights[i]*(.2126*col.getX(j)+.7152*col.getY(j)+.0722*col.getZ(j)),0);
}
for(const side of [-1,1]){
  const pier=side*7.42,shaft=side*3.23;
  assert.ok(granite(pier,4.89)<granite(pier,5.08)*.87,'cut granite joint');
  const middle=granite(shaft,4.25);
  for(const y of [2.35,6.68])assert.ok(granite(shaft,y)<middle-.025,'column contact');
}
lm.dispose();
console.log('Bank of Korea Museum',steps,'positions',rays,'mesh hits',
  'step',step.toFixed(4),'m max error',gap.toFixed(4),'m');
