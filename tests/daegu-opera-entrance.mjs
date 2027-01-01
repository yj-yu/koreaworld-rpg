// node tests/daegu-opera-entrance.mjs [terrain-detailed.json terrain-no-dem.json]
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
import {id,front,local,landing,operaSite,doors,plaza,street,world,posts,plan} from '../scripts/lib/daegu10/opera-doors.mjs';
import {ChunkCollider, sampleTri} from '../src/streamer.js';
import {createWalking} from '../src/walking.js';
import {createWalkCamera} from '../public/structs/walk-camera.js';
import {localLandmarkFiles} from './helpers/landmark-meshes.mjs';

const read=path=>JSON.parse(readFileSync(path,'utf8'));
const catalog=read('public/data/landmarks-meta.json');
const rows=catalog.meta.filter(e=>e.id===id);
assert.equal(rows.length,1);
const [site]=rows, packed=structuredClone(site);
assert.deepEqual(site,operaSite(site));
assert.equal(site.ry,0);
assert.ok(site.plat.every(t=>t.pts.every(([x,z])=>Math.hypot(x,z)<site.r)));
assert.throws(()=>operaSite({...site,ry:1}),/placement/);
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
let ground=()=>0, quality=.6, ready=false;
const heightAt=(x,z)=>ground(x,z), coll=new ChunkCollider();
const lm=createLandmarkManager({scene:new Scene(),coll,heightAt,hasTerrainAt:()=>ready,nearScale:()=>quality});
const e=lm.get(id);
const floor=(x,z,y,step)=>Math.max(heightAt(x,z),lm.platformAt(x,z,y,step));
const pos=(d,u,v)=>{
  const [a,b]=front(d,u,v), x=e.x+a,z=e.z+b;
  return new Vector3(x,floor(x,z),z);
};
const files=process.argv.slice(2);
const round=n=>+n.toFixed(4);
assert.ok(!files.length||files.length===2);
async function grade(i) {
  ready=true;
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
      const [u,v]=local(plaza,x-e.x,z-e.z);
      return i ? 40.48+.009*v : 33.90-.005*v+.002*u;
    };
  }
  const [a,b,dy]=site.groundOffset, base=heightAt(e.x+a,e.z+b)-dy;
  for(let j=0;j<34;j++)lm.update(pos(plaza,0,9));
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

const path='public/models/heroes/daegu-opera-house.glb';
assert.equal('public/'+site.glb,path);
const raw=readFileSync(path);
for(const blind of [false,true]) assert.ok(verifyGlbBuffer(raw,{blind}).passed,'watermark');
const doc=await new NodeIO().registerExtensions([KHRMeshQuantization]).readBinary(raw);
const root=doc.getRoot(), [node]=root.listNodes(), [p]=node.getMesh().listPrimitives();
assert.equal(root.listNodes().length,1);
assert.equal(node.getMesh().listPrimitives().length,1);
const {standardCount,detailWithin,everyDevice}=node.getExtras(), I=p.getIndices().getArray();
assert.ok(standardCount>0&&standardCount<I.length&&standardCount%3===0&&detailWithin>=206&&detailWithin<=208&&everyDevice);
assert.ok(standardCount/3<=2721&&I.length/3<=3459+6000&&raw.length<600000);
const P=p.getAttribute('POSITION'), matrix=new Matrix4().fromArray(node.getWorldMatrix());
const V=Array.from({length:P.getCount()},(_,j)=>new Vector3(...P.getElement(j,[])).applyMatrix4(matrix));
assert.ok(V.every(v=>v.y>=-3.01)&&Math.abs(Math.max(...V.map(v=>v.y))-32)<.01);
const m=p.getMaterial(),uv=p.getAttribute('TEXCOORD_0'), lanes=new Set();
const atlas=PNG.sync.read(Buffer.from(m.getEmissiveTexture().getImage()));
assert.deepEqual([atlas.width,atlas.height],[256,128]);
for(let j=0;j<uv.getCount();j++)lanes.add(Math.floor(atlas.width*uv.getElement(j,[])[0]));
for(let j=2;j<=23;j++)assert.ok(lanes.has(j),'missing palette '+j);
assert.ok(lanes.has(0)&&lanes.has(128)&&lanes.has(255));
const red=(i,y=57)=>atlas.data[4*(i+atlas.width*y)];
assert.ok(red(0)===0&&red(17)<red(18)&&red(18)<red(19)&&red(19)<red(20)&&red(20)<red(9));
assert.ok(red(19)>red(19,124)*1.36);
// Separate pools of light at both entrances, never the full plaza.
for(const i of [38,50,61,73,92,115])assert.ok(red(i,24)>red(i,118)*2&&red(i,24)>red(i<80?56:104,24)+39);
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
function rays(d,u,v,h,direction) {
  const [x,z]=front(d,u,v), ray=new Ray(new Vector3(x,h,z),direction);
  let near=Infinity,far;
  for(let j=0;j<I.length;j+=3){
    if(j===standardCount)far=near;
    if(ray.intersectTriangle(V[I[j]],V[I[j+1]],V[I[j+2]],false,hit))near=Math.min(near,hit.distanceTo(ray.origin));
  }
  return [near,far];
}

// Check a section through both flights at two offsets inside a glazed
// bay. The plaster behind them is 49 cm back. The flights must still
// be visible after the renderer drops the fine transoms at 207 m.
function checkFlights(){
  const [a,b]=[plan[8],plan[9]].map(x=>world(...x));
  const out=new Vector3(a[1]-b[1],0,b[0]-a[0]).normalize();
  for(const t of [.27,.73]) {
    const x=a[0]+t*(b[0]-a[0])+out.x, z=a[1]+t*(b[1]-a[1])+out.z;
    const [u,v]=local(plaza,x,z), h=3.45*(.50+t*.25);
    for(const y of [3.8+h,10.7-h]){
      const [near,far]=rays(plaza,u,v,y,out.clone().negate());
      assert.ok(Math.abs(near-far)<.005&&Math.abs(far-1.211)<.015,'stair at '+[t,y,near,far]);
    }
  }
}
const normal=d=>{
  const a=front(d,0,0),b=front(d,0,1);
  return new Vector3(b[0]-a[0],0,b[1]-a[1]).normalize();
};
const row=d=>Array.from({length:d.leaves},(_,i)=>d.w*((2*i+1)/d.leaves-1));
let walks=0,cameras=0,maxStep=0,error=0,headroom=Infinity,edgeStep=0,cover=-Infinity;
let sideStep=0, clearance=Infinity;
function shape(d) {
  const {back,w,wing,edge}=d;
  const into=normal(d).negate();
  for(const x of row(d))for(const delta of [-.57,0,.57]){
    const u=x+delta;
    for(const depth of rays(d,u,2,1.57,into))assert.ok(Math.abs(depth-(2-back))<.105,'glass '+[u,depth]);
    for(const v of [.32,.82,1.31,2.54,3.22,4.63,6.24,7.08]){
      const h=landing(d,u,v), a=pos(d,u,v);
      assert.ok(Math.abs(lm.platformAt(a.x,a.z)-e.y-h)<.001,'slope '+[u,v]);
      assert.ok(Math.abs(lm.platformAt(a.x,a.z,heightAt(a.x,a.z),1.3,true)-e.y-h)<.001);
      if(v<1)cover=Math.max(cover,heightAt(a.x,a.z)-e.y-h);
      for(const depth of rays(d,u,v,h+1.8,new Vector3(0,-1,0)))error=Math.max(error,Math.abs(depth-1.8));
      for(const depth of rays(d,u,v,h+.1,new Vector3(0,1,0)))headroom=Math.min(headroom,depth+.1);
    }
    const p=pos(d,u,edge-.001);
    edgeStep=Math.max(edgeStep,p.y-heightAt(p.x,p.z));
  }
  for (const side of [-1,1])for (const v of [.44,1.2,2.1,2.4,4.8,6.33]){
    const a=pos(d,side*(w+wing-.001),v);
    sideStep=Math.max(sideStep,a.y-heightAt(a.x,a.z));
    for(const x of [.15,wing/2,wing-.14]){
      const u=side*(w+x), h=landing(d,u,v), b=pos(d,u,v);
      assert.ok(Math.abs(lm.platformAt(b.x,b.z)-e.y-h)<.001,'side return '+[u,v]);
      for(const depth of rays(d,u,v,h+1.6,new Vector3(0,-1,0)))error=Math.max(error,Math.abs(depth-1.6));
    }
  }
  assert.ok(sideStep<.025&&error<.025&&headroom>2.45&&cover<.01&&edgeStep<.03,
    'apron '+[sideStep,error,headroom,cover,edgeStep]);
  for(let j=0;j<=d.leaves;j++){
    const u=w*(2*j/d.leaves-1), a=pos(d,u,.02);
    assert.ok(coll.push(a,.35,a.y+.5),'post '+j);
    for(const depth of rays(d,u,2,1.57,into))assert.ok(Math.abs(depth-1.95)<.025,'post surface '+[j,depth]);
  }
}
function follow(d,run,bike,route,door=false){
  const {back}=d, a=pos(d,...route[0]), person=new Group(), keys=new Set(['KeyW']);
  for(const joint of ['la','ra','ll','rl'])person.userData[joint]=new Group();
  if(run)keys.add('ShiftLeft');
  const state={pos:a,vy:0,yaw:0,walkPhase:0,onGround:true,mode:'walk',camYaw:0,bike};
  const noop=()=>{};
  const {updateWalk}=createWalking([coll,state,{},{},keys,new Vector3()],
    [heightAt,floor,noop,()=>person,noop,noop,noop],{t:[],lsK:[]});
  for(const [x,z] of route.slice(1)){
    const goal=pos(d,x,z);
    let gap=Infinity;
    for(let j=0;j<420;j++){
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
    if(door&&z===back+.46){
      for(let i=0;i<6;i++)updateWalk(.05);
      const [U,V]=local(d,a.x-e.x,a.z-e.z);
      assert.ok(Math.abs(V-back-.454)<.02&&Math.abs(U-x)<.035,'door '+[x,U,V]);
    }
  }
  walks++;
}

function walk(d,u,run,bike,start,v) {
  follow(d,run,bike,[[start,v],[u,v],[u,d.back+.46],[u,v],[start,v]],true);
}
// Walk between the two doors. Try the street side of all four posts
// and the short passage between the last post and the rounded lobby.
function around() {
  for(const v of [36.4,32.66]) {
    const path=[[-.03,v],[13,v],[19,35.2],[29,31.5],[36.5,22],[42,12],[44,5.44]];
    const route=[[1.32,.71],...path.map(p=>local(street,...world(...p))),
      local(street,...front(plaza,row(plaza)[0],.78))];
    for(const [run,bike] of [[false,false],[true,false],[true,true]])
      follow(street,run,bike,route.concat(route.slice(0,-1).reverse()));
  }
}
function camera(d,u,v,z,lo,hi) {
  const aim=pos(d,u,v);
  aim.y+=1.61;
  const lens=aim.clone().addScaledVector(normal(d),z);
  createWalkCamera(coll)(lens,aim,1/60);
  // A close wall raises the lens. Test horizontal travel as well as
  // actual oblique clearance, including the short elevated view.
  const gap=Math.hypot(lens.x-aim.x,lens.z-aim.z);
  lens.sub(aim);
  const length=lens.length();
  for(const hit of rays(d,u,v,aim.y-e.y,lens.normalize()))clearance=Math.min(clearance,hit-length);
  assert.ok(clearance>.12,'horizontal lens '+[u,v,z,clearance]);
  assert.ok(gap>lo&&gap<hi,'camera '+[u,v,gap,lo,hi]);
  cameras++;
}
function checkSight(d){
  for(const u of row(d)){
    for(const x of [u-.57,u,u+.57])for(const pitch of [.12,.32,.55,.8]){
      const v=d.back+1.5, eye=pos(d,x,v);
      eye.y+=1.61;
      const boom=eye.clone().addScaledVector(normal(d),-7*Math.cos(pitch));
      boom.y+=7*Math.sin(pitch);
      createWalkCamera(coll)(boom,eye,1/60);
      boom.sub(eye);
      const length=boom.length();
      assert.ok(length>.9&&length<2.7,'door boom '+[x,pitch,length]);
      for(const hit of rays(d,x,v,eye.y-e.y,boom.normalize()))clearance=Math.min(clearance,hit-length);
      cameras++;
    }
    assert.ok(clearance>.12,'lens clearance '+clearance);
    camera(d,u,3,-7,3.06,3.35);
    camera(d,u,.3,7,6.98,7.02);
    const aim=pos(d,u,.24);
    aim.y+=1.61;
    const lens=aim.clone();
    lens.y+=6;
    createWalkCamera(coll)(lens,aim,1/60);
    assert.ok(Math.abs(lens.y-e.y-2.72)<.015,'soffit '+[u,lens.y-e.y]);
    cameras++;
  }
}
function columns(){
  const d=street;
  for(const x of posts) {
    const t=x-d.u;
    const a=pos(d,t,5.35);
    assert.ok(coll.push(a,.35,a.y+.4),'street post '+x);
    for(const z of [-.74,.74]){
      const b=pos(d,t+z,5.35);
      assert.ok(!coll.push(b,.35,b.y+.4),'post bypass '+[x,z]);
    }
    // The eastern support is only 94 cm from the curving corner.
    // Approach the supports from open ground on the road side.
    camera(d,t,7.5,-7,1.74,1.78);
    for(const h of rays(d,t,7.5,1.6,normal(d).negate()))assert.ok(Math.abs(h-1.982)<.025,'column '+[x,h]);
    const down=rays(d,t,5.35,13,new Vector3(0,-1,0));
    assert.ok(down.every(n=>n>4&&n<4.5),'no post through wave '+down);
  }
}
try {
  checkFlights();
  // No tile yet. The manager must not replace the stored datum with
  // the zero returned by the provisional sampler.
  for(let j=0;j<32;j++)lm.update(new Vector3(e.x,e.demY,e.z));
  await Promise.all([e.collP,e.nearPromise]);
  assert.ok(e.nearLoaded&&Math.abs(e.y-e.demY)<.001&&Math.abs(e.nearGroup.position.y-e.demY)<.001);
  let first;
  for(const [visit,i] of [1,0,1].entries()){
    await grade(i);
    if(!visit)first=e.detailParts[0];
    else assert.equal(first===e.detailParts[0],visit===1);
    columns();
    around();
    for(const d of doors){
      shape(d);
      checkSight(d);
      for(const u of row(d))for(const delta of [-.47,0,.47])
        for(const [run,bike] of [[false,false],[true,false],[true,true]])
          for(const v of [9.35,1.54,3.62])walk(d,u+delta,run,bike,Math.sign(u)*(d===plaza?11:8.3),v);
    }
    checkPresentation(visit===1);
  }
} finally {
  lm.dispose();
  restore();
}
console.log({walks,cameras,sideStep:round(sideStep),clearance:round(clearance),maxStep:round(maxStep),edgeStep:round(edgeStep),cover:round(cover),
  error:round(error),headroom:round(headroom),near:I.length/3,far:standardCount/3,bytes:raw.length});
