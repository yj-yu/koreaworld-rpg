// node tests/busan-science.mjs [detailed-tile.json overview-tile.json]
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
import {id,xy,floor as slab} from '../scripts/lib/haeundae/science-entry.mjs';
import {sciencePads} from '../scripts/lib/haeundae/science-ground.mjs';
import {plan} from '../scripts/lib/haeundae/science.mjs';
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
assert.ok(site.ry===0&&!site.yOff&&site.walkSlope&&site.plat.length===2);
assert.deepEqual(site.viewColl,site.coll.map((_,i)=>i));

const expected=sciencePads();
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
assert.ok(everyDevice&&detailWithin>=300&&detailWithin<=310);
assert.ok(standardCount%3===0&&standardCount/3<=5400&&standardCount<I.length);
assert.ok(record.tris===I.length/3&&record.tris<=11500&&raw.length<=509000);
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

const H=new Float32Array(105*105),C=new Uint8Array(H.length);
const heightAt=(x,z)=>sampleTri(H,105,105,196980,261980,10,x,z,C);
const coll=new ChunkCollider();
const lm=createLandmarkManager({scene:new Scene(),coll,heightAt,hasTerrainAt:()=>loaded,nearScale:()=>quality});
const e=lm.get(id);
// Keep nearby solids in the optional survey run, including the building
// outside the museum grounds. Heights move with the same tile.
const neighbours=(files.length ? read(files[0]).houses||[] : []).filter(({pts})=>
  pts.some(([x,z])=>Math.hypot(x-e.x,z-e.z)<175)).map(({pts,h})=>{
  const X=pts.map(p=>p[0]),Z=pts.map(p=>p[1]);
  return {pts:Float32Array.from(pts.flat()),h,x0:Math.min(...X),x1:Math.max(...X),
    z0:Math.min(...Z),z1:Math.max(...Z)};
});
coll.addExtra(neighbours);
const floor=(x,z,y,step)=>Math.max(heightAt(x,z),lm.platformAt(x,z,y,step));
const pos=(u,v)=>{
  const x=e.x+u,z=e.z+v;
  return new Vector3(x,floor(x,z),z);
};
const round=x=>+x.toFixed(4);

async function enter(i){
  const survey=files.length?read(files[i]):null;
  const [,,anchor]=pads[0];
  H.fill(i?51.5:44.1);C.fill(0);
  if(survey){
    assert.ok(survey.id===id&&Math.hypot(survey.x-e.x,survey.z-e.z)<.01);
    for(const [x,z,h,c] of survey.points){
      const a=(x-196980)/10,b=(z-261980)/10;
      if(a<0||a>=105||b<0||b>=105)continue;
      H[a+105*b]=h; C[a+105*b]=c;
    }
  }else for(let k=0;k<H.length;k++){
    const x=k%105-21,z=Math.floor(k/105)-14;
    H[k]+=i?-.1*x-.21*z:.04*x+1.09*z;
  }
  const before=H.slice(), base=H[anchor];
  terracePads(197,262,H,C,new Uint8Array(H.length).fill(i),pads);
  for(const [,,q,cells,needs] of pads){
    assert.equal(H[q],base);
    for(const [offset,dm] of cells){
      const k=q+offset;
      assert.notEqual(C[k],3);
      if(i&&needs)assert.equal(H[k],before[k]);
      else assert.ok(Math.abs(H[k]-base-dm/10)<1e-5,'grade '+[q,offset]);
    }
  }
  for(const b of neighbours)b.top=b.h+heightAt(b.x0,b.z0);
  loaded=true;
  for(let j=0;j<34;j++)lm.update(pos(...xy(plan.main,0,11)));
  await Promise.all([e.collP,e.nearPromise]);
  assert.ok(e.nearLoaded&&e.detailParts?.length===1&&e.demSynced);
  assert.ok(Math.abs(e.y-base)<.0001&&Math.abs(e.nearGroup.position.y-e.y)<.001,'anchor '+[e.y,base]);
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

let walks=0,cameras=0,maxStep=0,contact=Infinity,sole=0,room=Infinity;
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
  const ray=new Ray(new Vector3(u,h,v),dir.normalize());
  let near=Infinity,far;
  for(let j=0;j<I.length;j+=3){
    if(j===standardCount)far=near;
    if(ray.intersectTriangle(V[I[j]],V[I[j+1]],V[I[j+2]],false,hit))near=Math.min(near,hit.distanceTo(ray.origin));
  }
  return [near,far];
}
function camera(u,v,du,dy,dv,touch=false){
  const aim=pos(u,v),dx=du,dz=dv;
  aim.y+=1.61;
  const lens=aim.clone().add(new Vector3(dx,dy,dz));
  createWalkCamera(coll)(lens,aim,1/60);
  const length=lens.distanceTo(aim);
  // The boom can rise when shortened. Use the returned ray.
  const arm=lens.sub(aim);
  for(const t of rays(u,v,aim.y-e.y,arm)){
    if(touch)contact=Math.min(contact,t-length);
    assert.ok(t>length+(touch ? .025 : .105),'lens '+[u,v,du,dy,dv,t,length]);
  }
  cameras++;
}


const {main,planet}=plan;
const entry=(u,v)=>xy(main,u,v), orbit=(u,v)=>xy(planet,u,v);
const direction=(frame,u,v)=>xy([0,0,frame[2]],u,v);
const collision=(p,h=.52)=>coll.push(p,.35,p.y+h);
// Keep pushing the real avatar after it touches the sliding doors.
// The portal overhang must not stop it 2.8 m early. No scripted interior.
let stops=0;
function stopAt(frame,lateral,gate){
  const person=new Group(),keys=new Set(['KeyW']);
  for(const joint of ['la','ra','ll','rl'])person.userData[joint]=new Group();
  const p=pos(...xy(frame,lateral,gate+4.21));
  const state={pos:p,vy:0,yaw:0,walkPhase:0,onGround:true,mode:'walk',camYaw:frame[2]};
  const noop=()=>{};
  const {updateWalk}=createWalking([coll,state,{},{},keys,new Vector3()],
    [heightAt,floor,noop,()=>person,noop,noop,noop],{t:[],lsK:[]});
  for(let i=0;i<91;i++)updateWalk(.05);
  const [x,z,a]=frame,dx=p.x-e.x-x,dz=p.z-e.z-z;
  const gap=dx*Math.sin(a)+dz*Math.cos(a)-gate;
  const drift=dx*Math.cos(a)-dz*Math.sin(a)-lateral;
  assert.ok(gap>.33&&gap<.72&&Math.abs(drift)<.05&&state.onGround,'door stop '+[lateral,gap,drift]);
  stops++;
}
function walkSite(){
  // Go from the south forecourt to each main door. The roof extends over
  // this route, while the two glazed lines must actually stop the player.
  for(const u of [-4.3,0,4.3]){
    const route=[entry(0,25),entry(u,16),entry(u,7.52)];
    for(const [run,bike] of [[false,false],[true,false],[false,true]]){
      follow(run,bike,route);
      follow(run,bike,[...route].reverse());
    }
  }
  for(const p of [-6.33,6.33])assert.ok(collision(pos(...entry(p,9.38))),'jamb');
  // Return via the actual open side of the building, clear of both benches.
  for(const [run,bike] of [[false,false],[true,false],[false,true]]){
    const route=[entry(0,7.52),entry(0,12.05),entry(-13,12.05),[-26,13],[-39,6],orbit(0,20),orbit(0,11.65)];
    follow(run,bike,route);
    follow(run,bike,[...route].reverse());
  }
  // Walk along the arcade and face it from the orange court.
  const apron=plan.link;
  for(const x of [1.5,11.3]){
    const p=pos(...xy(apron,x,.18));
    assert.ok(collision(p),'open connector');
  }
  const arcWalk=[orbit(0,19),xy(apron,7.2,10.45),xy(apron,7.2,2.4),xy(apron,14,2.4)];
  follow(false,false,arcWalk);
  follow(false,false,[...arcWalk].reverse());
  for(const x of plan.benches)assert.ok(collision(pos(...entry(x,1.86))),'bench');
  for(const [frame,door,half,end] of [[main,plan.gate,4.47,16.7],[planet,plan.slice,2.58,22.3]]){
    const aim=(x,z,dx,h,dz,touch=false)=>{
      const [u,v]=xy(frame,x,z),[du,dv]=direction(frame,dx,dz);
      camera(u,v,du,h,dv,touch);
    };
    for(const x of [-half,0,half]){
      stopAt(frame,x,door);
      assert.ok(collision(pos(...xy(frame,x,door+.08))),'passed a glass leaf');
      for(const z of [door+.74,door+2.24,end-.3]){
        const [u,v]=xy(frame,x,z),p=pos(u,v),y=p.y-e.y;
        assert.ok(!collision(p),'solid over approach '+[x,z]);
        const pass=lm.platformAt(p.x,p.z,p.y,.4,true);
        assert.ok(Math.abs(pass-p.y)<.01&&Math.abs(y-slab)<.003,'floor '+[u,v,y,pass]);
        for(const t of rays(u,v,y+1.61,new Vector3(0,-1,0))){
          assert.ok(Number.isFinite(t),'gap in paving');
          sole=Math.max(sole,Math.abs(1.61-t));
        }
        if(z<door+1)for(const t of rays(u,v,y+1.61,new Vector3(0,1,0))){
          assert.ok(Number.isFinite(t),'gap above a threshold');
          room=Math.min(room,t+1.61);
        }
        aim(x,z,0,1.4,-6,true);
        aim(x,z,0,1.4,6);
      }
      for(const sign of [-1,1])aim(x,door+.74,6*sign,1.4,0,true);
    }
  }
  assert.ok(sole<.042&&room>3.7,'surfaces '+[sole,room]);
}
try{
  for(let j=0;j<32;j++)lm.update(new Vector3(e.x,e.demY,e.z));
  await Promise.all([e.collP,e.nearPromise]);
  assert.ok(e.nearLoaded&&!e.collF&&Math.abs(e.y-e.demY)<.001);
  for(const [j,i] of [1,0,1].entries()){
    await enter(i);
    walkSite();
    if(j===1){
      lm.update(new Vector3(e.x+4800,e.y,e.z));
      assert.ok(!e.nearLoaded);
    }
  }
}finally{
  lm.dispose?.();globalThis.fetch=localFetch;restore();
}
console.log({walks,stops,cameras,maxStep:round(maxStep),contact:round(contact),sole:round(sole),room:round(room)});
