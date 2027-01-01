// node tests/busan-concert-entrance.mjs [terrain-detailed.json terrain-no-dem.json]
// With no local 10 m surveys supplied the two grades are synthetic. In both
// cases exercise the packed collider path and the actual walking controller.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Group, Matrix4, Ray, Scene, Vector3} from 'three';
import {NodeIO} from '@gltf-transform/core';
import {KHRMeshQuantization} from '@gltf-transform/extensions';
import {PNG} from 'pngjs';
import '../scripts/lib/world-static.mjs';
import {verifyGlbBuffer} from '../scripts/lib/glb-watermark.mjs';
import {id, front, local, landing, plan, concertSite} from '../scripts/lib/r10-busan10/concert-door.mjs';
import {ChunkCollider, sampleTri} from '../src/streamer.js';
import {createWalking} from '../src/walking.js';
import {createWalkCamera} from '../public/structs/walk-camera.js';
import {localLandmarkFiles} from './helpers/landmark-meshes.mjs';

const read=path=>JSON.parse(readFileSync(path,'utf8'));
const catalog=read('public/data/landmarks-meta.json');
const rows=catalog.meta.filter(e=>e.id===id);
assert.equal(rows.length,1);
const [site]=rows, packed=structuredClone(site);
assert.deepEqual(site,concertSite(site));
assert.equal(site.ry,0);
assert.ok(site.plat.every(t=>t.pts.every(([x,z])=>Math.hypot(x,z)<site.r)));
assert.throws(()=>concertSite({...site,ry:1}),/placement/);
if(JSON.stringify(site.coll).length>=1500){
  delete packed.coll;
  packed.collF=1;
}
catalog.meta=[packed];
const restore=localLandmarkFiles(), localFetch=globalThis.fetch;
globalThis.fetch=async input=>{
  const path=input.url??input;
  if(path==='data/landmarks-meta.json')return Response.json(catalog);
  if(path==='data/lm-coll/'+id+'.json')return Response.json(site.coll);
  return localFetch(input);
};
const {createLandmarkManager}=await import('../src/landmarks/index.js');
let ground=()=>0, quality=.6;
const heightAt=(x,z)=>ground(x,z), coll=new ChunkCollider();
const lm=createLandmarkManager({scene:new Scene(),coll,heightAt,hasTerrainAt:()=>true,nearScale:()=>quality});
const e=lm.get(id);
const floor=(x,z,y,step)=>Math.max(heightAt(x,z),lm.platformAt(x,z,y,step));
const pos=(u,v)=>{
  const [a,b]=front(u,v), x=e.x+a,z=e.z+b;
  return new Vector3(x,floor(x,z),z);
};
const {c,s,w,back,edge,wing}=plan, normal=new Vector3(c,0,s), files=process.argv.slice(2);
const round=n=>+n.toFixed(4);
assert.ok(!files.length||files.length===2);
async function grade(i) {
  if(files.length) {
    const a=read(files[i]);
    assert.ok(a.id===id&&Math.hypot(e.x-a.x,e.z-a.z)<.01);
    const axis=k=>[...new Set(a.points.map(p=>p[k]))].sort((j,k)=>j-k);
    const xs=axis(0),zs=axis(1),H=new Float32Array(xs.length*zs.length),C=new Uint8Array(H.length);
    for(const [x,z,h,cover] of a.points){
      const j=(x-xs[0])/10+xs.length*((z-zs[0])/10);
      H[j]=h; C[j]=cover;
    }
    ground=(x,z)=>sampleTri(H,xs.length,zs.length,xs[0],zs[0],10,x,z,C);
  }else{
    ground=(x,z)=>{
      const [u,v]=local(x-e.x,z-e.z);
      return (i?61:33)-.03*u-(i ? .012 : .043)*v;
    };
  }
  const [a,b,dy]=site.groundOffset, base=heightAt(e.x+a,e.z+b)-dy;
  for(let j=0;j<34;j++)lm.update(pos(0,9));
  await Promise.all([e.collP,e.nearPromise]);
  assert.ok(e.nearLoaded&&e.detailParts?.length===1,'single loaded primitive');
  assert.ok(Math.abs(e.y-base)<.001&&Math.abs(e.nearGroup.position.y-base)<.001);
  assert.equal(e.footprints.length,site.coll.length);
  for(const [j,t] of site.coll.entries()){
    const fp=e.footprints[j];
    assert.ok(Math.abs(fp.top-base-t.h)<.001);
    if(t.low!=null)assert.ok(Math.abs(fp.low-base-t.low)<.001);
  }
  console.log({detail:!i,centre:round(heightAt(e.x,e.z)),datum:round(base)});
}

const path='public/models/heroes/busan-concert-hall.glb';
assert.equal('public/'+site.glb,path);
const raw=readFileSync(path);
for(const blind of [false,true]) assert.ok(verifyGlbBuffer(raw,{blind}).passed,'watermark');
const doc=await new NodeIO().registerExtensions([KHRMeshQuantization]).readBinary(raw);
const root=doc.getRoot(), [node]=root.listNodes(), [p]=node.getMesh().listPrimitives();
assert.equal(root.listNodes().length,1);
assert.equal(node.getMesh().listPrimitives().length,1);
const {standardCount,detailWithin,everyDevice}=node.getExtras(), I=p.getIndices().getArray();
assert.ok(standardCount>0&&standardCount<I.length&&standardCount%3===0&&detailWithin>=206&&detailWithin<=212&&everyDevice);
assert.ok(standardCount/3<=2800&&I.length/3<=4271+6000&&raw.length<600000);
const P=p.getAttribute('POSITION'), matrix=new Matrix4().fromArray(node.getWorldMatrix());
const V=Array.from({length:P.getCount()},(_,j)=>new Vector3(...P.getElement(j,[])).applyMatrix4(matrix));
assert.ok(V.every(v=>v.y>=-20)&&Math.abs(Math.max(...V.map(v=>v.y))-19.4)<.01);
const m=p.getMaterial(),uv=p.getAttribute('TEXCOORD_0'), lanes=new Set();
const atlas=PNG.sync.read(Buffer.from(m.getEmissiveTexture().getImage()));
assert.deepEqual([atlas.width,atlas.height],[64,64]);
for(let j=0;j<uv.getCount();j++)lanes.add(Math.floor(atlas.width*uv.getElement(j,[])[0]));
for(let j=0;j<=16;j++)assert.ok(lanes.has(j),'missing palette '+j);
const red=(i,y=31)=>atlas.data[4*(i+atlas.width*y)];
assert.ok(red(0)===0&&red(9)<red(10)&&red(10)<red(11)&&red(11)<red(12));
assert.ok(red(11)>red(11,0)*1.4);
// Four separate warm pools below the canopy, tapering into the plaza.
for(const i of [23,34,46,57])assert.ok(red(i,14)>red(40,14)+50&&red(i,14)>red(i,56)*2);
// Use the manager's draw ranges and material updates on the real GLB.
// The test helper replaces browser image decoding, not the Three.js mesh.
function checkPresentation(evict) {
  const [part]=e.detailParts;
  assert.ok(part.castShadow&&part.receiveShadow&&part.material.emissiveMap);
  assert.equal(part.geometry.index.count,I.length);
  const at=d=>lm.update(new Vector3(e.x+d,e.y+1.61,e.z));
  for(const k of [.6,1]){
    quality=k;
    for(const d of [detailWithin-1,detailWithin+1,detailWithin-1]){
      at(d);
      assert.equal(part.geometry.drawRange.count,d<detailWithin?Infinity:standardCount);
    }
  }
  quality=.6;
  for(const [id,intensity] of [['morning',0],['night',site.emissiveNight],['morning',0]]){
    lm.setTod({id});
    assert.equal(part.material.emissiveIntensity,intensity,id);
  }
  if(evict){
    at(4500);
    assert.ok(!e.nearLoaded);
  }
}
const hit=new Vector3();
function rays(u,v,h,direction) {
  const [x,z]=front(u,v), ray=new Ray(new Vector3(x,h,z),direction);
  let near=Infinity,far;
  for(let j=0;j<I.length;j+=3){
    if(j===standardCount)far=near;
    if(ray.intersectTriangle(V[I[j]],V[I[j+1]],V[I[j+2]],false,hit))near=Math.min(near,hit.distanceTo(ray.origin));
  }
  return [near,far];
}
// At the draw-range transition the planted centre and outer strip must
// remain above the brown deck, on the curved and the straight sections.
for(const [x,z] of [[15,-.7],[38,-.7],[-12,0],[-15,-23.75]]){
  const [u,v]=local(x,z);
  const [near,far]=rays(u,v,22,new Vector3(0,-1,0));
  assert.ok(22-near>17.814&&Math.abs(near-far)<.002,'roof planting '+[x,z,22-near,22-far]);
}
const doors=[-1.5,-.5,.5,1.5].map(k=>k*w/2);
let walks=0,cameras=0,maxStep=0,error=0,headroom=Infinity,edgeStep=0,cover=-Infinity;
let sideStep=0, clearance=Infinity;
const into=normal.clone().negate();
function shape() {
  for(const x of doors)for(const delta of [-.69,0,.69]){
    const u=x+delta;
    for(const d of rays(u,2,1.57,into))assert.ok(Math.abs(d-(2-back))<.12,'glass '+[u,d]);
    for(const v of [.27,1.7,2.54,3.22,4.63,6.24,7.38]){
      const h=landing(u,v), a=pos(u,v);
      assert.ok(Math.abs(lm.platformAt(a.x,a.z)-e.y-h)<.001,'slope '+[u,v]);
      assert.ok(Math.abs(lm.platformAt(a.x,a.z,heightAt(a.x,a.z),1.3,true)-e.y-h)<.001);
      if(v<2.25)cover=Math.max(cover,heightAt(a.x,a.z)-e.y-h);
      for(const d of rays(u,v,h+1.8,new Vector3(0,-1,0)))error=Math.max(error,Math.abs(d-1.8));
      for(const d of rays(u,v,h+.1,new Vector3(0,1,0)))headroom=Math.min(headroom,d+.1);
    }
    const p=pos(u,edge-.001);
    edgeStep=Math.max(edgeStep,p.y-heightAt(p.x,p.z));
  }
  for (const side of [-1,1])for (const v of [.44,1.2,2.1,2.4,4.8,6.33]){
    // The two sloped returns meet the actual turf, including with no DEM.
    const a=pos(side*(w+wing-.001),v);
    sideStep=Math.max(sideStep,a.y-heightAt(a.x,a.z));
    for(const x of [.15,wing/2,wing-.14]){
      const u=side*(w+x), h=landing(u,v), b=pos(u,v);
      assert.ok(Math.abs(lm.platformAt(b.x,b.z)-e.y-h)<.001,'side return '+[u,v]);
      for(const d of rays(u,v,h+1.6,new Vector3(0,-1,0)))error=Math.max(error,Math.abs(d-1.6));
    }
  }
  assert.ok(sideStep<.025,'side curb '+sideStep);
  assert.ok(error<.025&&headroom>2.45&&cover<.01&&edgeStep<.08,
    'apron '+[error,headroom,cover,edgeStep]);
  for(let j=-2;j<=2;j++){
    const u=j*w/2, a=pos(u,.02);
    assert.ok(coll.push(a,.35,a.y+.5),'post '+j);
    for(const d of rays(u,2,1.57,into))assert.ok(Math.abs(d-1.97)<.025,'post surface '+[j,d]);
  }
}
function walk(u,run,bike,start,approach){
  const a=pos(start,approach), person=new Group(), keys=new Set(['KeyW']);
  for(const joint of ['la','ra','ll','rl'])person.userData[joint]=new Group();
  if(run)keys.add('ShiftLeft');
  const state={pos:a,vy:0,yaw:0,walkPhase:0,onGround:true,mode:'walk',camYaw:0,bike};
  const noop=()=>{};
  const {updateWalk}=createWalking([coll,state,{},{},keys,new Vector3()],
    [heightAt,floor,noop,()=>person,noop,noop,noop],{t:[],lsK:[]});
  for(const [x,z] of [[u,approach],[u,back+.46],[u,approach],[start,approach]]){
    const goal=pos(x,z);
    let gap=Infinity;
    for(let j=0;j<420;j++){
      const dx=a.x-goal.x,dz=a.z-goal.z;
      gap=Math.hypot(dx,dz);
      if(gap<.024)break;
      state.camYaw=Math.atan2(dx,dz);
      const h=a.y;
      updateWalk(Math.min(.05,gap/(bike?10.5:run?5:1.4)));
      maxStep=Math.max(maxStep,Math.abs(h-a.y));
      assert.ok(state.onGround&&Math.abs(h-a.y)<.16,'drop '+[u,x,z,h,a.y]);
    }
    assert.ok(gap<.024,'blocked '+[start,u,run,bike,x,z,gap]);
    if(z<0){
      for(let i=0;i<6;i++)updateWalk(.05);
      const [U,V]=local(a.x-e.x,a.z-e.z);
      assert.ok(Math.abs(V-back-.45)<.02&&Math.abs(U-u)<.035,'door '+[u,U,V]);
    }
  }
  walks++;
}
function camera(u,v,d,lo,hi){
  const aim=pos(u,v);
  aim.y+=1.61;
  const lens=aim.clone().addScaledVector(normal,d);
  createWalkCamera(coll)(lens,aim,1/60);
  const gap=lens.distanceTo(aim);
  assert.ok(gap>lo&&gap<hi,'camera '+[u,v,gap,lo,hi]);
  cameras++;
}
function checkSight(){
  for(const u of doors){
    // From 1.5 m in front of the glass look back at the lawn. Measure
    // after the controller raises the eye near a wall, against both LODs.
    for(const x of [u-.57,u,u+.57])for(const pitch of [.12,.32,.55,.8]){
      const v=back+1.5, eye=pos(x,v);
      eye.y+=1.61;
      const boom=eye.clone().addScaledVector(normal,-7*Math.cos(pitch));
      boom.y+=7*Math.sin(pitch);
      createWalkCamera(coll)(boom,eye,1/60);
      boom.sub(eye);
      const d=boom.length();
      assert.ok(d>1&&d<2.7,'door boom '+[x,pitch,d]);
      for(const hit of rays(x,v,eye.y-e.y,boom.normalize()))clearance=Math.min(clearance,hit-d);
      cameras++;
    }
    assert.ok(clearance>.12,'lens clearance '+clearance);
    camera(u,3,-7,3.12,3.48);
    camera(u,.3,7,6.98,7.02);
    const aim=pos(u,2);
    aim.y+=1.61;
    const lens=aim.clone();
    lens.y+=6;
    createWalkCamera(coll)(lens,aim,1/60);
    assert.ok(Math.abs(lens.y-e.y-2.76)<.015,'soffit '+[u,lens.y-e.y]);
    cameras++;
  }
}
try {
  // Keep the loaded mesh while the detailed terrain replaces the overview.
  // Then leave the area, evict the mesh and return on the overview again.
  let first;
  for(const [visit,i] of [1,0,1].entries()){
    await grade(i);
    if(!visit)first=e.detailParts[0];
    else assert.equal(first===e.detailParts[0],visit===1);
    shape();
    checkSight();
    for(const x of doors)for(const d of [-.57,0,.57]){
      for(const [run,bike] of [[false,false],[true,false],[true,true]])
        for(const v of [11,.55,2.19,3.62])walk(x+d,run,bike,Math.sign(x)*17,v);
    }
    checkPresentation(visit===1);
  }
} finally {
  lm.dispose();
  restore();
}
console.log({walks,cameras,sideStep:round(sideStep),clearance:round(clearance),maxStep:round(maxStep),edgeStep:round(edgeStep),cover:round(cover),
  error:round(error),headroom:round(headroom),near:I.length/3,far:standardCount/3,bytes:raw.length});
