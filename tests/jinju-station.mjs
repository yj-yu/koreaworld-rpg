// node tests/jinju-station.mjs [detailed-tile.json overview-tile.json]
// No map requests in CI. Two synthetic approaches, or two local 10 m surveys
// from the regional worker. In either case use the published relative pad.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Group,Matrix4,Ray,Scene,Vector3} from 'three';
import {NodeIO} from '@gltf-transform/core';
import {KHRMeshQuantization} from '@gltf-transform/extensions';
import {PNG} from 'pngjs';
import '../scripts/lib/world-static.mjs';
import {verifyGlbBuffer} from '../scripts/lib/glb-watermark.mjs';
import {id,plan,at,angle,grade,terraces,entry} from '../scripts/lib/changwon/jinju-plan.mjs';
import {terracePads} from '../src/korea-stream.js';
import {ChunkCollider,sampleTri} from '../src/streamer.js';
import {createWalking} from '../src/walking.js';
import {createWalkCamera} from '../public/structs/walk-camera.js';
import {localLandmarkFiles} from './helpers/landmark-meshes.mjs';

const read=path=>JSON.parse(readFileSync(path,'utf8'));
const files=process.argv.slice(2);
assert.ok(!files.length||files.length===2);
const catalog=read('public/data/landmarks-meta.json');
catalog.meta=catalog.meta.filter(e=>e.id===id);
assert.equal(catalog.meta.length,1);
const [site]=catalog.meta;
assert.ok(site.ry===0&&!site.yOff&&JSON.stringify(site.coll).length<1500);
for(const [key,val] of Object.entries(entry()))assert.deepEqual(site[key],val);

const expected=terraces();
const pads=read('public/data/korea-atlas.json').cfg.pads.filter(([tx,tz,q])=>
  expected.some(a=>a[0]===tx&&a[1]===tz&&a[2]===q));
assert.deepEqual(pads,expected);
// Both ranges draw the same primitive. Read through the GLB's transforms,
// including the small position quantisation, for real ray intersections.
const raw=readFileSync('public/'+site.glb);
const record=read('data/asset-watermark-registry.json').assets.find(r=>r.path===site.glb);
assert.equal(record.bytes,raw.length);
for(const blind of [false,true])assert.ok(verifyGlbBuffer(raw,{blind}).passed);
const root=(await new NodeIO().registerExtensions([KHRMeshQuantization]).readBinary(raw)).getRoot();
const [node]=root.listNodes(),[p]=node.getMesh().listPrimitives();
assert.ok(root.listNodes().length===1&&node.getMesh().listPrimitives().length===1);
const {standardCount,detailWithin,everyDevice}=node.getExtras(), I=p.getIndices().getArray();
assert.ok(everyDevice&&detailWithin>=240&&detailWithin<=255);
assert.ok(standardCount%3===0&&standardCount/3<=5000&&standardCount<I.length);
assert.ok(record.tris===I.length/3&&record.tris<=14136&&raw.length<=456580);
const P=p.getAttribute('POSITION'),matrix=new Matrix4().fromArray(node.getWorldMatrix());
const V=Array.from({length:P.getCount()},(_,j)=>new Vector3(...P.getElement(j,[])).applyMatrix4(matrix));
const m=p.getMaterial(),uv=p.getAttribute('TEXCOORD_0');
const atlas=PNG.sync.read(Buffer.from(m.getEmissiveTexture().getImage()));
assert.deepEqual([atlas.width,atlas.height],[32,32]);
assert.ok(uv.getCount()===V.length&&m.getExtras().receiveShadow);
console.log({standard:standardCount/3,full:I.length/3,bytes:raw.length});
const restore=localLandmarkFiles(), localFetch=globalThis.fetch;
globalThis.fetch=async input=>(input.url??input)==='data/landmarks-meta.json'?Response.json(catalog):localFetch(input);
const {createLandmarkManager}=await import('../src/landmarks/index.js');
let loaded=false,quality=.6;

const tiles=[267,268].map(tz=>({tz,H:new Float32Array(105*105),C:new Uint8Array(105*105)}));
const heightAt=(x,z)=>{
  const {tz,H,C}=tiles[+(z>=268000)];
  return sampleTri(H,105,105,99980,tz*1000-20,10,x,z,C);
};
const coll=new ChunkCollider();
const lm=createLandmarkManager({scene:new Scene(),coll,heightAt,hasTerrainAt:()=>loaded,nearScale:()=>quality});
const e=lm.get(id);
// Keep nearby solids in the optional survey run, including the building
// east of the station. Heights move with the same tile.
const neighbours=(files.length ? read(files[0]).houses||[] : []).filter(({pts})=>
  pts.some(([x,z])=>Math.hypot(x-e.x,z-e.z)<175)).map(({pts,h})=>{
  const X=pts.map(p=>p[0]),Z=pts.map(p=>p[1]);
  return {pts:Float32Array.from(pts.flat()),h,x0:Math.min(...X),x1:Math.max(...X),
    z0:Math.min(...Z),z1:Math.max(...Z)};
});
coll.addExtra(neighbours);
const floor=(x,z,y,step)=>Math.max(heightAt(x,z),lm.platformAt(x,z,y,step));
const pos=(u,v)=>{
  const [dx,dz]=at(u,v),x=e.x+dx,z=e.z+dz;
  return new Vector3(x,floor(x,z),z);
};
const round=x=>+x.toFixed(4);

async function enter(i){
  const survey=files.length?read(files[i]):null;
  let base;
  for(const {tz,H,C} of tiles){
    H.fill(i?50.2:44.2);C.fill(0);
    if(survey){
      assert.ok(survey.id===id&&Math.hypot(survey.x-e.x,survey.z-e.z)<.01);
      for(const [x,z,h,c] of survey.points){
        const ix=(x-99980)/10,iz=(z-tz*1000+20)/10;
        if(ix<0||ix>=105||iz<0||iz>=105)continue;
        H[ix+105*iz]=h; C[ix+105*iz]=c;
      }
    }else for(let k=0;k<H.length;k++){
      const x=k%105-60,z=(tz-268)*100+Math.floor(k/105)-2;
      H[k]+=i?.14*x-.018*z:.72*x+.16*z;
    }
    const group=pads.filter(p=>p[1]===tz), anchor=group[0][2];
    base=H[anchor];
    assert.notEqual(C[anchor],3);
    const before=H.slice();
    terracePads(100,tz,H,C,new Uint8Array(H.length).fill(i),pads);
    for(const [,,q,cells,needs] of group){
      for(const [offset,dm] of cells){
        const k=q+offset;
        assert.notEqual(C[k],3);
        if(i&&needs)assert.equal(H[k],before[k]);
        else assert.ok(Math.abs(H[k]-H[q]-dm/10)<1e-5,'cell '+[tz,q,offset]);
      }
    }
  }
  for(let z=0;z<=4;z++)for(let x=49;x<71;x++)
    assert.equal(tiles[0].H[(100+z)*105+x],tiles[1].H[z*105+x]);
  for(const b of neighbours)b.top=b.h+heightAt(b.x0,b.z0);
  loaded=true;
  for(let j=0;j<34;j++)lm.update(pos(-13,-42));
  await Promise.all([e.collP,e.nearPromise]);
  assert.ok(e.nearLoaded&&e.detailParts?.length===1&&e.demSynced);
  assert.ok(Math.abs(e.y-base-.2)<.0001&&Math.abs(e.nearGroup.position.y-e.y)<.001,'anchor '+[e.y,base]);
  assert.equal(e.footprints.length,site.coll.length);
  for(const [j,t] of site.coll.entries()){
    const fp=e.footprints[j];
    assert.ok(Math.abs(fp.top-e.y-(t[4]??t.h))<.001);
    if(t[6]!=null)assert.ok(Math.abs(fp.low-e.y-t[6])<.001);
  }
  const [part]=e.detailParts;
  assert.ok(part.castShadow&&part.receiveShadow&&part.material.emissiveMap);
  for(const k of [.6,1]){
    quality=k;
    for(const d of [detailWithin-1,detailWithin+1,detailWithin-1]){
      lm.update(new Vector3(e.x+d,e.y+1.61,e.z));
      assert.equal(part.geometry.drawRange.count,d<detailWithin?Infinity:standardCount);
    }
  }
  quality=.6;
  for(const [id,intensity] of [['morning',0],['night',site.emissiveNight],['morning',0]]){
    lm.setTod({id});
    assert.equal(part.material.emissiveIntensity,intensity);
  }
  console.log({overview:!!i,anchor:round(base),datum:round(e.y)});
}

let walks=0,cameras=0,maxStep=0,clearance=Infinity,contact=Infinity,sole=0,room=Infinity;
function follow(run,bike,route){
  const a=pos(...route[0]),person=new Group(),keys=new Set(['KeyW']);
  for(const joint of ['la','ra','ll','rl'])person.userData[joint]=new Group();
  if(run)keys.add('ShiftLeft');
  const state={pos:a,vy:0,yaw:0,walkPhase:0,onGround:true,mode:'walk',camYaw:0,bike};
  const noop=()=>{};
  const {updateWalk}=createWalking([coll,state,{},{},keys,new Vector3()],
    [heightAt,floor,noop,()=>person,noop,noop,noop],{t:[],lsK:[]});
  for(const [x,z] of route.slice(1)){
    const goal=pos(x,z);
    let gap=Infinity;
    for(let j=0;j<2400;j++){
      const dx=a.x-goal.x,dz=a.z-goal.z;
      gap=Math.hypot(dx,dz);
      if(gap<.024)break;
      state.camYaw=Math.atan2(dx,dz);
      const h=a.y;
      updateWalk(Math.min(.05,gap/(bike?10.5:run?5:1.4)));
      maxStep=Math.max(maxStep,Math.abs(h-a.y));
      assert.ok(state.onGround&&Math.abs(h-a.y)<.16,'drop '+[x,z,h,a.y]);
    }
    assert.ok(gap<.024,'blocked '+[run,bike,x,z,gap]);
  }
  walks++;
}
const hit=new Vector3();
function rays(u,v,h,dir){
  const ray=new Ray(new Vector3(at(u,v)[0],h,at(u,v)[1]),dir.normalize());
  let near=Infinity,far;
  for(let j=0;j<I.length;j+=3){
    if(j===standardCount)far=near;
    if(ray.intersectTriangle(V[I[j]],V[I[j+1]],V[I[j+2]],false,hit))near=Math.min(near,hit.distanceTo(ray.origin));
  }
  return [near,far];
}
function camera(u,v,du,dy,dv,touch=false){
  const aim=pos(u,v),[dx,dz]=at(du,dv);
  aim.y+=1.61;
  const lens=aim.clone().add(new Vector3(dx,dy,dz));
  createWalkCamera(coll)(lens,aim,1/60);
  const length=lens.distanceTo(aim);
  // The boom can rise when shortened. Use the returned ray.
  const arm=lens.sub(aim);
  for(const t of rays(u,v,aim.y-e.y,arm)){
    if(touch)contact=Math.min(contact,t-length);
    else clearance=Math.min(clearance,t-length);
    assert.ok(t>length+(touch ? .025 : .105),'lens '+[u,v,du,dy,dv,t,length]);
  }
  cameras++;
}

// Pedestrian links from the two mapped bus stops. The attached K4
// vestibule is tested separately, independently of this GLB.
const C=plan.centre;
function stationLocal(x,z) {
  return [(x-e.x)*Math.cos(angle)-(z-e.z)*Math.sin(angle),
    (x-e.x)*Math.sin(angle)+(z-e.z)*Math.cos(angle)];
}
const stops=read('public/bus/gyeongnam/t_12_33.json').s
  .filter(([x,z,,,n])=>n==='진주역'&&Math.hypot(x/10-e.x,z/10-e.z)<110)
  .map(([x,z])=>stationLocal(x/10,z/10));
assert.equal(stops.length,2);
function walkSite(){
  for(const u of [C-6.25,C,C+6.25]){
    for(const stop of stops){
      const route=[stop,[C,-63],[u,-39.8],[u,-27.6]];
      for(const [run,bike] of [[false,false],[true,false],[false,true]]){
        follow(run,bike,route);
        follow(run,bike,[...route].reverse());
      }
    }
    for(const v of [-65,-48.2,-35.5,-33.6,-32,-30.2,-27.6]){
      const p=pos(u,v), y=p.y-e.y;
      const people=lm.platformAt(p.x,p.z,p.y,.4,true);
      assert.ok(Math.abs(people-p.y)<.01&&Math.abs(y-grade(v))<.004,'deck '+[u,v,y,people]);
      for(const t of rays(u,v,y+1.61,new Vector3(0,-1,0))){
        assert.ok(Number.isFinite(t),'gap in paving '+[u,v]);
        sole=Math.max(sole,Math.abs(1.61-t));
      }
      if(v>-30.8)for(const t of rays(u,v,y+1.61,new Vector3(0,1,0))){
        assert.ok(Number.isFinite(t),'missing eave');
        room=Math.min(room,t+1.61);
      }
      camera(u,v,0,2,-6);
      camera(u,v,0,1.4,6,v>-30);
    }
    camera(u,-27.6,0,6,0,true);
  }
  for(const sign of [-1,1]){
    for(const x of plan.columns){
      const p=pos(C+x*sign,plan.porch);
      assert.ok(coll.push(p,.35,p.y+.5),'pillar '+x);
      camera(C+x*sign,-32.32,0,1.17,6,true);
    }
    const bed=pos(C+14*sign,-29.8);
    assert.ok(coll.push(bed,.35,bed.y+.46),'planter');
    const u=sign>0?-5.05:-18.95;
    for(const v of [11.51,15.27,19]){
      const p=pos(u,v);
      assert.ok(coll.push(p,.35,p.y+.52),'rail post');
    }
    const x=sign>0?-8:-16;
    follow(false,false,[[x+sign*9,16.91],[x,16.91],[x,11.1]]);
  }
  assert.ok(sole<.019&&room>4.22,'floor '+[sole,room]);
}
// The rail service owns the automatic doors. Use its station key,
// pin, orientation and placement rules, including the return-visit guard.
import * as T from 'three';
import {SEOUL_ORIGIN} from '../src/districts.js';
import {railNetwork} from '../public/metro/intercity.js';
import {railEntrances} from '../public/metro/rail-entry.js';
import {entrancePoint} from '../public/metro/metro-path.js';

function checkRail(i){
  const rail=railNetwork(SEOUL_ORIGIN),s=rail.stations.find(s=>s.name==='진주');
  assert.equal(s.id,'rail-26');
  const {front:a,plan:p}=s.hub;
  const [u,v]=stationLocal(a.x,a.z);
  assert.ok(Math.abs(u-C)<.002&&Math.abs(v-plan.front)<.002);
  assert.deepEqual(p.doors,[0,-6.25,6.25]);
  assert.equal(p.vestibule,19.8);
  const scene=new Scene(),prev=globalThis.document;
  const canvas=()=>new Proxy({measureText:()=>({width:80})},{get:(o,k)=>o[k]??(()=>{})});
  globalThis.document={...prev,createElement:()=>({getContext:canvas})};
  const portal=railEntrances(T,scene,()=>new T.BufferGeometry(),rail.stations,
    {collider:coll,isChunkLoaded:()=>true},floor,[]);
  try{
    assert.equal(portal.update(pos(C,-55)),s);
    const door=()=>scene.getObjectByName('rail-entrance');
    assert.equal(door().getObjectByName('metro-sign-rail-name'),undefined);
    assert.equal(door().getObjectsByProperty('name','metro-sign-rail-entry').length,3);
    for(const [j,x] of p.doors.entries()){
      const lip=pos(C+x,-27.6), target=pos(C+x,-27.43);
      assert.ok(!coll.hits(lip,1.18)&&Math.abs(lip.y+.035-s.y)<.001);
      const near=entrancePoint({x:a.x+x*Math.cos(a.yaw),z:a.z-x*Math.sin(a.yaw),yaw:a.yaw,scale:1},target);
      assert.ok(Math.abs(near.x)<.002&&near.z>.14&&near.z<.21);
      assert.equal(portal.update(target),s);
      const leaves=door().getObjectsByProperty('name','rail-sliding-door');
      assert.equal(leaves.length,6);
      assert.ok(leaves[2*j+1].position.x-leaves[2*j].position.x>4.5);
      for(const leaf of leaves)assert.ok(Math.abs(leaf.position.x)+.75<plan.jamb[0],'leaf through post');
      portal.update(pos(C,900));
      assert.ok(!portal.active);
      scene.userData.railNear={version:i+1,track:()=>[0,0,s.y]};
      portal.update(target);
      delete scene.userData.railNear;
      assert.ok(Math.hypot(s.exitX-a.x,s.exitZ-a.z)<.002,'portal moved at '+x);
    }
  }finally{portal.dispose();globalThis.document=prev;}
}


try{
  for(let j=0;j<32;j++)lm.update(new Vector3(e.x,e.demY,e.z));
  await Promise.all([e.collP,e.nearPromise]);
  assert.ok(e.nearLoaded&&!e.collF&&Math.abs(e.y-e.demY)<.001);
  for(const [j,i] of [1,0,1].entries()){
    await enter(i);
    walkSite();
    if(j<2)checkRail(i);
    if(j===1){
      lm.update(new Vector3(e.x+4800,e.y,e.z));
      assert.ok(!e.nearLoaded);
    }
  }
}finally{
  lm.dispose?.();globalThis.fetch=localFetch;restore();
}
console.log({walks,cameras,maxStep:round(maxStep),clearance:round(clearance),contact:round(contact),sole:round(sole),room:round(room)});
