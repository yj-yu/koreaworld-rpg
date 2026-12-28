// node tests/seongsan-art-hall.mjs [detailed-grid.json no-dem-grid.json]
// The optional survey windows are local data. The default exercises
// the same pads, roof, stair and camera on two artificial slopes.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Group,Scene,Vector3} from 'three';
import '../scripts/lib/world-static.mjs';
import {verifyGlbBuffer} from '../scripts/lib/glb-watermark.mjs';
import {ID,world,local,angle,plan,artHallMeta,artHallPads} from '../scripts/lib/changwon/arthall-site.mjs';
import {ChunkCollider,sampleTri} from '../src/streamer.js';
import {terracePads} from '../src/korea-stream.js';
import {createWalking} from '../src/walking.js';
import {canLeave,arrivalLevels,settleArrival} from '../src/arrival.js';
import {createWalkCamera} from '../public/structs/walk-camera.js';
import {stepOut} from '../public/app-ext/fleet-boarding.js';
import {readSurfaces} from './lib/packed-surfaces.mjs';

const read=f=>JSON.parse(readFileSync(f,'utf8')), round=x=>+x.toFixed(4);
const pack=read('public/data/landmarks-meta.json'), {cfg:{pads}}=read('public/data/korea-atlas.json');
pack.meta=pack.meta.filter(p=>p.id===ID);
const [site]=pack.meta, boxes=site.coll;
assert.deepEqual(site,artHallMeta(site));
assert.equal(site.ry,0);
const raw=readFileSync('public/'+site.glb);
for(const blind of [false,true])assert.ok(verifyGlbBuffer(raw,{blind}).passed,'theatre watermark');
const glb=JSON.parse(raw.toString('utf8',20,20+raw.readUInt32LE(12)));
assert.equal(glb.nodes.length,1);
const [node]=glb.nodes, {standardCount,detailWithin,everyDevice}=node.extras;
const parts=glb.meshes[node.mesh].primitives;
assert.equal(parts.length,1);
const total=glb.accessors[parts[0].indices].count;
assert.ok(everyDevice && detailWithin===221 && standardCount<total && total/3<=5014+6000);
assert.ok(glb.materials[parts[0].material].emissiveTexture && site.emissiveNight);
const ray=await readSurfaces(ID);
const n=105, H=new Float32Array(n*n).fill(34.8), C=new Uint8Array(n*n), D=new Uint8Array(n*n);
// 2 km overview cell before the 10 m tile is ready. The central
// forecourt meets the overview at (3,63.1) with 5.5 cm exposed.
const overview=[43.6,86.2,23.8,53.9];
let pending=true;
const x0=149980,z0=258980, heightAt=(x,z)=>pending?
  sampleTri(overview,2,2,150000,258000,2000,x,z,[0,1,0,0]):
  sampleTri(H,n,n,x0,z0,10,x,z,C);
delete site.coll;
site.collF=1;
globalThis.fetch=async url=>{
  if(url==='data/landmarks-meta.json')return Response.json(pack);
  assert.equal(url,'data/lm-coll/'+ID+'.json');
  return Response.json(boxes);
};
globalThis.document={createElement:()=>({getContext:()=>({
  fillRect(){},createLinearGradient:()=>({addColorStop(){}})
})})};
const {createLandmarkManager}=await import('../src/landmarks/index.js');
const coll=new ChunkCollider();
const lm=createLandmarkManager({scene:new Scene(),heightAt,coll,hasTerrainAt:()=>!pending,nearScale:()=>.6});
const e=lm.get(ID), expected=artHallPads(e.x,e.z), q=expected[0][2];
e.nearPromise=Promise.resolve();
e.retryAt=Infinity;
for(const row of expected)assert.ok(pads.some(p=>JSON.stringify(p)===JSON.stringify(row)),'missing pad');
const floor=(x,z,y,step)=>Math.max(heightAt(x,z),lm.platformAt(x,z,y,step));
function point(u,v) {
  const [x,z]=world(u,v);
  return new Vector3(e.x+x,floor(e.x+x,e.z+z),e.z+z);
}
let minGap=Infinity, maxError=0, maxStep=0, surfaces=0, views=0, walks=0;
function boom(u,v,yaw,pitch,fit=createWalkCamera(coll),probe=true) {
  const head=point(u,v);head.y+=1.6;
  const eye=new Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch))
    .multiplyScalar(7).add(head);
  fit(eye,head,1/30);
  const d=eye.distanceTo(head), dir=eye.sub(head).normalize();
  if(probe)for(const far of [true,false]){
    const gap=ray(head.x-e.x,head.y-e.y,head.z-e.z,dir.x,dir.y,dir.z,far)-d;
    assert.ok(d>.39 && d<6.99 && gap>.08 && gap<.55,'camera '+[u,v,pitch,d,gap,far]);
    minGap=Math.min(minGap,gap);views++;
  }
  return d;
}
const cache=createWalkCamera(coll);
const cold=()=>boom(3,49.1,angle+Math.PI,.12,cache,false);
assert.ok(cold()>6.99);
await lm.ensureNear(e,true);
assert.equal(e.collF,3);
assert.equal(coll.viewWalls.length,site.viewColl.length+site.viewWalls.length);
assert.ok(cold()<2.5,'camera did not notice a streamed wall');

const windows=process.argv.slice(2);
assert.ok(windows.length===0 || windows.length===2);
function ground(i) {
  H.fill(NaN); C.fill(0); D.fill(i);
  if(windows.length) {
    const g=read(windows[i]);
    assert.ok(g.id===ID && Math.hypot(g.x-e.x,g.z-e.z)<.01);
    for(const [x,z,h,k] of g.points) {
      const j=(x-x0)/10+n*(z-z0)/10;
      if(j>=0 && j<n*n){H[j]=h;C[j]=k;}
    }
  } else {
    for(let j=0;j<n*n;j++) {
      const dx=j%n-q%n,dz=Math.floor(j/n)-Math.floor(q/n);
      H[j]=i?42.5+.14*dx-.12*dz:34.8+.52*dx-.29*dz;
    }
  }
  const old=H.slice();
  terracePads(150,259,H,C,D,pads);
  for(const [,,base,cells,needs] of expected)for(const [delta,dm] of cells) {
    const j=base+delta;
    const y=i && needs && delta!==0 ? old[j] : old[q]+dm*.1;
    assert.ok(Math.abs(H[j]-y)<.001,'terrace '+[i,j,H[j],y]);
  }
  for(let k=0;k<31;k++)lm.update(point(3,51));
  assert.ok(Math.abs(e.y-old[q])<.001 && Math.abs(e.y-e.nearGroup.position.y)<.001,'wrong entry anchor');
  const roofs=coll.viewWalls.filter(p=>p.low!=null && Math.abs(p.low-e.y-3.57)<.001);
  assert.ok(roofs.length===3 && roofs.every(p=>Math.abs(p.top-e.y-4.32)<.001),'stale canopy');
  let grade=0;
  for(const [u] of plan.doors) {
    let prev=point(u,63.2);
    for(let j=1;j<=308;j++){
      const p=point(u,63.2+j*.1);
      grade=Math.max(grade,Math.abs(prev.y-p.y)*10);
      prev=p;
    }
  }
  assert.ok(grade<.20,'steep forecourt '+grade);
  console.log(i?'no DEM':'detailed','base',round(e.y),'outer grade',round(grade));
}
function surface(u,v,y) {
  const p=point(u,v);
  assert.ok(Math.abs(p.y-e.y-y)<.002,'wrong platform '+[u,v,y,p.y-e.y]);
  for(const far of [true,false]) {
    const err=Math.abs(2.08-ray(p.x-e.x,y+2.08,p.z-e.z,0,-1,0,far));
    assert.ok(err<.025,'walking surface '+[u,v,y,err,far]);
    surfaces++; maxError=Math.max(maxError,err);
  }
}
const {high,apron,step}=plan;
function geometry(){
  // The original pin exits next to a recessed side bay. Repeating arrival
  // must not trap the player between a seat and that wall, or inside the
  // seam of the rear stage and the main hall.
  for(const [x,z] of [[0,0],[0,-12],[0,-24],[-4.8,44],[3,45],[10.8,45],[-27.1,34.4]]){
    const p=point(x,z);
    settleArrival(coll,p,floor);settleArrival(coll,p,floor);
    assert.ok(!coll.push(p.clone(),.35,p.y+.5) && canLeave(coll,p,floor),'pin exit '+[x,z]);
    if(!x && !z){
      const [u,v]=local(p.x-e.x,p.z-e.z);
      assert.ok(u<-26.8 && u>-27 && Math.abs(v)<.2,'unexpected side exit '+[u,v]);
    }
  }
  for(const [u,v] of plan.doors){
    for(const t of [v+.56,52,56.5,58.27])surface(u,t,high);
    for(const t of [58.72,59.23,61.7,62.53,63])surface(u,t,u===3 ?
      Math.max(apron,high-(t-58.4)/15):t<58.94 ? high-step:apron);
    const p=point(u,v+1.7), [f,r]=arrivalLevels(coll,p,floor);
    assert.ok(r<=f+.5 && canLeave(coll,p,floor),'stuck under canopy '+[u,v]);
    for(const d of [1.1,2,3])for(const a of [.12,.4,.95])
      boom(u,v+d,angle+Math.PI,a);
    boom(u,v+1.3,angle,1.25);
    assert.ok(boom(u,v+1.3,angle,.12,undefined,false)>6.99);
  }
  for(const t of [0.5,1.67,2.8,3.9]){
    surface(-12-t,55,high-t/15);surface(14.2+t,55,high-t/15);
  }
  for(const v of [57.6,42,33.7,29,20.1,10,-5,-17])surface(-39,v,apron);
  surface(-48.5,58.1,apron);surface(-61.69,38.73,apron);
  for(const [u,v] of [...plan.poles,...plan.bowls,...plan.benches,plan.feature,...plan.piers,[-26.97,34.4]]){
    const p=point(u,v);
    assert.ok(coll.push(p,.35,p.y+.5),'missing obstacle '+[u,v]);
  }
  boom(-29.1,34.4,angle+Math.PI/2,.13);
  // Keep the camera clear of both the pole and the projecting shade.
  for(const pitch of [.12,.98])boom(-34,35,angle+Math.PI/2,pitch);
}
function walk(u,start,stop,run,axis=false,door=false) {
  const xy=t=>axis?[t,u]:[u,t], pos=point(...xy(start)), person=new Group();
  for(const joint of ['la','ra','ll','rl'])person.userData[joint]=new Group();
  const yaw=angle+(axis?Math.PI/2:0)+(stop>start?Math.PI:0);
  const st={pos,vy:0,yaw,walkPhase:0,onGround:true,mode:'walk',camYaw:yaw};
  const keys=new Set(['KeyW']);if(run)keys.add('ShiftLeft');
  const noop=()=>{};
  const {updateWalk}=createWalking([coll,st,{},{},keys,new Vector3()],
    [heightAt,floor,noop,()=>person,noop,noop,noop],{t:[],lsK:[]});
  for(const back of [false,true]){
    st.camYaw=yaw+(back?Math.PI:0);
    const target=back?start:stop, sign=Math.sign((back?-1:1)*(stop-start));
    let t,w;
    for(let k=0;k<1450;k++){
      const y=pos.y;updateWalk(1/20);
      [w,t]=local(pos.x-e.x,pos.z-e.z);
      if(axis)[w,t]=[t,w];
      const dy=Math.abs(pos.y-y);
      maxStep=Math.max(maxStep,dy);
      assert.ok(st.onGround && dy<.145 && Math.abs(w-u)<.05,'lateral drift or step '+[u,w,t,dy]);
      if(sign*(target-t)<.02)break;
    }
    assert.ok(sign*(target-t)<.02,'blocked route '+[back,u,target,t]);
    if(door && !back){
      for(let k=0;k<8;k++)updateWalk(1/20);
      [,t]=local(pos.x-e.x,pos.z-e.z);
      assert.ok(Math.abs(t-stop)<.015 && Math.abs(pos.y-e.y-high)<.01,'door stop '+[u,t,stop]);
    }
    walks++;
  }
}
// A stop just outside the western plaza must not let a passenger
// step out beneath the paving, even before the detailed terrain arrives.
assert.equal(e.y,42.88);
for(const u of [-44.2,-39]){
  const st={car:{pos:point(u,59.6),yaw:angle-Math.PI/2},pos:new Vector3()};
  stepOut(st,floor,coll);
  const [x,z]=local(st.pos.x-e.x,st.pos.z-e.z);
  assert.ok(Math.hypot(x-u,z-57.4)<.01 && Math.abs(st.pos.y-e.y-apron)<.01,'plaza exit');
}
// The outer apron has to be reachable before and after crossing the old
// 78 m platform radius. Check both detail ranges at the six joins.
for(const [x,z,y] of [[-58,49,apron-9*1.72/13],[-52,64,apron-3*1.72/13-5.6/15],
                    [-48.7,72.2,-.865],[-28,61,apron],[-29,66,-.305],[-16,65,apron-1.9/15]])
  surface(x,z,y);
for(const run of [false,true]){
  for(const u of [-48,-44.2,-39,-32,-27,-18])walk(u,80,55,run);
  walk(55,-65,-14,run,true);
}
walk(3,100,47.86,false,false,true);
walk(55,58,10.8,false,true);
pending=false;
for(const i of [0,1]){
  ground(i);geometry();
  for(const run of [false,true]){
    for(const [u,v] of plan.doors)walk(u,90,v+.53,run,false,true);
    walk(-39,80,-16,run);
    walk(55,-20,19,run,true);
  }
}
lm.dispose();
assert.ok(!coll.viewWalls);
console.log({walks,surfaces,views,minGap:round(minGap),maxError:round(maxError),maxStep:round(maxStep),
  near:total/3,far:standardCount/3,draws:parts.length,bytes:raw.length});
