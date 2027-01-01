// node tests/cheonan-terminal.mjs [detailed-tile.json overview-tile.json]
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
import {id,ry,doors,turn,posts,beds,pavement,walls,grade,stops} from '../scripts/regional-landmarks/chungcheong/cheonan-plan.mjs';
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
assert.deepEqual(site,read('scripts/regional-landmarks/bespoke/'+id+'.json').meta);
assert.equal(site.ry,ry);
assert.ok(!site.yOff&&site.walkSlope&&JSON.stringify(site.coll).length<1500);
assert.deepEqual(site.coll,walls());
assert.deepEqual(site.plat,pavement());
assert.deepEqual(site.viewColl,site.coll.map((_,i)=>i));
const pads=read('public/data/korea-atlas.json').cfg.pads.filter(p=>p[0]===15&&p[1]===82&&p[2]===9420);
assert.equal(pads.length,1);
const [[,,anchor,cells,needsDem,,,level]]=pads;
assert.ok(!needsDem&&level==null&&cells.length>100);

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
assert.ok(everyDevice&&detailWithin>=245&&detailWithin<=300);
assert.ok(standardCount%3===0&&standardCount/3<=4800&&standardCount<I.length);
assert.ok(record.tris===I.length/3&&record.tris<=10400&&raw.length<620000);
const P=p.getAttribute('POSITION'),matrix=new Matrix4().fromArray(node.getWorldMatrix());
const V=Array.from({length:P.getCount()},(_,j)=>new Vector3(...P.getElement(j,[])).applyMatrix4(matrix));
const m=p.getMaterial(),uv=p.getAttribute('TEXCOORD_0');
const atlas=PNG.sync.read(Buffer.from(m.getEmissiveTexture().getImage()));
assert.deepEqual([atlas.width,atlas.height],[512,256]);
// Each of the 21 hanging boards has warm lettering on both faces,
// including the far model. Each face must read from its own direction.
const faces=new Set();
for(let j=0;j<standardCount;j++){
  const k=I[j],{x,y,z}=V[k];
  if(y<3.81||y>4.56||z< -29.31||z> -28.51)continue;
  const i=Math.round((x+1.85)/4.03),dx=x-(-1.85+i*4.03);
  if(i<0||i>20||Math.abs(Math.abs(dx)-.085)>.007)continue;
  const [s,t]=uv.getElement(k,[]),a=Math.floor(s*512)-26*(i%5),b=Math.floor(t*256)-128-26*Math.floor(i/5);
  assert.ok(Math.abs(a-(dx*(z+28.91)<0?23:2))<2&&Math.abs(b-(y>4?23:2))<2,'board '+i);
  faces.add([i,Math.sign(dx),a,b].join());
}
assert.equal(faces.size,21*2*4);
for(let i=0;i<21;i++){
  let bright=0,dark=0;
  for(let x=2;x<=23;x++)for(let y=2;y<=23;y++){
    const r=atlas.data[4*(x+26*(i%5)+512*(128+y+26*Math.floor(i/5)))];
    if(r>175)bright++;
    if(r<10)dark++;
  }
  assert.ok(bright>=16&&dark>168,'lit stand '+(i+2));
}

const restore=localLandmarkFiles(), localFetch=globalThis.fetch;
globalThis.fetch=async input=>(input.url??input)==='data/landmarks-meta.json'?Response.json(catalog):localFetch(input);
const {createLandmarkManager}=await import('../src/landmarks/index.js');
let loaded=false,quality=.6;
const H=new Float32Array(105*105), C=new Uint8Array(H.length);
const heightAt=(x,z)=>sampleTri(H,105,105,14980,81980,10,x,z,C);
const coll=new ChunkCollider();
const lm=createLandmarkManager({scene:new Scene(),coll,heightAt,hasTerrainAt:()=>loaded,nearScale:()=>quality});
const e=lm.get(id);
const floor=(x,z,y,step)=>Math.max(heightAt(x,z),lm.platformAt(x,z,y,step));
const pos=(u,v)=>{
  const [a,b]=turn(u,v),x=e.x+a,z=e.z+b;
  return new Vector3(x,floor(x,z),z);
};
const round=x=>+x.toFixed(4);
async function enter(i){
  H.fill(i?50.3:47.7);C.fill(0);
  if(files.length){
    const a=read(files[i]);
    assert.ok(a.id===id&&Math.hypot(a.x-e.x,a.z-e.z)<.01);
    for(const [x,z,h,c] of a.points){
      const ix=(x-14980)/10,iz=(z-81980)/10;
      if(ix<0||ix>=105||iz<0||iz>=105)continue;
      H[ix+105*iz]=h; C[ix+105*iz]=c;
    }
  }else for(let q=0;q<H.length;q++){
    const x=q%105-75,z=Math.floor(q/105)-89;
    H[q]+=i?-.04*z:.12*x+.09*z;
  }
  const base=H[anchor];
  assert.notEqual(C[anchor],3);
  for(const [offset] of cells){
    assert.notEqual(C[anchor+offset],3);
  }
  terracePads(15,82,H,C,new Uint8Array(H.length),pads);
  for(const [offset,dm] of cells)assert.ok(Math.abs(H[anchor+offset]-base-dm/10)<1e-5);
  loaded=true;
  for(let j=0;j<34;j++)lm.update(pos(46,27));
  await Promise.all([e.collP,e.nearPromise]);
  assert.ok(e.nearLoaded&&e.detailParts?.length===1&&e.demSynced);
  assert.ok(Math.abs(e.y-base)<.035&&Math.abs(e.nearGroup.position.y-e.y)<.001,'anchor '+[e.y,base]);
  assert.equal(e.footprints.length,site.coll.length);
  for(const [j,t] of site.coll.entries()){
    const fp=e.footprints[j];
    assert.ok(Math.abs(fp.top-e.y-t[4])<.001);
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
  const aim=pos(u,v),[dx,dz]=turn(du,dv);
  aim.y+=1.61;
  const lens=aim.clone().add(new Vector3(dx,dy,dz));
  createWalkCamera(coll)(lens,aim,1/60);
  const length=lens.distanceTo(aim);
  // The boom can rise when shortened. Use the returned ray.
  const arm=lens.sub(aim),c=Math.cos(ry),s=Math.sin(ry);
  for(const t of rays(u,v,aim.y-e.y,new Vector3(arm.x*c-arm.z*s,arm.y,arm.z*c+arm.x*s))){
    if(touch)contact=Math.min(contact,t-length);
    else clearance=Math.min(clearance,t-length);
    assert.ok(t>length+(touch ? .025 : .105),'lens '+[u,v,du,dy,dv,t,length]);
  }
  cameras++;
}
// Re-read the actual kerbs and the separate instant travel point. The
// terminal's north-side bays are not instant travel locations.
const local=(x,z)=>[(x-e.x)*Math.cos(ry)-(z-e.z)*Math.sin(ry),(x-e.x)*Math.sin(ry)+(z-e.z)*Math.cos(ry)];
const coachIndex=read('public/bus/coach/index.json').s;
const [name,xx,zz]=coachIndex.find(([n,x,z])=>n==='천안'&&Math.hypot(x-e.x,z-e.z)<140);
const kerbs=[];
for(const [table,coach] of [['chungcheong',false],['coach',true]]){
  for(const [x,z,tx,,n] of read('public/bus/'+table+'/t_1_10.json').s){
    if(tx>=0||(coach?coachIndex[n]?.[0]!==name:n!=='종합터미널'))continue;
    const [u,v]=local(x/10,z/10);
    if(Math.abs(u)<70&&v>60&&v<70)kerbs.push([u,v]);
  }
}
assert.equal(kerbs.length,stops.length);
for(const [u,v] of stops)assert.ok(kerbs.some(([x,z])=>Math.hypot(u-x,v-z)<.02));
kerbs.push(local(xx,zz));
function walkSite(){
  const [B,A]=doors;
  const routes=[
    ...kerbs.flatMap(([u,v])=>[
      [[u,v],[-24.5,54],[B.u,B.v+.95]],
      [[u,v],...(u<0?[[39,52]]:[]),[A.u,A.v+.95]],
    ]),
    [[46,28],[110.4,28],[110.4,-27],[-34,-27]],
    [[B.u,B.v+.95],[B.u,54],[39,52],[A.u,A.v+.95]],
    [stops[0],stops[1]],
    [[-37.3,-28.8],[86,-28.8]],
    [[-37.3,-25.6],[86,-25.6]],
  ];
  for(const path of routes)for(const [run,bike] of [[false,false],[true,false],[true,true]]){
    follow(run,bike,path);
    follow(run,bike,[...path].reverse());
  }
  for(const {u,v,w} of doors)for(const x of [u-w*.32,u,u+w*.32]){
    const aim=pos(x,v+.3);
    assert.ok(coll.push(aim,.35,aim.y+.5),'contact '+[x,v]);
    const edge=(aim.x-e.x)*Math.sin(ry)+(aim.z-e.z)*Math.cos(ry);
    assert.ok(edge-v>.35&&edge-v<.66,'doorway '+[x,v,edge]);
    for(const pitch of [0,.28]){
      camera(x,edge,0,7*Math.sin(pitch),-7*Math.cos(pitch),true);
      camera(x,v+1.6,0,7*Math.sin(pitch),-7*Math.cos(pitch));
    }
    camera(x,v+1.52,0,7,0);
  }
  for(const u of posts){
    camera(u,-27,0,0,-7);
    camera(u,-27,0,7,0);
    camera(u,-27,0,0,7);
  }
  for(const [a,b,v,t] of beds){
    const x=(a+b)/2,p=pos(x,t-.08);
    assert.ok(coll.push(p,.35,p.y+.5),'planter '+[x,t]);
    camera(x,t+2,0,-3,-7);
  }
  for(let u=-34;u<=84;u+=2)for(const v of [-27,-24.7]){
    const p=pos(u,v),g=grade(u,v),h=p.y-e.y;
    const people=lm.platformAt(p.x,p.z,p.y,.4,true);
    assert.ok(Math.abs(people-p.y)<.025&&Math.abs(h-g-.046)<.012,'platform '+[u,v,g,h,people]);
    for(const t of rays(u,v,h+1.61,new Vector3(0,-1,0)))sole=Math.max(sole,Math.abs(1.61-t));
    for(const t of rays(u,v,h+1.61,new Vector3(0,1,0))){
      assert.ok(Number.isFinite(t),'apron cover');
      room=Math.min(room,t+1.61);
    }
  }
  assert.ok(sole<.014&&room>3.75,'floor '+[sole,room]);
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
