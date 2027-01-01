// Validate the three Samseong residential towers as a single occupancy.
// Existing streets, signed tenants and ground shells still own this parcel.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { Raycaster, Scene, Vector3 } from 'three';
import { decodeChunk, decodeHLOD } from '../src/chunk-format.js';
import { heightAt } from '../scripts/bake-props.mjs';
import { WORLD_STATIC } from '../scripts/lib/world-static.mjs';
import { verifyGlbBuffer } from '../scripts/lib/glb-watermark.mjs';
import { localLandmarkFiles } from './helpers/landmark-meshes.mjs';

const id='samseong-ipark', key='c_14_10.bin', read=f=>readFileSync('public/'+f);
const json=f=>JSON.parse(read(f+'.json')), hash=buf=>createHash('sha256').update(buf).digest('hex');
const bin=read('chunks/'+key), ar=json('data/arch-map/index').chunks[key];
const {buildings,roads}=decodeChunk(Uint8Array.from(bin).buffer);
const hlod=decodeHLOD(Uint8Array.from(read('chunks/hlod.bin')).buffer);
assert.equal(ar.chunkSha256,hash(bin));
assert.equal(read('data/arch-inst/14_10.bin').toString('hex',16,48),ar.chunkSha256);
assert.equal(json('chunks/manifest').chunks['14,10'].maxH,143);
assert.equal(ar.count,buildings.length);
const plan=json('data/landmarks-meta');
const entries=plan.meta.filter(m=>m.id===id||m.name==='삼성동 아이파크');
assert.equal(entries.length,1);
const [site]=entries;
assert.ok(site.far&&site.inline&&site.approxDims&&site.approxFacade);
assert.equal(site.glb,'models/heroes/'+id+'.glb');
assert.equal(site.coll.length,9);
assert.equal(plan.farShapes[id].length,12);
assert.deepEqual(plan.skyline.walls[id],[6,6,10,3,6,6,10,3,6,6,10,3]);
assert.ok(!WORLD_STATIC.heroLandmarks.some(h=>h.id===id));
const glb=read(site.glb);
assert.ok(glb.length<98000);
assert.ok(verifyGlbBuffer(glb).passed);
const doc=JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12)));
assert.ok(doc.extensionsUsed.includes('EXT_meshopt_compression'));
assert.equal(doc.images.length,2);
for (const img of doc.images) {
  const offset=28+glb.readUInt32LE(12)+doc.bufferViews[img.bufferView].byteOffset;
  assert.equal(img.mimeType,'image/png');
  assert.deepEqual([glb.readUInt32BE(offset+16),glb.readUInt32BE(offset+20)],[512,512]);
}
function distance(x,z,a,b,c,d) {
  const u=c-a,v=d-b;
  const t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1)));
  return Math.hypot(a+u*t-x,b+v*t-z);
}
function clearance(P,x,z) {
  let inside=false, dist=Infinity;
  for(let j=P.length-2,i=0;i<P.length;j=i,i+=2) {
    const a=P[j],b=P[j+1],c=P[i],d=P[i+1];
    if ((b>z)!==(d>z) && x<a+(z-b)*(c-a)/(d-b)) inside=!inside;
    dist=Math.min(dist,distance(x,z,a,b,c,d));
  }
  return inside?dist:-dist;
}
const restore=localLandmarkFiles();
let lm,scale=.6;
try {
  const requests=globalThis.fetch;
  globalThis.fetch=async u=>u==='data/landmarks-meta.json'?Response.json({...plan,meta:entries}):requests(u);
  const {createLandmarkManager}=await import('../src/landmarks/index.js');
  lm=createLandmarkManager({scene:new Scene(),heightAt,nearScale:()=>scale});
  const e=lm.get(id), pos={x:e.x,z:e.z}, view={x:7583.73,z:6461.02};
  assert.ok(Math.hypot(e.x-7165,e.z-5365)<.005&&Math.abs(e.y-heightAt(e.x,e.z))<.005);
  await lm.ensureNear(pos);
  for(const [s,at,near] of [[.6,pos,true],[.6,view,false],[1,view,true],[1,{x:7165,z:6980},false],[1,pos,true]]) {
    scale=s;
    lm.update(at);
    assert.equal(e.nearGroup.visible,near);
    assert.equal(e.farMesh.visible,!near);
  }
  e.nearGroup.updateMatrixWorld(true);
  const parts=e.nearGroup.children.filter(o=>o.isMesh);
  assert.equal(parts.length,1);
  const mesh=parts[0],triangles=mesh.geometry.index.count/3;
  assert.ok(triangles<3300);
  for(const [id,f] of [['noon',0],['sunset',.55],['night',1]]) {
    lm.setTod({id});
    assert.ok(Math.abs(mesh.material.emissiveIntensity-site.emissiveNight*f)<1e-5);
  }
  const hit=(x,y,z,dx,dy,dz)=>new Raycaster(new Vector3(x,y,z),new Vector3(dx,dy,dz),0,8)
    .intersectObject(mesh,false)[0]?.distance;
  const anchors=[[82,143,156],[83,142,160],[87,102,133]];
  let minRoad=Infinity, minSetback=Infinity, rays=0;
  for (const [i,[index,h,top]] of anchors.entries()) {
    const {pts:P,h:h0,k}=buildings[index];
    assert.equal(k,1);
    assert.equal(h0,h);
    assert.equal(P.length,56);
    const mean=f=>Array.from({length:28},(_,i)=>f(P[2*i],P[2*i+1])).reduce((a,b)=>a+b)/28;
    const x=mean(a=>a),z=mean((a,b)=>b),g=Math.min(heightAt(x,z),mean((a,b)=>heightAt(a,b)));
    const blocks=hlod.filter(m=>Math.hypot(m.cx-x,m.cz-z)<.01);
    assert.equal(blocks.length,1);
    assert.equal(blocks[0].h,h);
    for(let j=0;j<P.length;j+=2) {
      const a=P[j],b=P[j+1],c=P[(j+2)%P.length],d=P[(j+3)%P.length];
      const l=Math.hypot(c-a,d-b),nx=(d-b)/l,nz=(a-c)/l;
      // A ray perpendicular to each of the 28 faces must first hit glass
      // beyond the ordinary near balcony (20 cm), never a hole at a fold.
      for(const dy of [6,h-.8]) {
        const hitD=hit((a+c)/2+nx,g+dy,(b+d)/2+nz,-nx,0,-nz);
        assert.ok(hitD>.63 && hitD<.79,'wall '+index+' '+j+' at '+dy+' '+hitD);
        rays++;
      }
      for(let t=0;t<1;t+=.025) for(const {pts:q,w} of roads) {
        for(let k=2;k<q.length;k+=2) minRoad=Math.min(minRoad,
          distance(a+(c-a)*t,b+(d-b)*t,q[k-2],q[k-1],q[k],q[k+1])-w/2);
      }
    }
    const crown=plan.farShapes[id][i*4+3];
    assert.ok(Math.abs(e.y+crown[2]+crown[5]-(g+top))<.02);
    assert.ok(Math.abs(hit(e.x+crown[1],g+top+3,e.z+crown[3],0,-1,0)-2.87)<.04);
    for (const fp of e.footprints.slice(i*3,i*3+3)) {
      const Q=fp.pts;
      for(let j=0;j<Q.length;j+=2) for(let t=0;t<1;t+=.05) {
        const u=Q[j]*(1-t)+Q[(j+2)%Q.length]*t, v=Q[j+1]*(1-t)+Q[(j+3)%Q.length]*t;
        minSetback=Math.min(minSetback,clearance(P,u,v));
      }
    }
  }
  assert.ok(minSetback>.1,'Crown changed the street collider '+minSetback);
  assert.ok(minRoad>3.5,'Not enough space around the skin '+minRoad);
  console.log(id,rays,'wall hits, setbacks',minSetback.toFixed(2),'m, roads',minRoad.toFixed(2),
    'm, one near draw',triangles,'triangles',glb.length,'bytes');
} finally {
  lm?.dispose();
  restore();
}
