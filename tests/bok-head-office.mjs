// Use real bank and museum meshes, generated street data and collision code.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Scene, Vector3 } from 'three';
import { inspectGlb } from '../public/contribute/asset-checks.mjs';
import { decodeChunk, decodeHLOD, decodeTerrainOverview, decodeTerrainTile, ROOF_PALETTE } from '../src/chunk-format.js';
import { ChunkCollider, sampleTri } from '../src/streamer.js';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { WORLD_STATIC } from '../scripts/lib/world-static.mjs';
import { bokCanopy } from '../scripts/lib/bok-canopy.mjs';
import { localLandmarkFiles } from './helpers/landmark-meshes.mjs';

const read=p=>readFileSync(new URL('../public/'+p,import.meta.url));
const json=p=>JSON.parse(read(p+'.json'));
const chunk=key=>Uint8Array.from(read('chunks/'+key+'.bin')).buffer;
const id='bok-head-office', museum='bank-of-korea', X=152, Z=443;
const manifest=json('chunks/manifest'), doc=json('data/landmarks-meta');
const {heights,n,x0,z0,cell,cover}=decodeTerrainTile(chunk('height_0_0'));
const heightAt=(x,z)=>sampleTri(heights,n,n,x0,z0,cell,x,z,cover);
const Y=heightAt(X,Z);
const site=doc.meta.find(e=>e.id===id);
for(const k of [id,museum])assert.equal(doc.meta.filter(e=>e.id===k).length,1);
assert.equal(site.glb,'models/heroes/bok-head-office.glb');
assert.equal(WORLD_STATIC.landmarkDemY[id],Y);
assert.ok(doc.farShapes[id].length<=21);
assert.deepEqual(doc.skyline.walls[id].filter(Boolean),[1,4,4]);

// The 12 m podium is intentional. Its shops and its roof still exist.
const blocks=['0_0','0_1'].map(key=>decodeChunk(chunk('c_'+key)));
assert.equal(blocks[0].buildings[116].h,12);
assert.ok(json('chunks/s_0_0').some(([x,z,,,name])=>Math.hypot(x-X,z-Z)<2 && name.includes('한은본관점')));
assert.ok(!decodeHLOD(chunk('hlod')).some(b=>Math.hypot(b.cx-X,b.cz-Z)<4 || Math.hypot(b.cx-118,b.cz-481)<5));
// The curved Sogong building across the street has no oversized roof text.
assert.ok(!json('data/tower-names').some(([x,z])=>Math.hypot(x-265.3,z-443.2)<2));
const canopy=[4,182.5,46.7,443.2,.65], unrelated=[4,208,46.7,443.2,.65];
assert.equal(bokCanopy([unrelated,canopy]),1);
assert.throws(()=>bokCanopy([canopy,canopy]),/duplicate/);
assert.throws(()=>bokCanopy([[4,182.6,46.7,443.2,.65]]),/recheck/);
for(const k of ['bake','bake_0_0'])assert.equal(bokCanopy(json('chunks/'+k)),-1);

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
// A private lane hugs the old podium too closely on the NE bend.
// Compare passage with the actual original collision geometry, not an
// assumption that the source road is completely clear.
function drive(){
  const mask=[];
  for(const {pts} of [blocks[0].roads[36],blocks[1].roads[122]]){
    for(let i=0;i+3<pts.length;i+=2){
      const [x,z,bx,bz]=pts.subarray(i,i+4), dx=bx-x,dz=bz-z, len=Math.hypot(dx,dz);
      for(let d=0;d<len;d+=.5)for(const side of [-1.25,0,1.25]){
        mask.push(coll.hits({x:x+(dx*d-dz*side)/len,z:z+(dz*d+dx*side)/len},.93));
      }
    }
  }
  return mask;
}
const stock=drive();
const restore=localLandmarkFiles(), load=globalThis.fetch;
globalThis.fetch=async input=>(input.url??input)==='data/landmarks-meta.json'
  ? Response.json({...doc,meta:doc.meta.filter(m=>m.id===id || m.id===museum)}) : load(input);
const {createLandmarkManager}=await import('../src/landmarks/index.js');
const lm=createLandmarkManager({scene:new Scene(),coll,heightAt,nearScale:()=>.6});
const e=lm.get(id);
const after=drive();
assert.deepEqual(after,stock,'private access changed');
assert.ok(!e.nearLoaded && e.footprints.length===14);
assert.ok(Math.hypot(e.x-X,e.z-Z)<.001 && e.y===Y);
// The low tier should see both grounded silhouettes without fetching
// the near meshes at the map origin. Sample both the 10 and 100 m DEMs.
const origin={x:0,z:0};
await lm.ensureNear(origin);
lm.update(origin);
assert.ok(!e.nearLoaded && e.farMesh.visible);
const ov=decodeTerrainOverview(chunk('terrain_overview'));
const coarse=(x,z)=>sampleTri(ov.heights,ov.nx,ov.nz,ov.x0,ov.z0,ov.cell,x,z,ov.cover);
let clearance=Infinity;
for(const [,dx,bottom,dz,w,,d,a] of doc.farShapes[id].filter(row=>row[2]<1)){
  for(const side of [-1,1])for(const axis of [0,1])for(let i=0;i<=64;i++){
    const u=(axis?side:i/32-1)*w/2, v=(axis?i/32-1:side)*d/2;
    const x=X+dx+u*Math.cos(a)+v*Math.sin(a),z=Z+dz-u*Math.sin(a)+v*Math.cos(a);
    clearance=Math.min(clearance,Math.min(heightAt(x,z),coarse(x,z))-Y-bottom);
  }
}
assert.ok(clearance>.1 && clearance<.5);
e.farMesh.updateMatrixWorld(true);
const above=new Raycaster();
const peak=(object,x,z)=>{
  above.ray.origin.set(X+x,Y+85,Z+z);
  above.ray.direction.set(0,-1,0);
  return above.intersectObject(object)[0]?.point.y-Y;
};
const T=.646, c=Math.cos(T), s=Math.sin(T);
const pos=(u,v)=>({x:X+(u+11.72)*c+v*s,z:Z-(u+11.72)*s+v*c});
let paths=0, step=0;
function walk(){
  for(const u of [-3.22,0,3.22]){
    let last=Y;
    for(let i=0;i<=50;i++){
      const v=23-i*.08, p=pos(u,v), {x,z}=p;
      assert.ok(!coll.push(p,.35,heightAt(x,z)+.5),'blocked entrance '+[u,v]);
      const y=Math.max(heightAt(x,z),lm.platformAt(x,z,last));
      assert.equal(y,Math.max(heightAt(x,z),lm.platformAt(x,z,last,1.2,true)));
      step=Math.max(step,Math.abs(y-last));
      paths++; last=y;
    }
    assert.ok(Math.abs(last-Y-.47)<.002);
    assert.ok(coll.hits(pos(u+1.61,19.10),.3));
  }
  assert.ok(step<.17);
}
walk();
const close=pos(0,33);
await lm.ensureNear(close);
lm.update(close);
restore();
walk();
assert.ok(e.nearLoaded && e.nearGroup.visible && lm.get(museum).nearLoaded);
const meshes=e.nearGroup.children;
assert.equal(meshes.length,2);
for(const m of meshes){
  assert.ok(!m.material.transparent);
  for(const a of Object.values(m.geometry.attributes))assert.ok(a.array.every(Number.isFinite));
}
const glass=meshes.find(m=>m.material.roughness<.5);
assert.ok(meshes.every(m=>m.material.emissiveMap && m.material.emissiveIntensity===0));
lm.setTod({id:'night'});
assert.ok(meshes.every(m=>m.material.emissiveIntensity>=1));
const stats=inspectGlb(read(site.glb));
assert.ok(stats.ext.includes('EXT_meshopt_compression'));
assert.ok(stats.tris<12500 && stats.bytes<235*1024);
assert.equal(stats.drawCalls,2);
assert.deepEqual(stats.textures.map(t=>[t.w,t.h]),[[512,512],[512,512]]);

// Check the compressed treads and door glass, not just the platform records.
e.nearGroup.updateMatrixWorld(true);
for(const [x,z] of [[9.36,-7.06],[-34,38.1]]){
  const roof=peak(e.nearGroup,x,z), farRoof=peak(e.farMesh,x,z);
  assert.ok(roof>65 && Math.abs(farRoof-roof)<.01,'missing roof '+[x,z,roof,farRoof]);
}
const ray=new Raycaster();
for(const u of [-3.22,0,3.22]){
  for(const v of [19.2,20.1,20.6,21.04]){
    const {x,z}=pos(u,v);
    ray.ray.origin.set(x,Y+1.7,z);
    ray.ray.direction.set(0,-1,0);
    const y=ray.intersectObjects(meshes)[0]?.point.y;
    assert.ok(y>heightAt(x,z)+.02 && Math.abs(y-lm.platformAt(x,z))<.015,'buried step '+[u,v,y]);
  }
  const {x,z}=pos(u,22);
  ray.ray.origin.set(x,Y+1.7,z);
  ray.ray.direction.set(-s,0,-c);
  const face=ray.intersectObjects(meshes)[0];
  assert.ok(face.distance>3.28 && face.distance<3.42 && face.object===glass,'obstructed door');
}

// Keep even the annex fins and entrance roof away from access roads.
// These are game carriageway widths, not a field survey.
const segments=[];
for(const tile of blocks)for(const {pts,w} of tile.roads){
  for(let j=0;j+3<pts.length;j+=2){
    const [x,z,bx,bz]=pts.subarray(j,j+4);
    if(Math.min(x,bx)>200||Math.max(x,bx)<80||Math.min(z,bz)>540||Math.max(z,bz)<385)continue;
    const dx=bx-x,dz=bz-z;
    segments.push({x,z,dx,dz,n:dx*dx+dz*dz||1,half:w*.5});
  }
}
const margin=(px,pz)=>{
  let gap=Infinity;
  for(const {x,z,dx,dz,n,half} of segments){
    const t=Math.max(0,Math.min(1,((px-x)*dx+(pz-z)*dz)/n));
    gap=Math.min(gap,Math.hypot(px-x-dx*t,pz-z-dz*t)-half);
  }
  return gap;
};
let east=Infinity, west=Infinity, checked=0;
const p=new Vector3();
for(const m of meshes){
  const points=m.geometry.attributes.position;
  for(let i=0;i<points.count;i++){
    p.fromBufferAttribute(points,i).applyMatrix4(m.matrixWorld);
    if(p.y>Y+6)continue;
    checked++;
    const gap=margin(p.x,p.z);
    if(p.x<140)west=Math.min(gap,west);
    else east=Math.min(gap,east);
  }
}
// The SE façade returns just inside the existing corner, vertex 22.
// The annex has a wider margin at the western bend of the same drive.
const pts=blocks[0].buildings[116].pts;
const corner=margin(pts[44],pts[45]);
assert.ok(checked>500 && Number.isFinite(east+west));
assert.ok(corner>.6 && east>=corner && west>1.75,'access margin '+[corner,east,west]);
lm.dispose();
console.log('Bank of Korea',stock.length,'drive samples unchanged,',paths,'walk samples, max step',step.toFixed(3),
  'm, far skirt',clearance.toFixed(3),'m, min roadway margin (m)',east.toFixed(2),west.toFixed(2),
  stats.tris,'triangles,',stats.bytes,'bytes');
