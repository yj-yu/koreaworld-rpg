// node tests/sasang-terminal.mjs [detailed-tile.json overview-tile.json]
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
import {id,PLAN,portal,at,wings,gates,grade,wall,terraces,crossfall,entry} from '../scripts/lib/nampo/sasang-plan.mjs';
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
const pads=read('public/data/korea-atlas.json').cfg.pads.filter(p=>p[0]===176&&p[1]===266&&[7019,7124].includes(p[2]));
assert.deepEqual(pads,terraces());
const [[,,anchor,cells]]=pads;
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
assert.ok(everyDevice&&detailWithin>=195&&detailWithin<=220);
assert.ok(standardCount%3===0&&standardCount/3<=4800&&standardCount<I.length);
assert.ok(record.tris===I.length/3&&record.tris<=10911&&raw.length<350000);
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
const H=new Float32Array(105*105), C=new Uint8Array(H.length);
const heightAt=(x,z)=>sampleTri(H,105,105,175980,265980,10,x,z,C);
const coll=new ChunkCollider();
const lm=createLandmarkManager({scene:new Scene(),coll,heightAt,hasTerrainAt:()=>loaded,nearScale:()=>quality});
const e=lm.get(id);
// Keep nearby solids in the optional survey run, including the building
// between Sasang station and the square. Heights move with the same tile.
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
  H.fill(i?56.5:3.8);C.fill(0);
  if(files.length){
    const a=read(files[i]);
    assert.ok(a.id===id&&Math.hypot(a.x-e.x,a.z-e.z)<.01);
    for(const [x,z,h,c] of a.points){
      const ix=(x-175980)/10,iz=(z-265980)/10;
      if(ix<0||ix>=105||iz<0||iz>=105)continue;
      H[ix+105*iz]=h; C[ix+105*iz]=c;
    }
  }else for(let q=0;q<H.length;q++){
    const x=q%105-89,z=Math.floor(q/105)-66;
    H[q]+=i?.63*x-.01*z:.15*x+.022*z;
  }
  const base=H[anchor];
  assert.notEqual(C[anchor],3);
  for(const [offset] of cells){
    assert.notEqual(C[anchor+offset],3);
  }
  terracePads(176,266,H,C,new Uint8Array(H.length).fill(i),pads);
  const adjusted=new Map(cells);
  if(!i)for(const [off,dm] of pads[1][3])adjusted.set(off+105,dm);
  for(const [offset,dm] of adjusted)assert.ok(Math.abs(H[anchor+offset]-base-dm/10)<1e-5);
  for(const b of neighbours)b.top=b.h+heightAt(b.x0,b.z0);
  loaded=true;
  for(let j=0;j<34;j++)lm.update(pos(46,27));
  await Promise.all([e.collP,e.nearPromise]);
  assert.ok(e.nearLoaded&&e.detailParts?.length===1&&e.demSynced);
  assert.ok(Math.abs(e.y-base-crossfall*(e.x-176870))<.0001&&Math.abs(e.nearGroup.position.y-e.y)<.001,'anchor '+[e.y,base]);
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
    else clearance=Math.min(clearance,t-length);
    assert.ok(t>length+(touch ? .025 : .105),'lens '+[u,v,du,dy,dv,t,length]);
  }
  cameras++;
}
// The express coach index and two kerb stops are west of the hall. A
// local city-bus stop beside the station is east. These are routes on
// the terrain and the landmark solids, not a test of the traffic service.
const local=(x,z)=>[x-e.x,z-e.z];
const coachIndex=read('public/bus/coach/index.json').s;
const n=coachIndex.findIndex(([s,x,z])=>s==='부산서부'&&Math.hypot(x-e.x,z-e.z)<150);
assert.ok(n>=0);
const arrivals=[local(...coachIndex[n].slice(1))];
for(const [x,z,,,stop] of read('public/bus/coach/t_22_33.json').s){
  if(stop===n)arrivals.push(local(x/10,z/10));
}
assert.equal(arrivals.length,3);
const sasang=read('public/bus/gyeongnam/t_22_33.json').s.find(([x,z,,,name])=>
  name==='서부시외버스터미널.사상역'&&Math.hypot(x/10-e.x-111,z/10-e.z+62)<3);
assert.ok(sasang);
const corner=j=>PLAN[j].map((x,k)=>x*1.06);
const [west,north]=gates;
const centre=g=>{const j=Math.floor((g.posts.length-1)/2);return (g.posts[j]+g.posts[j+1])/2};
const route=[
  at(8,centre(west),1.4),at(8,west.b,1.6),corner(9),corner(10),
  at(10,north.a,1.6),at(10,north.b,1.6),corner(0),at(0,1.1,1.6),at(0,portal,1.6)
];
function walkSite(){
  if(neighbours.length){
    // The direct line from the east kerb runs into a 31 m building.
    // Round it to the south via the open plaza.
    const obstruction=pos(90,-54);
    assert.ok(coll.push(obstruction,.35,obstruction.y+.5),'missing east wall');
  }
  const routes=[
    ...arrivals.map(start=>[start,[-47,-2],at(8,centre(west),8.3),route[0]]),
    route,[local(sasang[0]/10,sasang[1]/10),[107,-47],[75,-32],at(0,portal,10),at(0,portal,.81)],
    ...gates.map(g=>[at(g.i,g.a,3.2),at(g.i,g.b,3.2)]),
    [at(0,portal,10),at(0,portal,.75)]
  ];
  for(const path of routes)for(const [run,bike] of [[false,false],[true,false],[true,true]]){
    follow(run,bike,path);
    follow(run,bike,[...path].reverse());
  }
  for(const g of wings){
    const s=g.i===0?portal:centre(g);
    const {dx,dz}=wall(g.i);
    const point=pos(...at(g.i,s,.26));
    assert.ok(coll.push(point,.35,point.y+.5),'door edge '+g.i);
    for(const h of [0,.28]){
      const depth=-7*Math.cos(h);
      camera(...local(point.x,point.z),dz*depth,7*Math.sin(h),-dx*depth,true);
      camera(...at(g.i,s,1.8),dz*depth,7*Math.sin(h),-dx*depth);
    }
    for(const t of g.posts){
      const pole=pos(...at(g.i,t,g.d-.17));
      assert.ok(coll.push(pole,.35,pole.y+.5),'upright '+[g.i,t]);
      camera(...at(g.i,t,2.37),dz*7,0,-dx*7);
      camera(...at(g.i,t,2.37),0,7,0);
    }
    for(const [j,t] of g.posts.slice(1).entries()){
      const m=(t+g.posts[j])/2;
      for(const d of [2.35,3.27,g.d]){
        const [u,v]=at(g.i,m,d);
        const p=pos(u,v),y=p.y-e.y;
        const people=lm.platformAt(p.x,p.z,p.y,.4,true);
        assert.ok(Math.abs(people-p.y)<.01&&Math.abs(y-grade(u))<.004,'deck '+[g.i,u,v,y]);
        for(const t of rays(u,v,y+1.61,new Vector3(0,-1,0))){
          sole=Math.max(sole,Math.abs(1.61-t));
        }
        for(const t of rays(u,v,y+1.61,new Vector3(0,1,0))){
          assert.ok(Number.isFinite(t),'open shelter '+[g.i,u,v]);
          room=Math.min(room,t+1.61);
        }
      }
    }
  }
  assert.ok(sole<.025&&room>3.62,'floor '+[sole,room]);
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
console.log({walks,cameras,maxStep:round(maxStep),clearance:round(clearance),contact:round(contact),sole:round(sole),room:round(room)});
