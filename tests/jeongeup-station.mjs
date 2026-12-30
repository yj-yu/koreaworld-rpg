// node tests/jeongeup-station.mjs [terrain.json fallback.json]
// The local survey is optional. Use the actual 10 m grid cells and runtime
// triangle both before and after a stream refresh. The test makes no requests.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {approach} from './lib/landmark-walk.mjs';
import {checkCameras} from './lib/door-camera.mjs';
import {terracePads} from '../src/korea-stream.js';
import {sampleTri} from '../src/streamer.js';

const id='station-branch-jeongeup';
const read=path=>JSON.parse(readFileSync(path));
const files=process.argv.slice(2);
assert.ok(!files.length||files.length===2);
const pads=read('public/data/korea-atlas.json').cfg.pads.filter(
  ([tx,tz,q])=>tx===-12 && tz===220 && q===91*105+4);
assert.equal(pads.length,1);
const x0=-12090,z0=220780,n=25;
const nav=await approach(id,x0,z0,n,n);
const {e,site,world,walk,load,coll,citizen,probe,floor}=nav;
const blob=readFileSync('public/'+site.glb);
const model=JSON.parse(blob.toString('utf8',20,20+blob.readUInt32LE(12)));
const parts=model.meshes.flatMap(m=>m.primitives);
const {standardCount,everyDevice,detailWithin}=model.nodes.find(node=>node.mesh!=null).extras;
assert.ok(everyDevice&&detailWithin>=225&&standardCount<=3*7400);
assert.equal(parts.length,1);
assert.ok(model.accessors[parts[0].indices].count<=3*13664&&blob.length<640*1024);
assert.ok(model.materials[parts[0].material].emissiveTexture);
assert.equal(site.r,92);
assert.ok(site.walkSlope);
if(files.length)for(const {pts,h} of read(files[0]).houses||[]){
  if(!pts.some(([x,z])=>Math.hypot(x-e.x,z-e.z)<115))continue;
  const X=pts.map(p=>p[0]),Z=pts.map(p=>p[1]);
  coll.addExtra([{pts:Float32Array.from(pts.flat()),h,x0:Math.min(...X),x1:Math.max(...X),
    z0:Math.min(...Z),z1:Math.max(...Z)}]);
}
function surface(i) {
  const H=new Float32Array(105*105),C=new Uint8Array(H.length);
  const values=[],survey=files.length?read(files[i]):null;
  const heights=new Map(survey?.points.map(p=>[p[0]+','+p[1],p]));
  const idx=(x,z)=>(x+12020)/10+105*((z-219980)/10);
  for(let iz=0;iz<n;iz++)for(let ix=0;ix<n;ix++) {
    const x=x0+10*ix,z=z0+10*iz;
    const sample=heights.get(x+','+z);
    if(survey)assert.ok(sample);
    const h=sample?.[2] ?? (i ? 36.2 : 29.1);
    const j=idx(x,z);
    if(x>=-12020&&z<=221020){H[j]=h;C[j]=sample?.[3] ?? 0;}
    values.push(10*h);
  }
  terracePads(-12,220,H,C,new Uint8Array(H.length),pads);
  for(let iz=0;iz<n;iz++)for(let ix=0;ix<n;ix++) {
    const x=x0+10*ix,z=z0+10*iz;
    if(x>=-12020&&z<=221020)values[ix+n*iz]=10*H[idx(x,z)];
  }
  const y=sampleTri(Float32Array.from(values,k=>k/10),n,n,x0,z0,10,e.x,e.z,new Uint8Array(n*n));
  const stats=load(values,y);
  // Test the edges as well. The middle path does not exercise every
  // cell of the relative pad.
  for(const u of [-16.85,-2.95])for(let i=0;i<=99;i++){
    const v=58.7+.2*i;
    const space=y+2.53-nav.heightAt(...world(u,v));
    assert.ok(space>.035&&space<.19,'paving at '+[u,v,space]);
  }
  return stats;
}
function crossing(i) {
  const stats=surface(i);
  for(const [run,hz] of [[false,20],[true,20],[true,60]]) {
    for(const u of [-14.24,-11.5,-10.52,-8.31,-5.65]) {
      walk([u,83],[u,35,8.75],run,hz);
      walk([u,35],[u,83,null],run,hz);
    }
    for(const z of [61.2,69.48,75.2]){
      walk([-19,z],[.5,z,null],run,hz);
      walk([.5,z],[-19,z,null],run,hz);
    }
    walk([-5.65,36.8],[-11.5,36.8,8.75],run,hz);
    walk([-11.5,36.8],[-5.65,36.8,8.75],run,hz);
    walk([-40.55,-84],[-40.55,-78,.15],run,hz);
    walk([-40.55,-78],[-40.55,-84,null],run,hz);
  }
  for(const u of [-11.5,-8.31,-5.65]) {
    for(let t=0;t<(u===-11.5?36:40);t++) {
      const z=58.7-(u===-11.5?(t+.5)*.395+1.65*Math.floor(t/12):(t+.5)*17.52/40);
      for(const low of [true,false])probe(u,z,low);
    }
    for(const z of [33.8,36,39,59.6,66,69,75,78]) {
      for(const low of [true,false])probe(u,z,low);
    }
  }
  for(const z of [-77.98,-79.4,-80.39])probe(-40.55,z,true);
  for(const [u,v] of [[-11.5,60],[-11.5,76],[-40.55,-78],
    [-11.5,58.46],[-8.31,58.46],[-5.65,58.46]])citizen(u,v);
  for(const [u,v] of [[-9.68,50],[-7.03,53],[-15.11,71.69],[-14.97,35.16],[-4.83,35.16],[-8.5,33.2]]){
    const [x,z]=world(u,v);
    assert.ok(coll.push({x,z},.3,floor(x,z)+.5),'missing barrier '+[u,v]);
  }
  rail(i);
  if(!i)crossingCamera();
  console.log({y:e.y,...stats});
  assert.ok(stats.gap<.043&&stats.clear>2.1);
}
// Use the intercity code for both visits. The only stand-ins are the sign
// canvas, meshes for the wall batches and whether an outside rail has loaded.
import * as T from 'three';
import {railNetwork} from '../public/metro/intercity.js';
import {railEntrances} from '../public/metro/rail-entry.js';
import {entrancePoint} from '../public/metro/metro-path.js';
function rail(i) {
  const scene=new T.Scene(),prev=globalThis.document;
  const canvas=()=>new Proxy({measureText:()=>({width:80})},{get:(o,k)=>o[k]??(()=>{})});
  globalThis.document={...prev,createElement:()=>({getContext:canvas})};
  const {stations}=railNetwork(read('public/chunks/manifest.json').origin);
  const s=stations.find(s=>s.id==='rail-13'),a=s.hub.front;
  const {plan:p}=s.hub;
  assert.equal(s.name,'정읍');
  assert.deepEqual(s.lines,['K2','S2']);
  assert.deepEqual(p.doors,[0]);
  const portal=railEntrances(T,scene,()=>new T.BufferGeometry(),stations,
    {collider:coll,isChunkLoaded:()=>true},floor,[]);
  const local=(x,z)=>[(x-e.x)*Math.cos(e.ry)-(z-e.z)*Math.sin(e.ry),
    (z-e.z)*Math.cos(e.ry)+(x-e.x)*Math.sin(e.ry)];
  function pos(u,v) {
    const [x,z]=world(u,v);
    return new T.Vector3(x,floor(x,z),z);
  }
  try{
    const target=pos(-11.5,33.64),outer=pos(-11.5,34.45);
    for(let j=0;j<2;j++) {
      assert.equal(portal.update(j?outer:pos(-11.5,72)),s);
      const moving=()=>scene.getObjectByName('rail-entrance').getObjectsByProperty('name','rail-sliding-door');
      const gap=()=>moving()[1].position.x-moving()[0].position.x;
      const shut=gap();
      const lip=pos(-11.5,33.80);
      const exit={x:s.exitX,z:s.exitZ,yaw:s.exitYaw,scale:1};
      const point=entrancePoint(exit,target);
      assert.equal(portal.update(target),s);
      const open=gap();
      const [u,v]=local(s.exitX,s.exitZ);
      assert.ok(Math.hypot(u+11.5,v-31.2)<.002&&Math.hypot(a.x-s.exitX,a.z-s.exitZ)<.002);
      assert.ok(!coll.hits(lip,1.18)&&Math.abs(s.y-lip.y-.035)<.002);
      assert.ok(Math.abs(point.x)<.002&&point.z>.14&&point.z<.18);
      assert.ok((j||shut<1.53)&&open>4.5&&moving().length===2);
      for(const m of moving())assert.ok(Math.abs(m.position.x)+.76<p.vestibule/2-.59);
      assert.equal(scene.getObjectByName('metro-sign-rail-name'),undefined);
      assert.ok(scene.getObjectByName('metro-sign-rail-entry'));
      walk([-11.5,36],[-11.5,33.64,8.75],true,20);
      walk([-11.5,34.45],[-11.5,38,8.75],false,20);
      portal.update(pos(-11.5,900));
      assert.ok(!portal.active);
      scene.userData.railNear={version:i+1,track:()=>[0,0,s.y]};
    }
  }finally{portal.dispose();globalThis.document=prev;}
}

// A low camera behind a descending traveller used to go through the
// uphill steps. Check the adjusted direction, including the camera lift.
import {createWalkCamera} from '../public/structs/walk-camera.js';
function crossingCamera(){
  const c=Math.cos(e.ry),s=Math.sin(e.ry);
  let gap=Infinity,count=0;
  for(const [u,v] of [[-40.55,-79.82],...[-12.62,-8.31,-5.65].flatMap(
    u=>[60.25,58.43,56.3,53.6,48.5,44.3,41.35,40,37.54,36.52].map(v=>[u,v]))]) {
    const [x,z]=world(u,v),y=floor(x,z);
    const head=new T.Vector3(x,y+1.6,z);
    for(const [pitch,d] of (v<0?[[1.1,1]]:[[.06,-1],[.28,-1],[.66,1]])){
      const [a,b]=world(u,v+d*7*Math.cos(pitch));
      const eye=new T.Vector3(a,head.y+7*Math.sin(pitch),b);
      createWalkCamera(coll)(eye,head,1/30);
      const length=head.distanceTo(eye);
      const {x:wx,z:wz,y:wy}=eye.sub(head).normalize();
      for(const low of [false,true]){
        const hit=nav.ray(u,head.y-e.y-site.yOff,v,wx*c-wz*s,wy,wz*c+wx*s,low);
        gap=Math.min(gap,hit-length);
        count++;
      }
      assert.ok(length>.4&&gap>.08,'clipped at '+[u,v,pitch,d,length,gap]);
    }
  }
  console.log(id,count,'stair camera rays, minimum gap',gap.toFixed(3));
}

for(const i of [1,0,1])crossing(i);
await checkCameras({[id]:{
  doors:[[-11.5,30.9,0,1,8.75],[-40.55,-77.4,0,-1,.15]],
  posts:[[-15.45,67.24,1,0,2.53],[-4.35,67.24,-1,0,2.53]],
  distance:2.1
}});
