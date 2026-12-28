// node tests/jungang-entrance.mjs [terrain-detailed.json terrain-no-dem.json]
// Synthetic by default. Optional field checks consume local 10 m grid samples.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {PNG} from 'pngjs';
import '../scripts/lib/world-static.mjs';
import {verifyGlbBuffer} from '../scripts/lib/glb-watermark.mjs';
import {ID,world,local,plaza,plan,jungangMeta,jungangPads} from '../scripts/lib/changwon/jungang-site.mjs';
import {SEOUL_ORIGIN} from '../src/districts.js';
import {ChunkCollider,sampleTri} from '../src/streamer.js';
import {terracePads} from '../src/korea-stream.js';
import {createWalking} from '../src/walking.js';
import {createWalkCamera} from '../public/structs/walk-camera.js';
import {railNetwork} from '../public/metro/intercity.js';
import {railEntrances} from '../public/metro/rail-entry.js';
import {shift,createRailway} from '../public/metro/metro-rail.js';
import {railDoors} from '../public/metro/rail-hubs.js';
import {entrancePoint} from '../public/metro/metro-path.js';

const read=p=>JSON.parse(readFileSync(p,'utf8'));
const windows=process.argv.slice(2);
assert.ok(!windows.length || windows.length===2);
const catalog=read('public/data/landmarks-meta.json');
catalog.meta=catalog.meta.filter(q=>q.id===ID);
const [site]=catalog.meta;
assert.deepEqual(site,jungangMeta(site));
assert.equal(site.ry,0);
const {cfg:{pads}}=read('public/data/korea-atlas.json');
const masks=jungangPads();
for(const p of masks)assert.equal(pads.filter(x=>JSON.stringify(x)===JSON.stringify(p)).length,1);
const n=105,x0=151980,z0=256980,tx=152,tz=257;
const heights=new Float32Array(n*n),cover=new Uint8Array(n*n),missing=new Uint8Array(n*n);
const index=(x,z)=>(x-x0)/10+n*(z-z0)/10;
const sample=(H,x,z)=>sampleTri(H,n,n,x0,z0,10,x,z,cover);
const heightAt=(x,z)=>sample(heights,x,z);
globalThis.fetch=async()=>Response.json(catalog);
const noop=()=>{};
// Only painting of canvas labels is stubbed. The game builds the doors,
// locates them against real landmark colliders and runs the slide.
const draw=new Proxy({measureText:()=>({width:1}),createLinearGradient:()=>({addColorStop:noop})},
  {get:(obj,p)=>obj[p]??noop});
globalThis.document={createElement:()=>({getContext:()=>draw})};
const {createLandmarkManager}=await import('../src/landmarks/index.js');
const scene=new T.Scene(),coll=new ChunkCollider();
const lm=createLandmarkManager({scene,coll,heightAt,hasTerrainAt:()=>true,nearScale:()=>.6});
const e=lm.get(ID);
e.retryAt=Infinity;
const floor=(x,z,y,step)=>Math.max(heightAt(x,z),lm.platformAt(x,z,y,step));
const round=x=>+x.toFixed(4);
function point(u,v) {
  const [a,b]=world(u,v),x=e.x+a,z=e.z+b;
  return new T.Vector3(x,floor(x,z),z);
}
const rail=railNetwork(SEOUL_ORIGIN),{stations}=rail;
const station=stations.find(s=>s.name==='창원중앙');
assert.equal(station.id,'rail-23');
assert.deepEqual(station.hub.plan.doors,[0,-8,8]);
const front=station.hub.front;
const ports=railEntrances(T,scene,()=>new T.BufferGeometry(),[station],{collider:coll},floor,[]);
const origin=()=>({x:station.exitX,z:station.exitZ,yaw:station.exitYaw,s:station,scale:1});
const shifted=(p,x,d)=>{
  const a=shift(p,x,d);return new T.Vector3(a.x,floor(a.x,a.z),a.z);
};
let walks=0,cameras=0,checks=0,doors=0,roads=0,maxRoad=0,maxStep=0,maxDrift=0,lipError=0;
const stats=[];

function neighbours(survey,old,edited){
  for(const {pts,w} of survey.roads)for(let i=1;i<pts.length;i++){
    const [x,z]=pts[i-1],dx=pts[i][0]-x,dz=pts[i][1]-z,L=Math.hypot(dx,dz);
    if(!L) continue;
    for(let j=0;j<=Math.ceil(2*L);j++)for(const off of [-.5,-.25,0,.25,.5]){
      const k=j/Math.ceil(2*L),a=x+k*dx-off*w*dz/L,b=z+k*dz+off*w*dx/L;
      if(a<x0 || b>z0+1040) continue;
      const change=Math.abs(sample(old,a,b)-heightAt(a,b));
      if(!Number.isFinite(change)) continue;
      roads++;maxRoad=Math.max(maxRoad,change);
    }
  }
  assert.equal(maxRoad,0);
  for(const {pts}of survey.houses) for(let i=0;i<pts.length;i++){
    const [x,z]=pts[i],[X,Z]=pts[(i+1)%pts.length],dx=X-x,dz=Z-z;
    for(const j of edited.keys()){
      const a=x0+(j%n)*10-x,b=z0+Math.floor(j/n)*10-z;
      const f=Math.max(0,Math.min(1,(a*dx+b*dz)/(dx*dx+dz*dz||1)));
      assert.ok(Math.hypot(a-f*dx,b-f*dz)>Math.SQRT2*10,'nearby house');
    }
  }
}
// The travel timetable and street scenery use different alignments.
// Ask for one KTX platform, never an entire train service.
function deck(H) {
  const k4=rail.services.find(s=>s.line===station.lines[0]);
  const next=stations.find(s=>s.id===k4.stops[k4.stops.indexOf(station.id)+1]);
  const railway=createRailway(stations,rail.services,(x,z)=>sample(H,x,z));
  const sequence=railway.planSteps({from:station,to:next,line:k4.line,service:k4.stops},true);
  let tick;
  do tick=sequence.next();while(!tick.done);
  return tick.value.axis;
}
const tracks=read('public/korea/rw_9_16.json').t;
function trackbeds(old) {
  // Decode the local tile the same way as props-ext/railways.js.
  let count=0;
  for(const [type,span]of tracks){
    if(type!==0)continue;
    let x=0,z=0;
    for(let i=0;i<span.length;i+=3){
      const a=x/10,b=z/10;
      x+=span[i];z+=span[i+1];
      if(!i || Math.hypot(a-e.x,b-e.z)>135)continue;
      const dx=x/10-a,dz=z/10-b,L=Math.hypot(dx,dz);
      if(!L)continue;
      for(let j=0;j<=Math.ceil(2*L);j++) for(const w of [-2,0,2]){
        const t=j/Math.ceil(2*L),u=a+t*dx-w*dz/L,v=b+t*dz+w*dx/L;
        if(u<x0 || v>z0+1040)continue;
        const y=sample(old,u,v);
        if(!Number.isFinite(y))continue;
        assert.equal(heightAt(u,v),y,'ballast '+[u,v]);count++;
      }
    }
  }
  assert.ok(count>1000);return count;
}
function ground(i) {
  const survey=windows.length?read(windows[i]):null;
  missing.fill(i);cover.fill(0);
  if(survey){
    assert.ok(survey.id===ID&&Math.hypot(survey.x-e.x,survey.z-e.z)<.01);
    heights.fill(NaN);
    for(const [x,z,h,k]of survey.points)if(x>=x0&&z<=z0+1040){
      const j=index(x,z);heights[j]=h;cover[j]=k;
    }
  }else{
    for(let j=0;j<n*n;j++){
      const x=x0+(j%n)*10,z=z0+Math.floor(j/n)*10;
      heights[j]=i ? 97.1-.03*(x-152040)-.1*(z-257880) :
        81.9+.09*(x-152040)-.17*(z-257880);
    }
  }
  const old=heights.slice(),q=index(152040,257880),base=old[q],edited=new Map();
  for(const [x,z,k,cells,detail] of masks){
    assert.ok(x===tx&&z===tz&&k===q);
    if(i&&detail)continue;
    for(const [off,rise] of cells){
      const j=k+off;
      assert.ok(off && !edited.has(j) && j%n>2 && cover[j]!==3 && Number.isFinite(old[j]));
      edited.set(j,rise/10);
    }
  }
  terracePads(tx,tz,heights,cover,missing,pads);
  for(let j=0;j<n*n;j++)assert.equal(heights[j],edited.has(j)?Math.fround(base+edited.get(j)):old[j]);
  let bank=0;
  for(const j of edited.keys())for(const k of [j,j-1,j-n,j-n-1])
    for(const [a,b,c]of [[k,k+1,k+n],[k+n+1,k+n,k+1]]){
      if(!edited.has(a)&&!edited.has(b)&&!edited.has(c))continue;
      bank=Math.max(bank,Math.hypot(heights[a]-heights[b],heights[a]-heights[c])/10);
    }
  if(survey)assert.ok(bank<Math.tan(34*Math.PI/180),'bank '+bank);
  if(survey?.roads)neighbours(survey,old,edited);
  const railSamples=trackbeds(old),axis=deck(heights);
  assert.deepEqual(axis,deck(old));
  const grades=[];
  for(const [u,v] of plan.gates){
    let grade=0;
    for(const x of [-1,0,1])for(let z=v;z<39;z+=.2){
      const a=point(u+x,z),b=point(u+x,z+.2);
      grade=Math.max(grade,Math.abs(heightAt(a.x,a.z)-heightAt(b.x,b.z))/.2);
    }
    if(survey)assert.ok(grade<.39,'entry grade '+[u,grade]);
    grades.push(round(grade));
  }
  // The platform pin and the mapped track centre keep their native height.
  const [u,v]=local(station.x-e.x,station.z-e.z);
  for(let j=-56;j<=48;j++){
    const a=point(u+j,v);
    assert.equal(heightAt(a.x,a.z),sample(old,a.x,a.z),'rail centre '+j);
  }
  for(let j=0;j<32;j++)lm.update(point(-24,29));
  assert.ok(Math.abs(e.y-base)<.001&&e.nearGroup.position.y===e.y,'terrain anchor');
  // Arriving tile, near hysteresis, then a fresh selection on the far side.
  for(const at of [point(...plaza(8,3)),point(-12,35),point(...plaza(-8,3))]){
    scene.userData.railNear={version:1+(scene.userData.railNear?.version||0)};
    ports.update(at);
    maxDrift=Math.max(maxDrift,Math.hypot(station.exitX-front.x,station.exitZ-front.z));
    assert.ok(maxDrift<.001 && Math.abs(station.y-base-plan.paving-.035)<.001,'slide '+[i,maxDrift,station.y]);
  }
  for(const d of railDoors(origin())){
    const lip=shifted(d,0,-2.6),p=point(...plaza(-d.offset,2.6));
    assert.ok(lip.distanceTo(p)<.001 && !coll.hits(lip,1.18),'rail mouth '+d.offset);
    lipError=Math.max(lipError,Math.abs(station.y-lip.y-.035));
  }
  assert.ok(lipError<.001);
  stats.push({base:round(base),cells:edited.size,bank:round(bank),railSamples,deckY:round(axis.y),grades});
}
function walker(start,fast) {
  const pos=start.clone(), person=new T.Group();
  for(const joint of ['la','ra','ll','rl'])person.userData[joint]=new T.Group();
  const st={pos,vy:0,yaw:0,walkPhase:0,onGround:true,mode:'walk',camYaw:0};
  const keys=new Set(['KeyW']);
  if(fast)keys.add('ShiftLeft');
  const {updateWalk}=createWalking([coll,st,{},{},keys,new T.Vector3()],
    [heightAt,floor,noop,()=>person,noop,noop,noop],{t:[],lsK:[]});
  function move(x,z) {
    st.camYaw=Math.atan2(-x,-z);
    const old=pos.clone();
    updateWalk(1/20);
    const dy=Math.abs(pos.y-old.y);
    assert.ok(st.onGround&&dy<.195,'step '+[...local(pos.x-e.x,pos.z-e.z),dy]);
    maxStep=Math.max(maxStep,dy);
    return pos.clone().sub(old);
  }
  function to(goal) {
    for(let j=0;j<720;j++){
      const dx=goal.x-pos.x,dz=goal.z-pos.z;
      if(Math.hypot(dx,dz)<.21){walks++;return;}
      move(dx,dz);
    }
    assert.fail('transfer blocked at '+local(pos.x-e.x,pos.z-e.z));
  }
  return {pos,move,to};
}
function route(exit,lane,fast) {
  const a=shifted(exit,lane,-30.6),{pos,move,to}=walker(a,fast);
  const x=Math.sin(exit.yaw),z=Math.cos(exit.yaw);
  let opened=false;
  for(let j=0;j<480;j++){
    const vel=move(x,z),p=entrancePoint(exit,pos);
    assert.ok(Math.abs(p.x-lane)<.03,'lane '+[p.x,lane]);
    if(p.z<0)continue;
    // metro-walk accepts an on-ground crossing of the lip within .95 m
    // with forward velocity. Full paid journey checks belong to rail tests.
    assert.ok(p.z<=.95 && Math.abs(p.x)<1.33 && vel.x*x+vel.z*z>.35*vel.length());
    assert.ok(Math.abs(pos.y-floor(pos.x,pos.z))<.01&&Math.abs(station.y-pos.y)<.1);
    ports.update(pos);
    const leaves=[];
    scene.getObjectByName('rail-entrance').traverse(g=>{
      if(g.name==='rail-sliding-door'&&Math.abs(g.position.x-exit.offset)<3)
        leaves.push(Math.abs(g.position.x-exit.offset));
    });
    assert.equal(leaves.length,2);
    assert.ok(leaves.every(d=>d>2.1),'door failed to open');
    doors++;walks++;opened=true;break;
  }
  assert.ok(opened,'missed rail trigger '+[exit.offset,lane,fast]);
  to(a);
}
function side(lane,fast) {
  const start=point(14+lane,39),{pos,move,to}=walker(start,fast);
  const [x,z]=world(0,-1);
  for(let i=0;i<480;i++){
    const v=move(x,z);
    if(v.length()<.01)break;
  }
  const [u,v]=local(pos.x-e.x,pos.z-e.z);
  assert.ok(Math.abs(v-10.75)<.035&&Math.abs(u-14-lane)<.04,'side '+[u,v]);
  assert.ok(Math.abs(pos.y-e.y-plan.paving)<.002);
  walks++;to(start);
}
function transfer() {
  // Clear of the globe lamps, the same level concourse walk connects
  // the static south bay to the nearest working door and back.
  const a=point(14,11),b=point(14,22.4),c=point(-21.7,22.4),d=point(...plaza(8,3.36));
  const {to}=walker(a,false);
  for(const p of [b,c,d,c,b,a])to(p);
}
function camera(u,v,dx,dy,dz,lo,hi) {
  const aim=point(u,v);aim.y+=1.55;
  const [x,z]=world(dx,dz);
  const lens=aim.clone().add(new T.Vector3(x,dy,z));
  createWalkCamera(coll)(lens,aim,1/60);
  const D=lens.distanceTo(aim);
  assert.ok(D>lo&&D<hi,'camera '+[u,v,D,lo,hi]);cameras++;
}
function check() {
  for(const exit of railDoors(origin()))for(const lane of [-1,0,1])
    for(const fast of [false,true])route(exit,lane,fast);
  for(const lane of [-1.9,0,1.9])for(const fast of [false,true])side(lane,fast);
  transfer();
  for(const x of [-8,0,8]){
    camera(...plaza(x,4),0,7,0,1.88,2.24);
    camera(...plaza(x,4),0,0,-6,2.7,3.25);
    camera(...plaza(x,4),0,0,7,6.95,7.04);
  }
  camera(14,11,0,6,0,1.27,1.58);
  camera(-8,9,0,6,0,1.27,1.58);
  for(const [u,v] of [[-51,8],[-47.39,6],[-52.6,11],[-11,5]]){
    const p=point(u,v);
    assert.ok(coll.hits(p,.35),'western return '+[u,v]);
    checks++;
  }
  camera(14,14,0,0,-8,3.25,3.56);
  const iron=[-14.67,14.67,...[-8,0,8].flatMap(x=>[x-2.95,x+2.95])];
  for(const [x,d]of [...iron.map(x=>[x,6.2]),...plan.posts,...plan.supports,...plan.lamps]){
    const p=point(...plaza(x,d));
    assert.ok(coll.push(p,.35,p.y+.51),'post '+[x,d]);
    checks++;
  }
}
function surfaceRays(prim,node) {
  const pos=prim.getAttribute('POSITION'),indices=prim.getIndices().getArray();
  const m=new T.Matrix4().fromArray(node.getWorldMatrix());
  const p=Array.from({length:pos.getCount()},(_,i)=>new T.Vector3(...pos.getElement(i,[])).applyMatrix4(m));
  const {standardCount,detailWithin,everyDevice}=node.getExtras();
  assert.ok(everyDevice && detailWithin>200 && standardCount%3===0 && standardCount<indices.length);
  assert.ok(indices.length/3<=10040 && p.every(v=>v.y>=-20 && v.y<=16.23));
  const v=new T.Vector3();
  function rays([u,z],h,dx,dy,dz){
    const [x,b]=world(u,z),[a,c]=world(dx,dz);
    const ray=new T.Ray(new T.Vector3(x,h,b),new T.Vector3(a,dy,c).normalize());
    let best=Infinity,far;
    for(let i=0;i<indices.length;i+=3){
      if(i===standardCount)far=best;
      if(ray.intersectTriangle(p[indices[i]],p[indices[i+1]],p[indices[i+2]],false,v))
        best=Math.min(best,v.distanceTo(ray.origin));
    }
    return [best,far];
  }
  let floors=0,miss=0;
  for(const [a,b] of [...[-8,0,8].flatMap(x=>[2.6,4,6.48,7.87].map(d=>plaza(x,d))),
    [14,10.81],[14,12.4],[11,14],[19,13],[0,12]]){
    for(const d of rays([a,b],plan.paving+1.4,0,-1,0)){
      miss=Math.max(miss,Math.abs(d-1.4));
      assert.ok(Math.abs(d-1.4)<.036,'paving '+[a,b,d]);floors++;
    }
    for(const d of rays([a,b],plan.paving+.1,0,1,0))assert.ok(d>2.83,'headroom '+[a,b,d]);
  }
  for(const x of [-8,0,8])for(const k of [-1,0,1]){
    const p=plaza(x+k,13.5),[a,b]=plaza(x+k,2.6);
    for(const d of rays(p,1.55,a-p[0],0,b-p[1]))assert.ok(d>11.65,'covered moving door '+[x,k,d]);
  }
  // Aim between the centre mullion and the handle, through a glass leaf.
  for(const d of rays([14.46,13.4],1.55,0,0,-1))assert.ok(Math.abs(d-3.014)<.012,'south glass '+d);
  const [jamb]=rays([14,13.4],1.55,0,0,-1);
  assert.ok(Math.abs(jamb-2.89)<.012,'south jamb '+jamb);
  const atlas=PNG.sync.read(Buffer.from(prim.getMaterial().getEmissiveTexture().getImage()));
  const j=Math.floor(atlas.height/2);
  const value=(u,y=j)=>atlas.data[(u+y*atlas.width)*4];
  assert.ok(value(8)>value(1)&&value(9)>value(8)&&value(10)>value(9)&&value(10)<value(2));
  assert.ok(value(9)>1.4*value(9,0));
  return {near:indices.length/3,far:standardCount/3,floors,miss:round(miss)};
}
const raw=readFileSync('public/'+site.glb);
for(const blind of [false,true])assert.ok(verifyGlbBuffer(raw,{blind}).passed);
const root=(await new NodeIO().registerExtensions(ALL_EXTENSIONS).readBinary(raw)).getRoot();
assert.equal(root.listNodes().length,1);
const [node]=root.listNodes(),prims=node.getMesh().listPrimitives();
assert.equal(prims.length,1);
const mesh=surfaceRays(prims[0],node);
for(const i of [0,1,0]){ground(i);if(stats.length<3)check();}
ports.dispose();
console.dir({mesh,stats,walks,doors,checks,cameras,roads,maxRoad,maxStep:round(maxStep),maxDrift,lipError:round(lipError)},{depth:null});
