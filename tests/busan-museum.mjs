// node tests/busan-museum.mjs [detailed-tile.json overview-tile.json]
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
import {id, xy, west, east, plan, museumPads, withMuseumPads, museumAccess} from '../scripts/lib/r7-busan-ulsan/museum-ground.mjs';
import {terracePads} from '../src/korea-stream.js';
import {ChunkCollider,sampleTri} from '../src/streamer.js';
import {arrivalLevels, canLeave, settleArrival} from '../src/arrival.js';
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
assert.ok(site.ry===0&&!site.yOff&&site.walkSlope&&site.plat.length===5);
assert.deepEqual(site.viewColl,site.coll.map((_,i)=>i));

assert.deepEqual(site.coll,museumAccess().coll);
assert.deepEqual(site.plat,museumAccess().plat);
const expected=museumPads();
const pads=read('public/data/korea-atlas.json').cfg.pads.filter(([tx,tz,q])=>
  expected.some(a=>a[0]===tx&&a[1]===tz&&a[2]===q));
assert.deepEqual(pads,expected);
{
  const [[x,z,q]]=pads, other=[x,z,q+900,[[1,0]]];
  const keep=withMuseumPads([other]);
  assert.deepEqual(keep,[other,...pads]);
  assert.deepEqual(withMuseumPads(keep),keep);
  assert.throws(()=>withMuseumPads([pads[0]]),/existing/);
  assert.throws(()=>withMuseumPads([[x,z,q+5,[[-5,0]]]]),/overlap/);
  assert.throws(()=>withMuseumPads([[x,z,q+5,[],0,[],[],null,[[-6,2]]]]),/overlap/);
  assert.throws(()=>withMuseumPads([[x,z,q-215,[]]]),/overlap/);
}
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
assert.ok(everyDevice&&detailWithin===249);
assert.ok(standardCount%3===0&&standardCount/3<=3800&&standardCount<I.length);
assert.ok(record.tris===I.length/3&&record.tris<=3798+6400&&raw.length<=144368+500000);
const P=p.getAttribute('POSITION'),matrix=new Matrix4().fromArray(node.getWorldMatrix());
const V=Array.from({length:P.getCount()},(_,j)=>new Vector3(...P.getElement(j,[])).applyMatrix4(matrix));
const m=p.getMaterial(),uv=p.getAttribute('TEXCOORD_0');
const atlas=PNG.sync.read(Buffer.from(m.getEmissiveTexture().getImage()));
assert.deepEqual([atlas.width,atlas.height],[32,32]);
assert.ok(uv.getCount()===V.length&&m.getExtras().receiveShadow);
// Inspect actual baked samples at the main leaves, sidelights and fixed
// panes. Keep the cool windows visibly distinct after dark.
const colour=p.getAttribute('COLOR_0');
const sample = (a,b,depth) => {
  const hits=[];
  for(const [i,p] of V.entries()){
    if(p.y<2.54 || p.y>5.31)continue;
    const [red,green,blue]=colour.getElement(i,[]);
    if(blue<=red*1.23 || green<=red*1.08)continue;
    const u=p.x*Math.cos(west[2])-p.z*Math.sin(west[2]);
    const v=p.x*Math.sin(west[2])+p.z*Math.cos(west[2]);
    if(Math.abs(u)>a && Math.abs(u)<b && Math.abs(v-depth)<.012)hits.push(uv.getElement(i,[]));
  }
  assert.ok(hits.length>=4,'light samples '+[a,b,depth]);
  return [0,1].map(k=>hits.reduce((sum,q)=>sum+q[k],0)/hits.length);
};
const centreLight=sample(-.1,1.21,plan.gate), sideLight=sample(3.3,5.14,plan.gate);
console.log({centreLight,sideLight});
assert.ok(centreLight[0]>sideLight[0]+.12 && sideLight[1]>centreLight[1]+.15,
  'porch lights '+[centreLight,sideLight]);
console.log({standard:standardCount/3,full:I.length/3,bytes:raw.length});
const restore=localLandmarkFiles(), localFetch=globalThis.fetch;
globalThis.fetch=async input=>(input.url??input)==='data/landmarks-meta.json'?Response.json(catalog):localFetch(input);
const {createLandmarkManager}=await import('../src/landmarks/index.js');
let loaded=false,quality=.6;

const H=new Float32Array(105*105),C=new Uint8Array(H.length);
const heightAt=(x,z)=>sampleTri(H,105,105,185980,269980,10,x,z,C);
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
  H.fill(i?29:13.2);C.fill(0);
  if(survey){
    assert.ok(survey.id===id&&Math.hypot(survey.x-e.x,survey.z-e.z)<.01);
    for(const [x,z,h,c] of survey.points){
      const a=(x-185980)/10,b=(z-269980)/10;
      if(a<0||a>=105||b<0||b>=105)continue;
      H[a+105*b]=h; C[a+105*b]=c;
    }
  }else for(let k=0;k<H.length;k++){
    const x=k%105-74,z=Math.floor(k/105)-40;
    H[k]+=i?-.1*x-.21*z:.04*x+1.09*z;
  }
  const before=H.slice(), base=H[anchor];
  terracePads(186,270,H,C,new Uint8Array(H.length).fill(i),pads);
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
  for(let j=0;j<34;j++)lm.update(pos(...xy(west,0,32)));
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
      updateWalk(Math.min(.05,gap/(bike?(run?10.5:6.5):run?5:1.4)));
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
function camera(u,v,du,dy,dv){
  const aim=pos(u,v),dx=du,dz=dv;
  aim.y+=1.61;
  const lens=aim.clone().add(new Vector3(dx,dy,dz));
  createWalkCamera(coll)(lens,aim,1/60);
  const length=lens.distanceTo(aim);
  // The boom can rise when shortened. Use the returned ray.
  const arm=lens.sub(aim);
  for(const t of rays(u,v,aim.y-e.y,arm)){
    contact=Math.min(contact,t-length);
    assert.ok(t>length+.08,'lens '+[u,v,du,dy,dv,t,length]);
  }
  cameras++;
}


const entry=(u,v)=>xy(west,u,v), link=(u,v)=>xy(east,u,v);
const collision=(p,h=.5)=>coll.push(p,.35,p.y+h);
const aim=(u,v,du,h,dv)=>{
  const [x,z]=entry(u,v),[dx,dz]=entry(du,dv);
  camera(x,z,dx,h,dz);
};

let stops=0;
function stopAt(u,start,gate){
  const person=new Group(),keys=new Set(['KeyW']);
  for(const joint of ['la','ra','ll','rl'])person.userData[joint]=new Group();
  const p=pos(...entry(u,start));
  const state={pos:p,vy:0,yaw:0,walkPhase:0,onGround:true,mode:'walk',camYaw:west[2]};
  const noop=()=>{};
  const {updateWalk}=createWalking([coll,state,{},{},keys,new Vector3()],
    [heightAt,floor,noop,()=>person,noop,noop,noop],{t:[],lsK:[]});
  for(let i=0;i<245;i++)updateWalk(.05);
  const dx=p.x-e.x,dz=p.z-e.z;
  const gap=dx*Math.sin(west[2])+dz*Math.cos(west[2])-gate;
  const drift=dx*Math.cos(west[2])-dz*Math.sin(west[2])-u;
  assert.ok(gap>.31&&gap<.44&&Math.abs(drift)<.051&&state.onGround,'stop '+[u,gate,gap,drift]);
  stops++;
}

function walkSite(){
  const {steps:[a,b,c,d],base,floor:top,gate,upper,lower}=plan;
  const rise=(top-base)/(upper+lower);
  const mids=(start,end,n)=>Array.from({length:n},(_,i)=>start+(end-start)*(i+.5)/n);
  for(const u of [-4.21,-1.29,1.29,4.21]){
    const path=[entry(0,49),entry(u,31.2),entry(u,gate+.75)];
    for(const [run,bike] of [[false,false],[true,false],[false,true],[true,true]]){
      follow(run,bike,path);
      follow(run,bike,[...path].reverse());
    }
    stopAt(u,31.2,gate);
    const points=[gate+.84,20,21.4, ...mids(a,b,upper),(b+c)/2,...mids(c,d,lower),30,36,43.2];
    for(const v of points){
      const [x,z]=entry(u,v),p=pos(x,z),y=p.y-e.y;
      const measured=v<a?top:v<b?top-rise*Math.floor((v-a)*upper/(b-a)):
        v<c?base+lower*rise:v<d?base+rise*Math.ceil((d-v)*lower/(d-c)):base;
      assert.ok(!collision(p),'solid on steps '+[u,v,y]);
      const pass=lm.platformAt(p.x,p.z,p.y,.4,true);
      assert.ok(Math.abs(pass-p.y)<.001&&Math.abs(y-measured)<.001,'rise '+[u,v,y,measured,pass]);
      for(const t of rays(x,z,y+1.61,new Vector3(0,-1,0))){
        assert.ok(Number.isFinite(t),'gap in paving');
        sole=Math.max(sole,Math.abs(1.61-t));
      }
      if(v<gate+1)for(const t of rays(x,z,y+1.61,new Vector3(0,1,0))){
        assert.ok(Number.isFinite(t),'gap above doorway');
        room=Math.min(room,t+1.61);
      }
      if(v<gate+.92||v===20||v===21.4||v===(b+c)/2||v===30){
        aim(u,v,0,1.4,-6);
        aim(u,v,0,1.4,6);
        for(const j of [-1,1])aim(u,v,j*6,1.4,0);
      }
    }
  }
  // A central flower bed divides the stairs. Check a usable standing
  // place in front of the left lane, beyond the outer eave.
  const pin=pos(...entry(-1.29,32.12)),start=pin.clone();
  settleArrival(coll,pin,floor);
  const [walk,roof]=arrivalLevels(coll,pin,floor);
  assert.ok(pin.distanceTo(start)<.01 && roof<=walk+.5 && canLeave(coll,pin,floor),'forecourt approach');
  stopAt(0,31.2,d);
  for(const j of [-1,1]){
    assert.ok(collision(pos(...entry(j*20.4/9,21.4))),'porch pier');
    assert.ok(collision(pos(...entry(j*plan.lamps,26.75))),'stone lantern');
    assert.ok(collision(pos(...entry(j*8.43,23.81))),'hedge');
    assert.ok(!collision(pos(...entry(j*8.54,27.61))),'walk beside lantern');
    assert.ok(collision(pos(...entry(j*6.52,25.86))),'side wall');
    assert.ok(collision(pos(...entry(j*1.25,gate+.03))),'door');
  }
  // Pass along the open sides, below the skybridge and round its leg.
  assert.ok(collision(pos(...link(31.5,0))),'skybridge pier');
  for(const u of [26.5,34.32]){
    const path=[link(u,-11),link(u,0),link(u,8)];
    follow(false,false,path);
    follow(false,false,[...path].reverse());
    const [x,z]=link(u,0);
    camera(x,z,1.8,5.8,3);
  }
  const terrace=[entry(0,19.27),entry(19.03,19.27),entry(19.03,-19.25),entry(-19.03,-19.25),
    entry(-19.03,19.27),entry(0,19.27)];
  follow(false,false,terrace);
  follow(true,false,[...terrace].reverse());
  assert.ok(sole<.042&&room>2.72,'surfaces '+[sole,room]);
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
