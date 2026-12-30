// node tests/ulsan-city-hall-entrance.mjs [terrain-detailed.json terrain-no-dem.json]
// Optional local surveys have 10 m samples as [world x,z,height,cover].
// The default, synthetic grade exercises both branches without network IO.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Group, Matrix4, Ray, Scene, Vector3} from 'three';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {MeshoptDecoder} from 'meshoptimizer';
import '../scripts/lib/world-static.mjs';
import {verifyGlbBuffer} from '../scripts/lib/glb-watermark.mjs';
import {PNG} from 'pngjs';
import {ID, world as xz, local, plan, cityHallMeta, cityHallCatalog} from '../scripts/lib/ulsan/city-hall-site.mjs';
import {ChunkCollider, sampleTri} from '../src/streamer.js';
import {createWalkCamera} from '../public/structs/walk-camera.js';
import {createWalking} from '../src/walking.js';

const read = p => JSON.parse(readFileSync(p,'utf8'));
const catalog = read('public/data/landmarks-meta.json');
catalog.meta = catalog.meta.filter(e=>e.id===ID);

const [site]=catalog.meta, surveyPaths=process.argv.slice(2);
assert.equal(catalog.meta.length,1);
assert.deepEqual(site,cityHallMeta(site));
const old={...site,coll:[],yOff:1}, other={id:'civic-ulsan-ueco'};
const source=JSON.stringify({meta:[other,old]});
const updated=cityHallCatalog(source);
assert.equal(updated,JSON.stringify({meta:[other,site]}));
assert.equal(cityHallCatalog(updated),updated);
assert.throws(()=>cityHallCatalog(JSON.stringify({meta:[old,site]})),/one unpacked/);
assert.throws(()=>cityHallCatalog(JSON.stringify({meta:[{...site,collF:1}]})),/one unpacked/);
assert.equal(site.ry,0);
assert.ok(surveyPaths.length===0||surveyPaths.length===2);
let heightAtPoint=()=>13;
const heightAt=(x,z)=>heightAtPoint(x,z);
// The deployed packer extracts collision lists longer than 1,500 bytes.
// Load the same site once without that list, then attach the real shapes.
const packed=structuredClone(catalog);
if(JSON.stringify(site.coll).length>=1500){
  delete packed.meta[0].coll;
  packed.meta[0].collF=1;
}
globalThis.fetch=async url=>Response.json(url==='data/lm-coll/'+ID+'.json'?site.coll:packed);
globalThis.document={createElement:()=>({getContext:()=>({
  fillRect(){},createLinearGradient:()=>({addColorStop(){}})
})})};
const {createLandmarkManager}=await import('../src/landmarks/index.js');
const coll=new ChunkCollider();
const lm=createLandmarkManager({scene:new Scene(),coll,heightAt,hasTerrainAt:()=>true,nearScale:()=>.6});
const e=lm.get(ID);
e.retryAt=Infinity;
const floor=(x,z,y,step)=>Math.max(heightAt(x,z),lm.platformAt(x,z,y,step));
function point(x,z) {return new Vector3(e.x+x,floor(e.x+x,e.z+z),e.z+z);}
const round=v=>+v.toFixed(4);

const position=(u,v)=>point(...xz(u,v));
const [fx,fz]=xz(0,1), forward=new Vector3(fx,0,fz).normalize();
const {doorV,posts,beams,steps}=plan;
let walks=0,obstacles=0,cameras=0,maxStep=0,minGap=Infinity;
async function ground(i){
  const survey=surveyPaths.length ? read(surveyPaths[i]) : null;
  if(survey){
    assert.equal(survey.id,ID);
    assert.ok(Math.hypot(survey.x-e.x,survey.z-e.z)<.01);
    const xs=[...new Set(survey.points.map(p=>p[0]))].sort((a,b)=>a-b);
    const zs=[...new Set(survey.points.map(p=>p[1]))].sort((a,b)=>a-b);
    const H=new Float32Array(xs.length*zs.length),C=new Uint8Array(H.length);
    H.fill(NaN);
    for(const [x,z,h,c] of survey.points){
      const k=(x-xs[0])/10+xs.length*((z-zs[0])/10);H[k]=h;C[k]=c;
    }
    heightAtPoint=(x,z)=>sampleTri(H,xs.length,zs.length,xs[0],zs[0],10,x,z,C);
  }else{
    heightAtPoint=(x,z)=>{
      const [u,v]=local(x-e.x,z-e.z);
      return i ? 12.06-.014*(u-13) : 13+.023*Math.max(0,31-v);
    };
  }
  const [x,z]=xz(13,34.2), h=heightAt(e.x+x,e.z+z);
  const old=heightAt(e.x,e.z)+1+.5-h;
  for(let pass=0;pass<32;pass++)lm.update(position(13,37));
  assert.ok(Math.abs(e.y-h)<.0001&&Math.abs(e.nearGroup.position.y-e.y)<.0001,'ground reference');
  await e.collP;
  assert.equal(e.footprints.length,site.coll.length);
  for(let j=0;j<site.coll.length;j++){
    const fp=e.footprints[j], [, , , , top, , low]=site.coll[j];
    assert.ok(Math.abs(fp.top-top-h)<.001);
    if(low)assert.ok(Math.abs(fp.low-low-h)<.001);
  }
  console.log({detail:!i,base:round(h),oldDeck:round(old),oldStep:round(old-.42)});
}
function route(u,run,bike){
  const pos=position(u,42), person=new Group();
  for(const joint of ['la','ra','ll','rl'])person.userData[joint]=new Group();
  const yaw=Math.atan2(forward.x,forward.z);
  const st={pos,vy:0,yaw,walkPhase:0,onGround:true,mode:'walk',camYaw:yaw,bike};
  const keys=new Set(['KeyW']);
  if(run)keys.add('ShiftLeft');
  const noop=()=>{};
  const {updateWalk}=createWalking([coll,st,{},{},keys,new Vector3()],
    [heightAt,floor,noop,()=>person,noop,noop,noop],{t:[],lsK:[]});
  for(const back of [false,true]){
    st.camYaw=yaw+(back?Math.PI:0);
    let a,b;
    const visited=new Set();
    for(let k=0;k<370;k++){
      const y=pos.y;
      updateWalk(1/20);
      [a,b]=local(pos.x-e.x,pos.z-e.z);
      const dy=Math.abs(pos.y-y);
      maxStep=Math.max(maxStep,dy);
      assert.ok(st.onGround&&dy<.20&&Math.abs(a-u)<.07,'blocked '+[u,a,b,dy,run,bike]);
      const rise=lm.platformAt(pos.x,pos.z)-e.y;
      for(const step of steps)if(Math.abs(step[4]+step[5]*(a-13)-rise)<.002)visited.add(step[4]);
      if(back?b>=41.8:b<doorV+.37)break;
    }
    assert.equal(visited.size,4,'skipped tread '+[u,run,bike,back]);
    if(back)assert.ok(Math.abs(b-42)<.42&&Math.abs(pos.y-heightAt(pos.x,pos.z))<.015,'return '+[u,b]);
    else {
      for(let k=0;k<8;k++)updateWalk(1/20);
      [a,b]=local(pos.x-e.x,pos.z-e.z);
      const gap=b-doorV;
      minGap=Math.min(minGap,gap);
      assert.ok(Math.abs(gap-.35)<.025&&Math.abs(pos.y-e.y-.61)<.003,'glass '+[u,b,gap,pos.y-e.y]);
    }
    walks++;
  }
}
function sight(u,v,step,lo,hi) {
  const aim=position(u,v);
  aim.y+=1.61;
  const lens=aim.clone().addScaledVector(forward,step);
  createWalkCamera(coll)(lens,aim,1/60);
  const d=lens.distanceTo(aim);
  assert.ok(d>lo&&d<hi,'camera '+[u,v,d,lo,hi]);
  cameras++;
}
function overhead(u,v,low) {
  const aim=position(u,v);
  aim.y+=1.61;
  const eye=aim.clone();
  eye.y+=6;
  createWalkCamera(coll)(eye,aim,1/60);
  assert.ok(Math.abs(eye.y-e.y-low+.18)<.01,'ceiling '+[u,v,low,eye.y-e.y]);
  cameras++;
}


// Two kerb-to-door routes. The direct one crosses the plaza and the
// north route uses the open aisle between the eastern concrete frames.
let journeys=0;
function fromKerb(u,v,bike){
  const pos=position(u,v), person=new Group();
  for(const joint of ['la','ra','ll','rl'])person.userData[joint]=new Group();
  const st={pos,vy:0,yaw:0,walkPhase:0,onGround:true,mode:'walk',camYaw:0,bike};
  const keys=new Set(['KeyW','ShiftLeft']), noop=()=>{};
  const {updateWalk}=createWalking([coll,st,{},{},keys,new Vector3()],
    [heightAt,floor,noop,()=>person,noop,noop,noop],{t:[],lsK:[]});
  const route=[[u,v],[u,38],[13,38],[13,doorV+.36]];
  for(const [x,z] of [...route.slice(1),...route.slice(0,-1).reverse()]){
    const goal=position(x,z);
    let gap=Infinity;
    for(let i=0;i<650;i++){
      const dx=pos.x-goal.x,dz=pos.z-goal.z;
      gap=Math.hypot(dx,dz);
      if(gap<.025)break;
      st.camYaw=Math.atan2(dx,dz);
      updateWalk(Math.min(1/20,gap/(bike?10.5:5)));
      assert.ok(st.onGround,'unexpected fall at '+local(pos.x-e.x,pos.z-e.z));
    }
    assert.ok(gap<.025,'blocked approach to '+[x,z,gap]);
  }
  journeys++;
}
function check(){
  for(const bike of [false,true]){fromKerb(53.55,38,bike);fromKerb(43,-22.4,bike);}
  for(const u of [7,13,19]){
    for(const t of [-.54,0,.54])for(const pace of [[false,false],[true,false],[true,true]])route(u+t,...pace);
    sight(u,25.5,-7,3.21,3.58);
    for(const k of [-.54,0,.54])sight(u+k,22.4,7,6.94,7.05);
  }
  for(const [u,v] of posts){
    const p=position(u,v);
    assert.ok(coll.push(p,.35,p.y+.5),'missing pillar '+[u,v]);
    obstacles++;
    sight(u,v+2.97,-6,2.08,2.83);
  }
  for(const [u,U,v,V,t,b] of beams){
    // Pick a clear span, not a crossing beam or a post.
    if(t===7.63)overhead(13,(v+V)/2,b);
    if(t===7.6)overhead((u+U)/2,27.1,b);
  }
  overhead(13,22.23,4.31);
  overhead(41.9,21,4.21);
  for(const u of [38.7,43,47.25])for(let v=24;v>=-23;v-=.2){
    const p=position(u,v);
    assert.ok(!coll.push(p,.35,p.y+.5),'blocked east lane '+[u,v]);
  }
}
const raw=readFileSync('public/'+site.glb);
for(const blind of [false,true]) assert.ok(verifyGlbBuffer(raw,{blind}).passed,'hall watermark');
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({'meshopt.decoder':MeshoptDecoder});
const doc=await io.readBinary(raw), root=doc.getRoot();
assert.equal(root.listNodes().length,1);
const [node]=root.listNodes(), {standardCount,detailWithin,everyDevice}=node.getExtras();
assert.ok(everyDevice && detailWithin>=200 && standardCount%3===0);
assert.equal(node.getMesh().listPrimitives().length,1);
const [prim]=node.getMesh().listPrimitives(), P=prim.getAttribute('POSITION'), I=prim.getIndices().getArray();
assert.ok(standardCount>0 && standardCount<I.length && I.length/3<=10457&&standardCount/3<4257);
assert.ok(prim.getMaterial().getEmissiveTexture() && site.emissiveNight);
const world=new Matrix4().fromArray(node.getWorldMatrix());
const V=Array.from({length:P.getCount()},(_,j)=>new Vector3(...P.getElement(j,[])).applyMatrix4(world));
const down=new Vector3(0,-1,0), tmp=new Vector3();
let sampleCount=0, error=0,minHeadroom=Infinity;
function distances(ray) {
  let d=Infinity, far;
  for(let j=0;j<I.length;j+=3) {
    if(j===standardCount)far=d;
    if(ray.intersectTriangle(V[I[j]],V[I[j+1]],V[I[j+2]],false,tmp))
      d=Math.min(d,tmp.distanceTo(ray.origin));
  }
  return [d,far];
}
function surface([x,z],h) {
  const p=point(x,z);
  assert.ok(Math.abs(p.y-Math.max(heightAt(p.x,p.z),e.y+h))<.002,'wrong platform '+[x,z,h,p.y-e.y]);
  for(const d of distances(new Ray(new Vector3(x,h+2.08,z),down))){
    error=Math.max(error,Math.abs(2.08-d));
    assert.ok(Math.abs(2.08-d)<.042,'floor '+[x,z,h,d]);
  }
  for(const d of distances(new Ray(new Vector3(x,h+.12,z),new Vector3(0,1,0)))){
    minHeadroom=Math.min(minHeadroom,d+.12);
    assert.ok(d>2,'headroom '+[x,z,h,d]);
  }
  sampleCount++;
}
// Lamps and polished metal need different luminance. In particular the
// two lit door leaves cannot share the opaque jamb's unlit texel.
const atlas=PNG.sync.read(Buffer.from(prim.getMaterial().getEmissiveTexture().getImage()));
const uv=prim.getAttribute('TEXCOORD_0'),used=new Set();
for(let i=0;i<uv.getCount();i++)used.add(Math.floor(uv.getElement(i,[])[0]*atlas.width));
const pixel=(u,v)=>atlas.data[4*(u+v*atlas.width)];
for(const x of [0,1,2,4,5,6,7,8,9,10])assert.ok(used.has(x),'empty lighting lane '+x);
const y=Math.floor(atlas.height/2);
assert.ok(pixel(4,y)>pixel(0,y)&&pixel(4,y)<pixel(8,y));
assert.ok(pixel(8,y)<pixel(9,y)&&pixel(9,y)<pixel(10,y)&&pixel(10,y)<pixel(2,y));
assert.ok(pixel(10,y)>pixel(10,0)*1.4);
const edge=5+Object.values(plan.glass).flat().length;
assert.ok(pixel(edge+Math.floor((atlas.width-edge)/2),3)>pixel(edge,3)+32,'missing reflected light at centre door');

function geometry() {
  for(const u of [7,13,19])for(const t of [-.54,0,.54]){
    const [x,z]=xz(u+t,doorV+2.5);
    for(const d of distances(new Ray(new Vector3(x,1.65,z),forward.clone().negate())))
      assert.ok(Math.abs(d-2.5)<.13,'glass at '+[u,t,d]);
    for(const [,,,v,h,q] of steps)surface(xz(u+t,v-.27),h+q*(u+t-13));
    for(const v of [28.5,25.5,23.7,22.32])surface(xz(u+t,v),.61);
  }
  for(const [l,r,,v,h,q] of steps)for(const u of [l+.19,r-.19]){
    surface(xz(u,v-.29),h+q*(u-13));
    surface(xz(u,28.31),h+q*(u-13));
  }
  for(const [u,v,w] of posts){
    const [x,z]=xz(u,v+2.97);
    for(const d of distances(new Ray(new Vector3(x,1.5,z),forward.clone().negate())))
      assert.ok(Math.abs(d-2.97+w/2)<.04,'pillar at '+[u,v,d]);
  }
}
const peak=Math.max(...V.map(q=>q.y)), foot=Math.min(...V.map(q=>q.y));
assert.ok(foot>=-20&&Math.abs(peak-56.5)<.02);
for(const i of [1,0]){await ground(i);geometry();check();}
console.log({journeys,walks,cameras,obstacles,sampleCount,error:round(error),minHeadroom:round(minHeadroom),
  maxStep:round(maxStep),minGap:round(minGap),near:I.length/3,far:standardCount/3,foot,peak});
