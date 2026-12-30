import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { DoubleSide, Raycaster, Scene, Vector3 } from 'three';
import { decodeChunk, decodeTerrainOverview, ROOF_PALETTE } from '../src/chunk-format.js';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ChunkCollider, pickY, initTerrainOverview } from '../src/streamer.js';
import { cgcFloorAt, setCheonggyeData } from '../src/cheonggyecheon.js';
import { heightAt as terrain } from '../scripts/bake-props.mjs';
import '../scripts/lib/world-static.mjs';
import { landmarkMeshes, localLandmarkFiles } from './helpers/landmark-meshes.mjs';
import { createWalking } from '../src/walking.js';

import { prepareLandmarkMaterial, roadDepth } from '../src/surface-highlights.js';
import { signalFooting } from '../src/traffic/index.js';
import { underMojeon } from '../scripts/lib/mojeongyo.mjs';
import { mojeonGrade } from '../scripts/grade-mojeongyo.mjs';
import { fitLake } from '../scripts/patches/mojeongyo.mjs';

const read = file => readFileSync('public/' + file);
const bytes = file => Uint8Array.from(read(file)).buffer;
const manifest = JSON.parse(read('chunks/manifest.json'));
const d = JSON.parse(read('data/cheonggyecheon.json'));

const gaps=[[46.6,52.2],[55.5,67.5],[70,75.6]];
assert.equal(underMojeon(d),d);
assert.deepEqual(underMojeon({...d,cross:[...gaps,...d.cross]}),d);
assert.throws(()=>underMojeon({...d,cross:[gaps[0],...d.cross]}),/review/);
assert.throws(()=>underMojeon({...d,step:4}),/review/);
assert.throws(()=>underMojeon({...d,depth:6}),/review/);
assert.throws(()=>underMojeon({...d,walk:4}),/review/);
const dem=read('chunks/height_0_-1.bin');
assert.ok(mojeonGrade(dem).equals(dem));
const lake=JSON.parse(read('data/streamer-shaders.json')).lake;
assert.equal(fitLake(lake),lake);

setCheonggyeData(d);
const ground = (x,z) => cgcFloorAt(x,z) ?? terrain(x,z);
const coll = new ChunkCollider();
let result;
globalThis.self = { postMessage: m => { result = m; } };
globalThis.postMessage = self.postMessage;
await import('../src/chunk-worker.js');
const send = data => self.onmessage({ data });
initTerrainOverview(manifest.grid, bytes(manifest.terrain.overview));
await send({ type:'init', grid:manifest.grid, overview:decodeTerrainOverview(bytes(manifest.terrain.overview)),
  hanBridges:[], roofPalette:ROOF_PALETTE, tables:WORKER_TABLES, structs:bytes('data/road-structures.bin'),
  sm:pathToFileURL('public/structs/road-structs.js').href });
const key='0,-1', tile=(x,z)=>bytes('chunks/height_'+x+'_'+z+'.bin');
await send({ type:'build', id:1, key, lod:'near', buffer:bytes('chunks/c_0_-1.bin'),
  demBuf:tile(0,-1), extraDemBufs:[tile(-1,-1),tile(0,0),tile(-1,0)] });
assert.equal(result.type, 'built', result.message);
coll.setChunk(key, result.coll, result.bounds);
coll.setRoad(key, result.road, result.roadSegs);
const restore = localLandmarkFiles();
const {createLandmarkManager} = await import('../src/landmarks/index.js');
const lm=createLandmarkManager({scene:new Scene(),coll,heightAt:ground,nearScale:()=>.6});
for (const e of lm.entries) e.retryAt=Infinity;
lm.update({x:113,z:-293});restore();
const surface=(x,z,y=Infinity,step=2.8)=>{
 const g=ground(x,z);
 return Math.max(g,lm.platformAt(x,z,y,step),pickY(g,coll.roadAt(x,z,y+step,y),y));
};
const round=n=>+n.toFixed(5), car=result.roadSegs.find(({bridge:c,w,pts:p})=>c&&w===9&&Math.abs(p[0][0]-112.8)<.2);
const here=(u,v)=>[114.267+u*Math.cos(.07012)-v*Math.sin(.07012),-290.006+u*Math.sin(.07012)+v*Math.cos(.07012)];

// Traverse the road centre and eight tracks out to the wheel line on each side.
// The upper bridge and riverside streets also cross laterally. A seam
// several metres from the road centre slips past a centreline-only test.
const roads = decodeChunk(bytes('chunks/c_0_-1.bin')).roads;
let roadPoints=0, overlap=0, deckAbove=0, peakDrop=0, checks=0, groundStep=0;
for(const id of [1,26,110,117,114]){
  const {pts,w} = roads[id];
  const m=Math.round(w/2-1.5);
  let samples=0;
  for(const offset of [-m-.6,-m,-m+1,-m+2,0,m-2,m-1,m,m+.6]){
    for(let j=0;j<pts.length-3;j+=2){
      const [x,z,x1,z1]=pts.subarray(j,j+4);
      const length=Math.hypot(x1-x,z1-z),dx=(x1-x)/length,dz=(z1-z)/length;
      let prev;
      for(let s=.05;s<length;s+=.1){
        const a=x+s*dx-offset*dz,b=z+s*dz+offset*dx;
        if(Math.abs(a-114.27)>18 || Math.abs(b+290)>23) continue;
        const h=coll.roadAt(a,b,42.6,40.2);
        if(h<38||!coll.inTrafficLane(a,b,h)){prev=null;continue;}
        roadPoints++; samples++;
        const platform=lm.platformAt(a,b,40.2,2.8);
        if(platform>h+.035) overlap++;
        if(platform>h) deckAbove=Math.max(deckAbove,platform-h);
        if(prev!=null) peakDrop=Math.max(peakDrop,Math.abs(prev-h));
        prev=h;
      }
    }
  }
  assert.ok(samples>350,'bank street missing '+id);
}
for(const v of [-21,-19.5,-18,-16.9,16.2,17.5,19,20.5]) {
  for(const sign of [-1,1]) {
    let prev;
    for(let u=3.8;u<5.25;u+=.05){
      const [x,z]=here(sign*u,v);
      const road=coll.roadAt(x,z,42,40.2);
      if(!coll.inTrafficLane(x,z,road)){prev=null;continue;}
      if(prev!=null){
        groundStep=Math.max(groundStep,Math.abs(prev-road));
        checks++;
      }
      prev=road;
    }
  }
}
const roadMetrics={roadPoints,overlap,deckAbove:round(deckAbove),peakDrop:round(peakDrop),checks,groundStep:round(groundStep)};
assert.ok(roadPoints>=8200 && checks>=460 && overlap===0 && peakDrop<.035 && groundStep<.035, JSON.stringify(roadMetrics));

const entry = lm.get('mojeongyo');
assert.ok(entry && car);
assert.equal(lm.entries.filter(e=>e.glb===entry.glb).length,1);
assert.equal(entry.ry,0);
assert.ok(Math.abs(entry.y-39.9)<.002 && entry.plat.length<120);
assert.ok(read(entry.glb).length<560*1024);
const parts = await landmarkMeshes(entry);
assert.equal(parts.length,3);
assert.deepEqual(parts.filter(m=>m.material.userData.roadSurface).map(m=>m.material.name),['Bridge_paving']);
let tris=0;
for(const mesh of parts){
  prepareLandmarkMaterial(mesh.material);
  const m=mesh.material, upper=m.name==='Bridge_paving';
  assert.equal(m.polygonOffset, upper, 'only the raised paving follows the road bias');
  if (upper) {
    assert.equal(m.polygonOffsetFactor, roadDepth.polygonOffsetFactor);
    assert.equal(m.polygonOffsetUnits, roadDepth.polygonOffsetUnits);
    assert.equal(mesh.geometry.index.count/3,368,'include both kerbs and the two paving ribbons');
  }
  mesh.material.side = DoubleSide;
  assert.equal(mesh.material.emissiveMap?.channel,1);
  tris += mesh.geometry.index.count/3;
}
assert.ok(tris<20000);
const cast = new Raycaster();
const down = new Vector3(0,-1,0), up = new Vector3(0,1,0);
function hit(x,z,y,axis=down) {
  cast.set(new Vector3(x-entry.x,y-entry.y,z-entry.z),axis);
  const h = cast.intersectObjects(parts)[0];
  return h ? h.point.y+entry.y : -Infinity;
}
const rt = { floorGap:0, places:0, air:Infinity, poles:0 };
function footing(x,z,y,tol) {
  const physical=surface(x,z,y,.42), visual=hit(x,z,y+.32);
  const error=Math.abs(physical-visual);
  assert.ok(error<=tol && Math.abs(physical-y)<.25, 'footing '+[x,z,y,physical,visual].map(round));
  rt.floorGap=Math.max(rt.floorGap,error);
  rt.places++;
}
// These are the four in-game mast pivots, sampled from the real mobile
// scene. Ground alone used to put three lights on the floor below the arch.
for(const [x,z] of [[122.1504,-283.1323],[104.7038,-297.9099],[105.696,-300.31],[124.008,-299.78]]){
  const y=signalFooting(x,z,ground(x,z),coll.sidewalkAt(x,z),surface);
  assert.ok(y>39.9 && y<40.5);
  assert.ok(Math.abs(hit(x,z,40.7)-y)<.04,'signal mast must touch its upper pavement');
  rt.poles++;
}
// Street-level signs off the river must never snap to a roof.
assert.equal(signalFooting(50,-950,43,43.1,()=>{throw Error('off-stream probe');}),43.1);
assert.equal(signalFooting(50,-950,43,52),43);

for(const side of [-1,1]) {
  for (const v of [-12,-9,-7,-5,-3,0,3,5,7,9,11.5]){
    for(const u of [4.95,6,8,10,12,12.95]) {
      const [x,z]=here(side*u,v);
      footing(x,z,40.2,.025);
    }
  }
  // Walk each 5 m stream station. Test the ceiling independently of
  // floor/platform collision so a solid extension cannot seal a bank.
  for (const [x,z,l,r,top] of d.s.slice(9,16)){
    const p=z+(side>0?l-1.7:-r+1.7);
    const floor=surface(x,p,top-4.6,.5);
    footing(x,p,top-4.6,.024);
    if(x>101 && x<127){
      const ceiling=hit(x,p,floor+.25,up);
      rt.air=Math.min(rt.air,ceiling-floor);
      assert.ok(ceiling>floor+2.12 && ceiling<40,'underpass ceiling');
    }
  }
}


// Three stone levels can share a plan coordinate. Sample the projecting
// sill from the GLB itself, including shallow curves on both banks.
// A player on the sill must never be snapped to the road above it.
for(const side of [-1,1]){
  let sampled=0;
  for (const p of entry.plat){
    const points=p.pts.map(([x,z])=>[entry.x+x,entry.z+z]);
    const atMid=(x,z)=>entry.y+(p.slope ? p.slope[0]+p.slope[1]*(z-entry.z+p.slope[2])+
      (p.slope[3]||0)*(x-entry.x) : p.h);
    const xs=points.map(([x])=>x);
    if(Math.min(...xs)<59.999||Math.max(...xs)>160.001)continue;
    for(let x=Math.min(...xs)+1; x<Math.max(...xs); x+=2){
      const cuts=[];
      for(let i=0;i<points.length;i++){
        const [a,z]=points[i],[b,q]=points[(i+1)%points.length];
        if((x<a)!==(x<b))cuts.push(z+(q-z)*(x-a)/(b-a));
      }
      if(cuts.length!==2 || Math.abs(cuts[0]-cuts[1]-.48)>.01 && Math.abs(cuts[1]-cuts[0]-.48)>.01)continue;
      const z=(cuts[0]+cuts[1])/2, s=d.s[Math.round((x-d.s[0][0])/d.step)];
      if(Math.sign(z-s[1])!==side)continue;
      const height=atMid(x,z);
      if(height>35.31 || height<35.14)continue;
      footing(x,z,height,.012);
      sampled++;
    }
  }
  assert.equal(sampled,50);
}
// The stair beside the falls: every tread, near the wall and at the rail on the water side, down to the walk.
const wallAt=x=>{const i=Math.max(1,d.s.findIndex(q=>q[0]>=x)),a=d.s[i-1],b=d.s[i],t=(x-a[0])/(b[0]-a[0]);return a[1]-a[3]+(b[1]-b[3]-a[1]+a[3])*t;};
const TOP=39.57,FOOT=35.316,N=28,rise=(TOP-FOOT)/N;
for(let j=0;j<N;j++){
  const x=52.8+.45+.36*(j+.5)+(j>=N/2?1.3:0),y=TOP-rise*(j+1);
  for(const t of [.45,1.7,3])footing(x,wallAt(x)+t,y,.012);
}
assert.ok(rt.air>2.65 && Number.isFinite(rt.air));

const start = [[50,-302.2],[52.9,-302],[64.6,-301.7],[66.5,-301.6],[80,-300.4],[100,-299.4],[114.2,-298.3],[136.2,-297]];
let total=0, highestRiser=0;
function play(points,from,running=false,label='walk'){
  const speed=running?5:1.4,fps=running?60:30;
  const [x,z]=points[0],pos=new Vector3(x,from,z);
  const st={pos,vy:0,onGround:true,yaw:0,walkPhase:0};
  const keys=new Set(running?['KeyW','ShiftLeft']:['KeyW']);
  const person={position:pos.clone(),rotation:{set(){}},userData:Object.fromEntries(['la','ra','ll','rl'].map(k=>[k,{rotation:{}}]))};
  const {updateWalk}=createWalking([coll,st,{},{},keys,new Vector3()],[ground,surface,()=>{},()=>person],{});
  let maxStep=0,maxDrift=0,maxAt,air=0;
  for(let i=1;i<points.length;i++){
    const [px,pz]=points[i-1],[qx,qz]=points[i];
    const dx=qx-px,dz=qz-pz,duration=Math.hypot(dx,dz)/speed,n=Math.ceil(duration*fps);
    st.camYaw=Math.atan2(dx,dz)-Math.PI;
    for(let j=1;j<=n;j++){
      const y=pos.y;
      updateWalk(duration/n);
      const step=Math.abs(pos.y-y);
      const drift=Math.hypot(pos.x-px-dx*j/n,pos.z-pz-dz*j/n);
      if(step>maxStep)maxAt=[round(pos.x),round(y),round(pos.y),round(pos.z)];
      maxStep=Math.max(maxStep,step);maxDrift=Math.max(maxDrift,drift);total++;
      if(!st.onGround)air++;
    }
  }
  highestRiser=Math.max(highestRiser,maxStep);
  assert.ok(maxStep<.19 && air===0 && maxDrift<.02, JSON.stringify({label,maxAt,maxStep,maxDrift,air}));
  return pos.y;
}
function arrivals() {
 for(const r of [false,true])for(const d of [1,-1]){
   const repeat=(path,y,yy,label)=>play(d>0?path:path.slice().reverse(),d>0?y:yy,r,label+(d<0?'-rev':'')+(r?'-run':''));
   const plaza=surface(...start[0]);
   assert.ok(Math.abs(plaza-39.55)<.12,'the stair starts level with the plaza');
   assert.ok(Math.abs(repeat(start,plaza,35.4,'access') - (d>0?35.4:plaza))<.15);
   const edge=[53,64.9].map(x=>[x,wallAt(x)+.55]);
   assert.ok(Math.abs(repeat(edge,TOP,35.3,'wall-side')-(d>0?35.3:TOP))<.04);
   for(const u of [-13,-12,-10,-8,-5.05,-4,0,4,5.05,8,10,12,13]){
     const path=[here(u,-19),here(u,19)];
     repeat(path,surface(...path[0]),surface(...path[1]),'upper'+u);
   }
   for(const side of [1,-1]){
     const path=datar.s.slice(8,20).map(([x,z,l,r])=>[x,z+(side<0?-r+1.72:l-1.72)]);
     repeat(path,35.4,35.4,'lower'+side);
   }
 }
 assert.ok(total>42000);
}
const datar=d;
arrivals();
// No slit between the road and the paving: a car standing on it would drop into the stream.
for(let v=-9.4;v<=9.4;v+=.1)for(let u=-13;u<=13;u+=.04){const [x,z]=here(u,v);assert.ok(surface(x,z)>39.6,'slit in the deck '+[x,z]);}
console.log('[PASS] Mojeongyo', {tris, ...rt, ...roadMetrics, total, highestRiser:round(highestRiser)});
