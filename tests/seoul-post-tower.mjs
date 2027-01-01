// A monolithic extrusion or a stale HLOD box fills the V between the two
// glazed wings at the Bank of Korea junction. Check the shipped buffers,
// the actual mesh and its fallback from the same lines of sight.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { PNG } from 'pngjs';
import { Box3, DoubleSide, Raycaster, Scene, Vector3 } from 'three';
import { decodeChunk, decodeHLOD, decodeTerrainOverview, decodeTerrainTile } from '../src/chunk-format.js';
import { ChunkCollider, sampleTri, pointInPoly } from '../src/streamer.js';
import { createRealChunkReader } from './helpers/real-chunks.mjs';
import { landmarkMeshes, localLandmarkFiles } from './helpers/landmark-meshes.mjs';
import '../scripts/lib/world-static.mjs';

const id='seoul-post-tower';
const bytes=p=>readFileSync('public/'+p), json=p=>JSON.parse(bytes(p));
const buf=name=>Uint8Array.from(bytes('chunks/'+name+'.bin')).buffer;
const db=json('data/landmarks-meta.json');
const sites=db.meta.filter(e=>e.id===id || e.name==='서울중앙우체국' || e.glb==='models/heroes/'+id+'.glb');
assert.equal(sites.length,1,'one Seoul Central Post Office');
const [site]=sites;
assert.ok(site.inline && site.approxDims && site.approxFacade && site.walkableRoof && site.far);
const meshes=await landmarkMeshes(site);
const coll=new ChunkCollider();
const restore=localLandmarkFiles();
globalThis.fetch=async()=>Response.json({...db,meta:sites});
const { createLandmarkManager }=await import('../src/landmarks/index.js');
const manager=createLandmarkManager({scene:new Scene(),coll});
restore();
const tower=manager.get(id), {x,y,z,farMesh}=tower;
const file=bytes('chunks/c_0_1.bin');
const { buildings, roads }=decodeChunk(file), block=buildings[326];
assert.ok(Math.hypot(x-368,z-542)<.01 && Math.abs(site.h-89.8)<.001);
assert.ok(block.hEst && Math.abs(block.h-10.2)<.01 && block.pts.length===26, 'lobby only');
assert.equal(bytes('data/arch-inst/0_1.bin').toString('hex',16,48),createHash('sha256').update(file).digest('hex'));
const proxies=decodeHLOD(buf('hlod')).filter(e=>Math.hypot(e.cx-364.908,e.cz-541.592)<.01);
assert.ok(proxies.length===1 && Math.abs(proxies[0].h-block.h)<.01,'old 89.8 m proxy obscures the central opening');
const t=buf('height_0_0'), tile=decodeTerrainTile(t);
const ground=(X,Z)=>sampleTri(tile.heights,tile.n,tile.n,tile.x0,tile.z0,tile.cell,X,Z,tile.cover);
const read=await createRealChunkReader({init:{overview:decodeTerrainOverview(buf('terrain_overview'))},variant:'post-tower'});
const live=read(0,1,{demBuf:t,extraDemBufs:['height_-1_0','height_0_1','height_-1_1'].map(buf)});
coll.setChunk('0,1',live.coll);
assert.ok(Math.abs(y-ground(x,z))<.02);
const box=new Box3();
for(const m of meshes) {
  m.material.side=DoubleSide;
  box.expandByObject(m,true);
}
farMesh.updateMatrixWorld();
const tri=meshes.reduce((a,b)=>a+b.geometry.index.count/3,0);
const glb=bytes(site.glb);
assert.ok(meshes.length<=2 && tri<15500 && glb.length<400000);
assert.ok(Math.abs(box.max.y-89.8)<.02 && box.min.y<-1.65);
const ray=new Raycaster();
function fromStreet(u,h,far=false) {
  ray.ray.direction.set(1,0,0);
  ray.ray.origin.set(-50,h,u);
  if(far) ray.ray.origin.add(new Vector3(x,y,z));
  return ray.intersectObjects(far?[farMesh]:meshes)[0];
}
const visible=(v,u,h)=>fromStreet(u,h,v);
for(const far of [false,true]) {
  for(const sign of [-1,1]) {
    for (const h of [25,40,51,67,78]) assert.ok(visible(far,23.2*sign,h),'missing wing');
  }
  assert.ok(visible(far,0,38),'missing stairs');
  for (const h of [49,56,63,70,77,84]) {
    const half=h<60?3:h<70?5:8;
    for(let u=-half;u<=half;u+=.5)
      assert.ok(!visible(far,u,h),'sky blocked '+[far,u,h]);
  }
}
ray.ray.direction.set(0,-1,0);
for(const [u,v,target] of [[0,0,44.91],[-21,4,80.12],[27,4,80.12],[-16.5,10,74.315],
                            [25,-10,80.12],[-19.5,-4,81.37],[30.75,-4,81.37]]) {
  ray.ray.origin.set(-v,130,u);
  const roof=ray.intersectObjects(meshes)[0]?.point.y, support=coll.roofAt(x-v,z+u,Infinity)-y;
  assert.ok(Math.abs(roof-target)<.025 && Math.abs(roof-support)<.15,'roof ledge '+[u,v,roof,support]);
}
// Approach the glazed door under the canopy from three points on the square.
// Building west faces -X. Ground is sampled on the actual triangular DEM.
const up=new Raycaster(new Vector3(),new Vector3(0,1,0),.01,4.8);
for(const u of [-.7,1.6,3.3]) {
  for(let i=0;i<=120;i++) {
    const p={x:x-20.78-.0625*i,z:z+u};
    const h=ground(p.x,p.z);
    assert.ok(!coll.push({...p},.33,h+.1),'blocked forecourt '+i);
    up.ray.origin.set(p.x-x,h-y+.04,u);
    assert.equal(up.intersectObjects(meshes).length,0,'low overhang at door');
    if(!i)assert.ok(h-y<.6 && h-y>-.5,'entrance grade');
  }
}
// The post box is mapped independently from the main footprint. At
// ground level, the entrance, handrails and forecourt objects must not
// disappear when the near mesh streams out and only the proxies remain.
for (const [u,v] of [[1.55,20.1],[-.2,19.7],[6.18,19.7],[-12.01,16.36],[-10.49,23.67],
                     [-5.711,23.93],[-3.305,23.5],[6.405,24.1]]) {
  const X=x-v,Z=z+u,h=ground(X,Z);
  assert.ok(coll.hits({x:X,z:Z},.14,h+.1),'missing ground barrier '+[u,v]);
  assert.ok(tower.footprints.some(k=>pointInPoly(X,Z,k.pts)),'absent from landmark '+[u,v]);
}
// Walk the full width of the approach and turn past both curbs at the plaza.
// The postal box must also be accessible from the northern side of the square.
for (const [a,b,c,d] of [[-14,27.91,10,27.91],[-13.2,27.91,-13.2,17.25],[-13.2,17.25,-12.01,17.25],
                          [-1.68,27.91,-1.68,19.42],[4.73,27.91,4.73,19.42]]) {
  for (let i=0;i<=100;i++) {
    const p={x:x-b-(d-b)*i/100,z:z+a+(c-a)*i/100};
    const h=ground(p.x,p.z);
    assert.ok(!coll.push({...p},.36,h+.05),'blocked path near '+[p.x,p.z]);
    up.ray.origin.set(p.x-x,h-y+.04,p.z-z);
    const over=up.intersectObjects(meshes);
    const sideDoor=(a===-1.68 || a===4.73) && x-p.x<19.96;
    if (sideDoor) {
      // Only the upper lintel and its recessed light span the entrance.
      assert.ok(over.some(k=>Math.abs(k.point.y-3.389)<.015),'side door header '+[i,x-p.x,over.map(k=>k.point.y)]);
      assert.ok(over.every(k=>k.point.y+y-h>3.32),'unexpected low doorway');
    } else assert.equal(over.length,0,'object in path near '+[p.x,p.z]);
  }
}
let probes=0;
for (const road of [roads[50],roads[53],roads[54],decodeChunk(bytes('chunks/c_0_0.bin')).roads[135]]) {
  const {pts:p,w}=road;
  for(let i=2;i<p.length;i+=2) {
    const dx=p[i]-p[i-2],dz=p[i+1]-p[i-1];
    const L=Math.hypot(dx,dz), count=Math.ceil(L/.55);
    for(let j=0;j<=count;j++) for (const k of [-.5,0,.5]) {
      const X=p[i-2]+dx*j/count-dz*w*k/L,Z=p[i-1]+dz*j/count+dx*w*k/L;
      if(X<x-83 || X>x+31 || Z<z-56 || Z>z+60) continue;
      probes++;
      up.ray.origin.set(X-x,ground(X,Z)-y+.04,Z-z);
      assert.equal(up.intersectObjects(meshes).length,0,'road below the facade '+[X,Z]);
      assert.ok(!tower.footprints.some(v=>pointInPoly(X,Z,v.pts)));
    }
  }
}
assert.ok(probes>460);
const n=glb.readUInt32LE(12), gltf=JSON.parse(glb.subarray(20,20+n));
assert.equal(gltf.images.length,1);
const view=gltf.bufferViews[gltf.images[0].bufferView], start=28+n+(view.byteOffset||0);
const {width,height,data}=PNG.sync.read(glb.subarray(start,start+view.byteLength));
const glazing=meshes.find(m=>m.material.name.includes('Low iron'));
const map=glazing.material.emissiveMap;
assert.equal(map.channel,1);
map.updateMatrix();
let lit=0,dark=0,rows=0;
for(let j=0;j<14;j++) for(let i=0;i<21;i++) for(const side of [-1,1]) {
  ray.ray.origin.set(-50,15.5+j*4.2+2.99,side*(11.57+i*1.03));
  ray.ray.direction.set(1,0,0);
  const hit=ray.intersectObject(glazing)[0];
  if(!hit || hit.point.x>0) continue;
  const uv=map.transformUv(hit.uv1);
  const q=(Math.floor(uv.y*height)*width+Math.floor(uv.x*width))*4;
  const peak=Math.max(data[q],data[q+1],data[q+2]);
  if(peak>75) lit++;
  if(peak<25) dark++;
  rows++;
}
console.log('Post Tower',{tri,bytes:glb.length,probes,lit,dark,rows});
assert.ok(lit>=26 && dark>=90 && rows>440,'distinct bright and dark office panes');
manager.dispose();
