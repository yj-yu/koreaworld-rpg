// The entrance paving shares two terrain tiles, curved drop-off lanes and
// the footpath leading towards ASEM Tower. Exercise the shipped GLB.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Box3, DoubleSide, Raycaster, Scene, Triangle, Vector2, Vector3 } from 'three';
import { PNG } from 'pngjs';
import { checkGlbStats, inspectGlb } from '../public/contribute/asset-checks.mjs';
import { decodeChunk, decodeTerrainTile } from '../src/chunk-format.js';
import { ChunkCollider, pointInPoly, sampleTri } from '../src/streamer.js';
import { prepareLandmarkMaterial } from '../src/surface-highlights.js';
import { landmarkMeshes, localLandmarkFiles } from './helpers/landmark-meshes.mjs';
import '../scripts/lib/world-static.mjs';

const read = path => readFileSync(new URL('../public/'+path,import.meta.url));
const bin = key => read('chunks/'+key+'.bin');
const meta = JSON.parse(read('data/landmarks-meta.json'));
const id = 'coex-north-plaza';
const sites = meta.meta.filter(e=>e.id===id || e.glb==='models/heroes/'+id+'.glb');
assert.equal(sites.length,1);
const [site] = sites;
assert.ok(site.inline && site.approxDims && !site.far && site.near<=750);
assert.equal(JSON.parse(read('i18n/en.json'))[site.name], 'COEX North Plaza');
const bytes = read(site.glb), stats = inspectGlb(bytes);
assert.deepEqual(checkGlbStats(stats,'landmark',site.glb).errors,[]);
assert.ok(stats.tris<6200 && stats.drawCalls===1 && stats.bytes<300*1024);
assert.deepEqual(stats.textures.map(t=>[t.w,t.h]),[[512,512]]);
const [mesh] = await landmarkMeshes(site), mat=mesh.material;
const g = mesh.geometry, attr=g.attributes;
assert.ok(mat.vertexColors && mat.userData.receiveShadow && mat.emissiveMap.channel===1);
assert.ok(mat.map.channel===0 && attr.uv1 && attr.color && attr.uv);
// The paving is drawn at its real size over the picture, on upward faces of the three paving tiles only.
{ const shader = {vertexShader:'#include <begin_vertex>',fragmentShader:'#include <map_fragment>\n#include <roughnessmap_fragment>'};
  const floor = mat.clone();
  prepareLandmarkMaterial(floor,undefined,undefined,null,id);
  floor.onBeforeCompile(shader);
  assert.match(shader.vertexShader,/vYard = /);
  assert.match(shader.fragmentShader,/if \(yard > \.5\)[\s\S]+roughnessFactor = mix/); }
mat.side = DoubleSide;
mat.map.updateMatrix();
mat.emissiveMap.updateMatrix();

const terrain = [6,7].map(i=>decodeTerrainTile(bin('height_'+i+'_5')));
const ground = (x,z)=>{
  const t=terrain[x<7000?0:1];
  assert.ok(t && x>=t.x0 && z>=t.z0 && x<t.x0+t.n*t.cell && z<t.z0+t.n*t.cell);
  return sampleTri(t.heights,t.n,t.n,t.x0,t.z0,t.cell,x,z,t.cover);
};
const restore = localLandmarkFiles();
globalThis.fetch = async()=>Response.json({...meta,meta:meta.meta.filter(e=>[id,'coex-north'].includes(e.id))});
const { createLandmarkManager } = await import('../src/landmarks/index.js');
const coll = new ChunkCollider(), lm=createLandmarkManager({scene:new Scene(),coll,heightAt:ground});
restore();
const {x,y,z,treePts,farMesh}=lm.get(id);
assert.ok(!farMesh && Math.abs(ground(x,z)-y)<.0001);
const gate = lm.get('coex-north');
const c = Math.cos(gate.ry), s = Math.sin(gate.ry);
const world = (u,v)=>({x:gate.x+c*u+s*v,z:gate.z+c*v-s*u});
const hub = world(-25,-108);
assert.ok(Math.hypot(x-hub.x,z-hub.z)<.002);
assert.ok(treePts.length>=12 && treePts.length<=16 && treePts.length===site.coll.length);
assert.ok(JSON.stringify(site.coll).length<1500);
for(const [dx,dz] of treePts){
  const p={x:x+dx,z:z+dz};
  assert.ok(coll.push({...p},.18,ground(p.x,p.z)+.5),'trunk and root disagree');
}

const pos = Array.from({length:attr.position.count},(_,i)=>
  new Vector3().fromBufferAttribute(attr.position,i).applyMatrix4(mesh.matrixWorld));
const ix=g.index.array;
// In the atlas the shrub rectangles share rows 158..314 with the lawn.
// Project the packed foliage onto its actual raised plot. This catches
// roots crossing the narrow footpath at a turn, even below pavement height.
const beds=site.plat.filter(p=>p.d>.15);
let shoots=0;
for(const [i,p] of pos.entries()){
  const uv=mat.map.transformUv(new Vector2().fromBufferAttribute(attr.uv,i)).multiplyScalar(512);
  if(uv.y<158 || uv.y>314 || uv.x<248 || uv.x<380 && uv.y<258) continue;
  assert.ok(beds.some(({pts})=>pts.every(([x,z],j)=>{
    const [a,b]=pts[(j+1)%pts.length];
    return (a-x)*(p.z-z)>(b-z)*(p.x-x);
  })),'foliage outside the kerb');
  shoots++;
}
assert.ok(shoots>2000);

// The west edge winds around the hotel instead of running straight
// through its curved shopfront. A short setback leaves the signs legible.
const hotel=decodeChunk(bin('c_13_11')).buildings[164].pts;
let setback=Infinity;
for(const p of pos){
  const X=x+p.x,Z=z+p.z;
  if(X>7000) continue;
  assert.ok(!pointInPoly(X,Z,hotel),'plaza overlaps hotel');
  for(let j=0,k=hotel.length-2;j<hotel.length;k=j,j+=2){
    const dx=hotel[j]-hotel[k],dz=hotel[j+1]-hotel[k+1];
    const ax=X-hotel[k],az=Z-hotel[k+1];
    const t=Math.max(0,Math.min(1,(ax*dx+az*dz)/(dx*dx+dz*dz||1)));
    setback=Math.min(setback,Math.hypot(ax-t*dx,az-t*dz));
  }
}
assert.ok(setback>.45 && setback<1);

let paving=0, west=0, east=0, maxError=0;
for(let i=0;i<ix.length;i+=3){
  const centre = new Vector3(), uv=new Vector2();
  for(let j=i;j<i+3;j++){
    centre.add(pos[ix[j]]);
    uv.add(new Vector2().fromBufferAttribute(attr.uv,ix[j]));
  }
  mat.map.transformUv(uv.multiplyScalar(1/3));
  if(uv.x*512>=374 || uv.y*512>=158) continue;
  centre.multiplyScalar(1/3);
  const X=x+centre.x,Z=z+centre.z,h=y+centre.y;
  const error=Math.abs(h-ground(X,Z)-.045);
  maxError=Math.max(error,maxError);
  assert.ok(error<.004,'paving over a terrain crease');
  assert.ok(lm.platformAt(X,Z,Infinity,1,true)>=h-.005,'missing pavement support');
  X<7000 ? west++ : east++;
  paving++;
}
assert.ok(paving>1200 && west>0 && east>0);

// An isolated vertex test misses a long triangle over a drop-off corner.
// Project every triangle onto each segment's axes, and test the full width.
const tri = new Triangle(), lane = new Box3();
let segments=0;
for(const [tile,subset] of [['14_11',[0,1,2,14,15,19,20,21]],['13_11',[8,10]]]){
  const roads=decodeChunk(bin('c_'+tile)).roads;
  for(const index of subset){
    const {pts,w}=roads[index];
    for(let j=2;j<pts.length;j+=2){
      const a=pts[j-2]-x, b=pts[j-1]-z;
      const dx=pts[j]-x-a,dz=pts[j+1]-z-b,len=Math.hypot(dx,dz);
      assert.ok(len>.01);
      const u=dx/len, v=dz/len;
      const project=(p,q)=>q.set((p.x-a)*u+(p.z-b)*v,p.y,(p.z-b)*u-(p.x-a)*v);
      lane.min.set(0,-20,-w/2);
      lane.max.set(len,20,w/2);
      for(let i=0;i<ix.length;i+=3){
        project(pos[ix[i]],tri.a);
        project(pos[ix[i+1]],tri.b);
        project(pos[ix[i+2]],tri.c);
        assert.ok(!lane.intersectsTriangle(tri),'blocked road '+[tile,index,j,i]);
      }
      segments++;
    }
  }
}
assert.ok(segments>20);

// Sample feet, actual sill clearance and the packed dusk channels on both
// sides of the approach. A blank UV1 field on the west bank once passed a
// geometry-only check even though all the hotel lights had vanished.
const n=bytes.readUInt32LE(12), header=JSON.parse(bytes.subarray(20,20+n));
const view=header.bufferViews[header.images[0].bufferView];
const start=28+n+(view.byteOffset||0);
const image=PNG.sync.read(bytes.subarray(start,start+view.byteLength));
const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0),0,24);
function sample(u,v){
  const p=world(u,v);
  ray.ray.origin.set(p.x-x,10,p.z-z);
  const [hit]=ray.intersectObject(mesh);
  assert.ok(hit,'missing surface '+[u,v]);
  const foot=lm.platformAt(p.x,p.z,Infinity,1,true);
  assert.ok(Math.abs(foot-y-hit.point.y)<.005,'foot gap '+[u,v]);
  assert.ok(!coll.push({...p},.35,foot+.5),'blocked access '+[u,v]);
  const uv=mat.emissiveMap.transformUv(hit.uv1);
  const j=(Math.floor(uv.y*image.height)*image.width+Math.floor(uv.x*image.width))*4;
  return image.data[j];
}
for(const u of [-18,-9,0,9,18]){
  assert.ok(sample(u,-88.2)>100,'lobby light missing');
  for(const v of [-87.67,-91,-94.2]) for(const side of [-2,0,2]) sample(u+side,v);
}
assert.ok(sample(-84.69,-90.12)>50,'turning circle light missing');
assert.ok(sample(-96,-87.1)>45,'hotel side dark');
// Walk along the edge of the hotel and return under the north glass.
const hotelPaths=[
  [[-21,-93],[-23.65,-98.36],[-33,-108.45],[-56,-111],[-72,-112],[-93.7,-110.6],[-101.4,-103],[-99.3,-88.3]],
  [[-21.8,-88.65],[-57.7,-88.65],[-100.2,-87.32],[-103.6,-96.6],[-106.75,-105.2]]
];
// Test both walking approaches around the island. The two service lanes
// still cross these walks, with neither a new curb nor a tree in the way.
let steps=0,maxStep=0;
for(const path of [
  ...hotelPaths,
  [[-10.3,-139],[-10.4,-119],[-24.4,-112],[-25.6,-105],[-18,-94],[-18,-88.3]],
  [[10.25,-134],[10.4,-119],[22.83,-112],[23.7,-105],[18,-94],[18,-88.3]]
]){
  let last;
  for(let j=1;j<path.length;j++){
    const [u,v]=path[j-1], [a,b]=path[j], n=Math.ceil(Math.hypot(a-u,b-v)/.4);
    for(let i=0;i<=n;i++){
      const p=world(u+(a-u)*i/n,v+(b-v)*i/n);
      const foot=Math.max(ground(p.x,p.z),lm.platformAt(p.x,p.z,Infinity,1,true));
      if(hotelPaths.includes(path)){
        assert.ok(Math.abs(foot-ground(p.x,p.z)-.045)<.003,'broken hotel walk');
      }
      if(last!=null) maxStep=Math.max(maxStep,Math.abs(foot-last));
      assert.ok(!coll.push({...p},.35,foot+.5),'blocked approach '+[p.x,p.z]);
      last=foot;
      steps++;
    }
  }
}
assert.ok(steps>700 && maxStep<.16);
console.log('COEX north plaza',{paving,west,east,segments,maxError,setback,trees:treePts.length,steps,maxStep});
