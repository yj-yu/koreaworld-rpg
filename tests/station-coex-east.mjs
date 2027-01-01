// The COEX east threshold rises above Yeongdong-daero. Compare the actual
// game terrain, near worker, two ramps and stairs with the walking controller.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { Group, Raycaster, Scene, Vector3 } from 'three';
import { decodeTerrainTile, ROOF_PALETTE } from '../src/chunk-format.js';
import { setLandmarkDemY } from '../src/districts.js';
import { ChunkCollider, sampleTri } from '../src/streamer.js';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { createWalking } from '../src/walking.js';
import { eastTiles } from '../scripts/fit-coex-east.mjs';
import { landmarkMeshes, localLandmarkFiles } from './helpers/landmark-meshes.mjs';
import '../scripts/lib/world-static.mjs';

const read = p => readFileSync('public/'+p);
const bin = name => read('chunks/'+name+'.bin');
const json = name => JSON.parse(read(name+'.json'));
const input = bin('height_7_6');
const {before,after} = eastTiles(input);
assert.ok(after.equals(input) && !before.equals(input) && eastTiles(before).after.equals(input));
const sampler = file => {
  const {heights,n,x0,z0,cell,cover} = decodeTerrainTile(file);
  return (x,z) => sampleTri(heights,n,n,x0,z0,cell,x,z,cover);
};
const old=sampler(before), ground=sampler(after);
const {grid}=json('chunks/manifest');
let result;
globalThis.self={postMessage(d){result=d;}};
await import('../src/chunk-worker.js');
self.onmessage({data:{type:'init',grid,tables:WORKER_TABLES,roofPalette:ROOF_PALETTE}});
function bake(demBuf) {
  self.onmessage({data:{type:'build',lod:'near',buffer:bin('c_14_12'),demBuf,
    extraDemBufs:['height_6_6','height_7_5','height_6_5'].map(bin)}});
  assert.equal(result.type,'built',result.message);
  return result;
}
const a=bake(before), b=bake(after);
delete globalThis.self;
assert.ok(a.road.pos.length>44000 && a.roadSegs.length>40);
for(const key of ['road','roadSegs','coll','wall','glass','shop','det']) {
  assert.ok(isDeepStrictEqual(a[key],b[key]),'Changed '+key);
}
for(const [,x,,z] of json('chunks/bake_7_6')) assert.equal(ground(x,z),old(x,z));
const doc=json('data/landmarks-meta'), site=doc.meta.find(m=>m.id==='coex');
assert.ok(site.walkSlope && site.plat.length===23);
setLandmarkDemY(json('data/world-static').landmarkDemY);
const meshes=await landmarkMeshes(site);
const restore=localLandmarkFiles();
globalThis.fetch=async()=>Response.json({...doc,meta:[site]});
const {createLandmarkManager}=await import('../src/landmarks/index.js');
const coll=new ChunkCollider(), lm=createLandmarkManager({scene:new Scene(),coll,heightAt:ground});
restore();
coll.setChunk('14,12',b.coll);
const e=lm.get(site.id), {x,y,z}=e;
assert.ok(Math.abs(y-24.7)<.001 && ground(x,z)===old(x,z));
const c=Math.cos(.382),s=Math.sin(.382);
function point(u,v) {return new Vector3(x+c*u+s*v,0,z+c*v-s*u);}
const coord=p=>c*(p.x-x)-s*(p.z-z);
const floor=(xx,zz,cy=Infinity,step=.5)=>Math.max(ground(xx,zz),lm.platformAt(xx,zz,cy,step,true));
const base=(u,v,h=ground)=>{const p=point(u,v); return h(p.x,p.z);};
const climb=h=>base(86.8,-16,h)-base(114.5,-16,h);
assert.ok(climb(old)>6 && climb(floor)>1 && climb(floor)<1.55, 'front steps '+[climb(old),climb(floor)]);
const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0),0,3);
let delta=0, checks=0;
for(const v of [-32,-26,-16,-10,-3]) {
  let last;
  const steps=[];
  for(let j=0;j<=223;j++) {
    const u=108.92-j*.1,p=point(u,v), support=floor(p.x,p.z);
    assert.ok(support>ground(p.x,p.z)+.018,'paving buried '+[u,v]);
    assert.ok(!coll.push(p,.35,support+.5),'walkway blocked '+[u,v]);
    ray.ray.origin.set(p.x-x,support-y+1.66,p.z-z);
    const hit=ray.intersectObjects(meshes)[0];
    assert.ok(hit,'missing step '+[u,v]);
    const gap=Math.abs(support-(hit.point.y+y));
    delta=Math.max(delta,gap);
    assert.ok(gap<.009,'foot height mismatch '+[u,v,gap]);
    if(last!==undefined) {
      const rise=support-last;
      if(rise>.03) steps.push(rise);
      assert.ok(rise>=-.001 && rise<.16,'unexpected grade '+[u,v,rise]);
    }
    last=support;
    checks++;
  }
  assert.equal(steps.length,v<-30||v>-6?0:7,'risers at '+v);
}
// The tree instances stand on terrain, extending through 18 cm of planting soil.
// Sample both sides of each trunk so the garden cannot float over a DEM seam.
assert.equal(site.trees,'zelk');
assert.equal(site.treePts?.length,10);
const beds=site.plat.filter(p=>p.d===.18);
assert.equal(beds.length,5);
const density=beds.map(()=>0);
for(const [lx,lz,h] of site.treePts) {
  assert.ok(h>4 && h<8);
  const i=beds.findIndex(({pts:p})=>p.every(([a,b],j)=>{
    const [u,v]=p[(j+1)%4];
    return (u-a)*(lz-b)-(v-b)*(lx-a)>.75*Math.hypot(u-a,v-b);
  }));
  assert.ok(i>=0,'trunk outside planter '+[lx,lz]);
  density[i]++;
  for(const [dx,dz] of [[0,0],[.4,.5],[-.4,-.5]]) {
    const X=x+lx+dx, Z=z+lz+dz;
    const support=floor(X,Z);
    assert.ok(Math.abs(support-ground(X,Z)-.18)<1e-6);
    ray.ray.origin.set(X-x,support-y+.5,Z-z);
    const hit=ray.intersectObjects(meshes)[0];
    assert.ok(hit && Math.abs(hit.distance-.5)<.008,'floating bed '+[X,Z,hit?.distance]);
  }
}
assert.ok(density.every(n=>n===2));
const noop=()=>{};
let peak=0,frames=0;
for(const v of [-32,-16,-3]) for(const fast of [false,true]) {
  const pos=point(113,v), person=new Group();
  for(const k of ['la','ra','ll','rl']) person.userData[k]=new Group();
  pos.y=floor(pos.x,pos.z);
  const yaw=Math.PI/2+.382;
  const st={pos,vy:0,yaw,camYaw:yaw,walkPhase:0,onGround:true,mode:'walk'};
  const keys=new Set(['KeyW']);
  if(fast)keys.add('ShiftLeft');
  const {updateWalk}=createWalking([coll,st,{},{},keys,new Vector3()],
    [ground,floor,noop,()=>person,noop,noop,noop],{t:[],lsK:[]});
  for(const back of [false,true]) {
    st.camYaw=yaw+(back?Math.PI:0);
    const budget=Math.ceil(27*30/(fast?5:1.4));
    for(let i=0;i<budget;i++) {
      const h=pos.y;
      updateWalk(1/30);
      peak=Math.max(peak,Math.abs(pos.y-h));
      assert.ok(st.onGround && peak<.17,'footing '+[coord(pos),v,peak]);
      if(back?coord(pos)>=113:coord(pos)<=86.75) break;
      frames++;
    }
    assert.ok(back?coord(pos)>=113:coord(pos)<=86.75,'blocked '+[coord(pos),v,back]);
  }
}
console.log('COEX approach',{checks,frames,delta,peak,before:climb(old),after:climb(floor)});

lm.dispose();
