// Seongsanpo terminal. Exercise the normal streamed collision load, walk,
// return and camera against the shipped GLB. Optional arguments are two
// private height grids with [x,z,height,cover] rows spaced 10 metres apart.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Scene,Vector3,Group} from 'three';
import '../scripts/lib/world-static.mjs';
import {ChunkCollider,sampleTri} from '../src/streamer.js';
import {createWalking} from '../src/walking.js';
import {createWalkCamera} from '../public/structs/walk-camera.js';
import {readSurfaces} from './lib/packed-surfaces.mjs';

import { verifyGlbBuffer, parseGlbBuffer, sha256Hex } from '../scripts/lib/glb-watermark.mjs';

const read=f=>JSON.parse(readFileSync(f,'utf8'));
const id='ferry-seongsanpo';
const {origin}=read('public/chunks/manifest.json'),data=read('public/data/landmarks-meta.json');
data.meta=data.meta.filter(m=>m.id===id);
assert.equal(data.meta.length,1);
const [meta]=data.meta, solids=meta.coll;
const documents=read('scripts/patches/honam-overrides.json')[id];
for(const k of ['ry','yOff','coll','viewColl','viewWalls','walkSlope','plat']){
  assert.deepEqual(meta[k]??null,documents.meta[k]??null,'source differs '+k);
}
const hero=read('public/data/world-static.json').heroLandmarks.find(h=>h.id===id);
assert.equal(hero.excludeYards,true);
assert.deepEqual(hero.exclusionOutline,documents.hero.exclusionOutline);
assert.deepEqual([hero.lat,hero.lon,meta.ry],[33.472926,126.934504,0]);
const raw=readFileSync('public/'+meta.glb);
const mark=read('data/asset-watermark-registry.json').assets.find(m=>m.path===meta.glb);
assert.equal(sha256Hex(raw),mark.sha256);
assert.ok(verifyGlbBuffer(raw,{blind:true}).passed);
const {json:model}=parseGlbBuffer(raw);
assert.equal(model.meshes.length,1);
assert.equal(model.meshes[0].primitives.length,1);
assert.ok(model.materials[0].emissiveTexture);
const {standardCount,everyDevice,detailWithin}=model.nodes.find(n=>n.mesh===0).extras;
assert.ok(everyDevice&&detailWithin>=160&&standardCount/3<=5000&&standardCount<3*mark.tris);
assert.ok(raw.length<=266232+500000&&mark.tris<=7029+6000);
const ray=await readSurfaces(id);
// The projecting feet at the west door must actually meet the quay.
for(const s of [-1,1]) {
  const reach=ray(-28.8+6*s,3.18,17.48,-s,0,0);
  assert.ok(Math.abs(reach-1.54)<.05,'suspended portal edge');
}

delete meta.coll;
meta.collF=1;
globalThis.fetch=async url=>{
  if(url==='data/landmarks-meta.json')return Response.json(data);
  assert.equal(url,'data/lm-coll/'+id+'.json');
  return Response.json(solids);
};
globalThis.document={createElement:()=>({getContext:()=>({
  fillRect(){},createLinearGradient:()=>({addColorStop(){}})
})})};
const {createLandmarkManager}=await import('../src/landmarks/index.js');

// The mapped quay is flat. A translated slab also catches incorrectly
// absolute platforms and camera walls when the permanent model re-seats.
function grid(path,fallback) {
  if(!path)return ()=>fallback;
  const g=read(path);
  assert.equal(g.id,id);
  const n=Math.sqrt(g.points.length);
  assert.ok(Number.isInteger(n));
  const x0=Math.min(...g.points.map(p=>p[0])),z0=Math.min(...g.points.map(p=>p[1]));
  const h=new Float32Array(n*n).fill(NaN), cover=new Uint8Array(n*n);
  for(const [x,z,y,c] of g.points){
    const i=(x-x0)/10+n*(z-z0)/10;
    h[i]=y;cover[i]=c;
  }
  assert.ok(h.every(Number.isFinite));
  return (x,z)=>sampleTri(h,n,n,x0,z0,10,x,z,cover);
}
const detail=grid(process.argv[2],2.6), offline=grid(process.argv[3],4.1);
let active=offline;
const heightAt=(x,z)=>active(x,z);
const scene=new Scene(),coll=new ChunkCollider();
const lm=createLandmarkManager({scene,origin,heightAt,coll,hasTerrainAt:()=>true});
const e=lm.get(id);
e.nearPromise=Promise.resolve();
await lm.ensureNear(e,true);
assert.equal(e.collF,3);
lm.update(e,null,0,true);
const floor=(x,z,y=Infinity,step=1.2)=>Math.max(heightAt(x,z),lm.platformAt(x,z,y,step));
const pos=new Vector3(),person=new Group();
person.userData=Object.fromEntries(['ra','la','rl','ll'].map(l=>[l,new Group()]));
const st={pos,camYaw:0,walkPhase:0,yaw:0,onGround:true,vy:0,mode:'walk'};
const keys=new Set(['KeyW']),noop=()=>{};
const {updateWalk}=createWalking([coll,st,{},{},keys,new Vector3()],
  [heightAt,floor,noop,()=>person,noop,noop,noop],{t:[],lsK:[]});

// Heights are local to the terrain anchor, not the GLB's -3 m skirt.
const at=(u,v)=>floor(e.x+u,e.z+v)-e.y;
let steps=0,paths=0,maxRise=0,views=0,closest=Infinity;
function tread(x,v,h) {
  assert.ok(Math.abs(at(x,v)-h)<.005,'platform '+[x,v,h,at(x,v)]);
  const distance=ray(x,h-meta.yOff+.14,v,0,-1,0);
  assert.ok(Math.abs(distance-.14)<.025,'tread '+[x,v,h,distance]);
  steps++;
}

function walk(u,v,x,z,fps,run) {
  if(run)keys.add('ShiftLeft');else keys.delete('ShiftLeft');
  pos.set(e.x+u,e.y+at(u,v),e.z+v);
  st.vy=0;st.onGround=true;
  const limit=Math.ceil(fps*(2+Math.hypot(x-u,z-v)));
  for(let j=0;j<limit;j++){
    const dx=e.x+x-pos.x,dz=e.z+z-pos.z;
    if(Math.hypot(dx,dz)<.20){
      assert.ok(Math.abs(pos.y-e.y-at(x,z))<.03,'wrong deck '+[x,z]);
      paths++;
      return;
    }
    const was=pos.y;
    st.camYaw=Math.atan2(-dx,-dz);
    updateWalk(1/fps);
    maxRise=Math.max(maxRise,Math.abs(pos.y-was));
    assert.ok(st.onGround&&maxRise<=.201,'drop '+[x,z,j,run,maxRise]);
  }
  assert.fail('blocked '+[u,v,x,z,pos.x-e.x,pos.z-e.z]);
}

// All points are outside the actual player radius of projecting frames.
const spots=[
  [34.3,15.55],[34.3,16.52],[34.3,18.83],[34.3,21.36],[26.25,7.24],[26.25,10.43],
  [26.25,13.8],[-30.3,13.46],[-27.58,13.46],[-28.8,16.8],[-28.8,19.4],
  [9,-36.64],[16,-36.64],[32.2,-28],[34,-27.65],[32.2,-31],[32.2,-44],
  [-58,-36.9],[-32,-36.9],[9.8,19.54],[.6,19.56],[19,19.54],[43.854,24.187],
];
function camera(u,v){
  const head=new Vector3(e.x+u,e.y+at(u,v)+1.6,e.z+v);
  for(const pitch of [.08,.27,.53,.8]) for(const [dx,dz] of [[0,1],[0,-1],[1,0],[-1,0]]){
    const eye=head.clone().add(new Vector3(7*Math.cos(pitch)*dx,7*Math.sin(pitch),7*Math.cos(pitch)*dz));
    createWalkCamera(coll)(eye,head,1/30);
    const d=eye.distanceTo(head),dir=eye.clone().sub(head).normalize();
    const t=ray(u,head.y-e.y-meta.yOff,v,dir.x,dir.y,dir.z);
    closest=Math.min(closest,t-d);
    assert.ok(d>.31&&t-d>.025,'camera obstruction '+[u,v,pitch,dx,dz,d,t]);
    views++;
  }
}

for(const terrain of [offline,detail]){
  active=terrain;
  lm.update(e,null,0,true);
  assert.ok(Math.abs(e.y-heightAt(e.x,e.z))<.01);
  for(let i=0;i<6;i++)tread(34.3,20.21-.42*i,.18+.17*i);
  tread(34.3,16.8,1.2);
  tread(26.25,16.33,1.03);
  for(let i=0;i<18;i++)tread(26.25,15.64-.34*i,1.03+(i+1)*3.77/19);
  tread(26.25,7.25,4.8);
  for(const x of [-30.3,-27.58]){
    tread(x,18.2,.17);tread(x,17.45,.34);tread(x,15,.51);
  }
  for(const x of [.6,9.8,19])tread(x,19.8,.28);
  for(const fps of [20,30,60])for(const run of [false,true]){
    // Walk from the eastern road end, along the frontage, or around the
    // east wing on the paved quay. Keep clear of parking north of the hall.
    for(const [u,v,x,z] of [
      [43.854,24.187,34.3,15.55],[26.25,22,26.25,7],
      [-30.3,21,-30.3,13.51],[-27.58,21,-27.58,13.51],
      [.6,22,.6,19.58],[9.8,22,9.8,19.58],[19,22,19,19.58],
      [9,-44,9,-36.7],[16,-44,16,-36.7],[-60,-36.9,-15,-36.9],
      [43.854,24.187,53.2,14],[53.2,14,53.2,-23.65],[53.2,-23.65,41.1,-23.65],
      [41.1,-23.65,41.1,-35.31],[41.1,-35.31,32.2,-35.31],[32.2,-47,32.2,-27.6],
    ]){
      walk(u,v,x,z,fps,run);walk(x,z,u,v,fps,run);
    }
  }
  for(const p of spots)camera(...p);
}
console.log('Seongsanpo', {paths,steps,views,maxRise,closest,triangles:mark.tris,standard:standardCount/3,bytes:raw.length});
