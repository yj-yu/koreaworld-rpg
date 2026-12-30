// Test the theatre at the corrected site. Retain the two ordinary
// footprints under the old green roof and the nearby service block.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Group, Scene, Vector3 } from 'three';
import { WORLD_STATIC } from '../scripts/lib/world-static.mjs';
import { heroLandmarkExclusion, overlapsHeroLandmark } from '../src/districts.js';
import { ChunkCollider, sampleTri } from '../src/streamer.js';
import { createWalking } from '../src/walking.js';
import { createWalkCamera } from '../public/structs/walk-camera.js';
import { readSurfaces } from './lib/packed-surfaces.mjs';

const id='culture-pohang-hall';
const read=p=>JSON.parse(readFileSync('public/'+p+'.json'));
const { origin:o }=read('chunks/manifest');
const hero=WORLD_STATIC.heroLandmarks.filter(m=>m.id===id);
assert.equal(hero.length,1);
const ex=heroLandmarkExclusion(hero[0],lon=>(lon-o.lon)*o.kx,lat=>(o.lat-lat)*o.kz);
assert.ok(Math.hypot(ex.x-210712.72,ex.z-172730.27)<.12,'wrong theatre');
const catalog=read('data/landmarks-meta');
catalog.meta=catalog.meta.filter(m=>m.id===id);
assert.equal(catalog.meta.length,1);
const m=catalog.meta[0], boxes=m.coll;
assert.equal(m.ry,-Math.PI+.277);
function hidden(x,z,hx,hz){
  const c=Math.cos(m.ry),s=Math.sin(m.ry);
  const proj=(u,v)=>[ex.x+c*u+s*v,ex.z-s*u+c*v];
  const outline=[[-hx,-hz],[hx,-hz],[hx,hz],[-hx,hz]].map(([u,v])=>proj(x+u,z+v));
  const X=outline.map(p=>p[0]),Z=outline.map(p=>p[1]);
  return overlapsHeroLandmark(ex,...proj(x,z),outline.flat(),Math.min(...X),Math.min(...Z),Math.max(...X),Math.max(...Z));
}
assert.ok(hidden(0,0,4,4)&&hidden(0,45,4,2)&&hidden(-40,16,2,5));
assert.ok(!hidden(-36.3,-21.9,7.4,12.3),'east utility building');
assert.ok(!hidden(-133.9,-1,6,2)&&!hidden(-113,-22,15,10),'old site retained');
assert.ok(JSON.stringify(boxes).length>=1500);
delete m.coll;
m.collF=1;
globalThis.fetch=async url=>{
  if(url==='data/landmarks-meta.json')return Response.json(catalog);
  assert.equal(url,'data/lm-coll/'+id+'.json');
  return Response.json(boxes);
};
globalThis.document={createElement:()=>({getContext:()=>({
  fillRect(){}, createLinearGradient:()=>({addColorStop(){}})
})})};
const { createLandmarkManager }=await import('../src/landmarks/index.js');

// Terrain samples from the game's 10 m grid. The dense windows cover
// the centre, the entire uphill approach and the outdoor stage.
const ground=(coarse)=>{
  const n=105,h=new Float32Array(n*n).fill(coarse?4.1:2.6);
  const put=(x,z,w,a)=>a.forEach((v,i)=>{
    h[((z-171980)/10+Math.floor(i/w))*n+(x-209980)/10+i%w]=v*.1;
  });
  put(210660,172610,7,coarse?[
    41,41,41,41,41,40,40,
    42,41,41,41,41,40,40,
    42,41,41,41,41,40,40,
    42,41,41,41,41,40,40,
    42,42,41,41,41,41,40,
    42,42,41,41,41,41,40,
    42,42,41,41,41,41,40,
    42,42,41,41,41,41,41,
    42,42,42,41,41,41,41,
    42,42,42,41,41,41,41,
    42,42,42,41,41,41,41,
    42,42,42,41,41,41,41,
    42,42,42,42,41,41,41,
    42,42,42,42,41,41,41,
  ]:[
    26,26,26,26,26,26,26,
    26,26,26,26,26,26,26,
    26,26,26,26,26,26,26,
    26,26,26,26,26,26,26,
    26,26,26,26,26,26,26,
    26,26,26,26,26,26,26,
    26,26,26,26,26,26,26,
    26,26,26,26,26,26,26,
    26,26,26,26,26,26,26,
    17,16,16,15,15,26,26,
    20,19,18,18,18,26,26,
    23,22,21,20,20,26,26,
    24,23,22,21,20,26,26,
    24,25,24,22,20,26,26,
  ]);
  put(210730,172680,5,coarse?[
    40,40,40,39,39,
    40,40,40,40,39,
    40,40,40,40,39,
    41,40,40,40,39,
    41,40,40,40,40,
    41,40,40,40,40,
  ]:[
    26,26,27,35,37,
    26,26,25,28,36,
    26,26,26,30,26,
    26,26,26,26,26,
    26,26,26,26,26,
    26,26,26,26,26,
  ]);
  return (x,z)=>sampleTri(h,n,n,209980,171980,10,x,z);
};

let height=ground(true),loaded=false;
const heightAt=(x,z)=>height(x,z);
const coll=new ChunkCollider();
const lm=createLandmarkManager({scene:new Scene(),origin:o,heightAt,coll,hasTerrainAt:()=>loaded});
const e=lm.get(id);
e.nearPromise=Promise.resolve();
const c=Math.cos(e.ry),s=Math.sin(e.ry);
const point=(x,z,y=.49)=>new Vector3(e.x+x*c+z*s,e.y+y,e.z-x*s+z*c);
const floor=(x,z,y,step)=>Math.max(heightAt(x,z),lm.platformAt(x,z,y,step));
const noop=()=>{}, actor=new Group(), ray=await readSurfaces(id);
for(const joint of ['la','ra','ll','rl']) actor.userData[joint]=new Group();
await lm.ensureNear(e,true);
assert.equal(e.collF,3);
assert.ok(m.viewColl.every(i=>coll.viewWalls.includes(e.footprints[i])));
let routes=0,maxStep=0,maxDrift=0,maxAir=0,peakGap=0,shortest=Infinity,cameras=0;
function ride(u,mode,fps,stage=false){
  const start=stage?55:112,end=stage?36.7:38.54;
  const pos=stage?point(-start,u):point(u,start);
  pos.y=heightAt(pos.x,pos.z);
  const st={pos,camYaw:e.ry,yaw:e.ry,walkPhase:0,onGround:true,vy:0,mode:'walk',bike:mode==='bike'};
  const keys=new Set(['KeyW']);
  if(mode!=='walk')keys.add('ShiftLeft');
  const {updateWalk}=createWalking([coll,st,{},{},keys,new Vector3()],
    [heightAt,floor,noop,()=>actor,noop,noop,noop],{t:[],lsK:[]});
  for(const back of [false,true]){
    st.camYaw=e.ry+(back?Math.PI:0)-(stage?Math.PI/2:0);
    let crossed=false,step=0,air=0,drift=0,off=0;
    for(let i=0;i<fps*(start-end);i++){
      const y=pos.y;
      updateWalk(1/fps);
      const x=(pos.x-e.x)*c-(pos.z-e.z)*s,z=(pos.x-e.x)*s+(pos.z-e.z)*c;
      const t=stage?-x:z;
      step=Math.max(step,Math.abs(pos.y-y));
      air=Math.max(air,pos.y-floor(pos.x,pos.z,pos.y,.55));
      if(!st.onGround)off++;
      drift=Math.max(drift,Math.abs((stage?z:x)-u));
      if(back?t>=start:t<=end){crossed=true;break;}
    }
    assert.ok(crossed&&!off&&drift<.02&&step<=.18&&air<.155,JSON.stringify({u,mode,fps,stage,back,crossed,off,drift,step,air}));
    maxStep=Math.max(maxStep,step);maxDrift=Math.max(maxDrift,drift);maxAir=Math.max(maxAir,air);
    routes++;
  }
}

function sight(x,z,y,pitch,angle=0){
  const a=Math.sin(angle),b=Math.cos(angle);
  const foot=point(x+1.5*a,z+1.5*b,y), h=foot.clone();h.y+=1.6;
  assert.ok(!coll.push(foot,.35,foot.y+.5),'camera start '+[x,z]);
  const q=1.5-7*Math.cos(pitch);
  const eye=point(x+q*a,z+q*b,y+1.6+7*Math.sin(pitch));
  createWalkCamera(coll)(eye,h,1/30);
  const d=eye.sub(h).length(),n=eye.normalize().applyAxisAngle(new Vector3(0,1,0),-e.ry);
  const gap=Math.min(...[false,true].map(low=>ray(x+1.5*a,y+1.6,z+1.5*b,n.x,n.y,n.z,low)-d));
  assert.ok(d>.35&&d<2.6&&gap>.08,'camera '+[x,z,pitch,angle,d,gap]);
  shortest=Math.min(shortest,gap);cameras++;
}

for(const coarse of [true,true,false,true]){
  height=ground(coarse);lm.update(e,null,0,true);
  loaded=true;
  assert.ok(Math.abs(e.y-(coarse?4.1:2.6))<.002);
  for(const [x,z,y] of [[-5.5,38.6,.49],[0,38.9,.49],[5.5,38.7,.49],[0,42,.49],
    [0,44.35,.355],[-5.5,44.98,.22],[5.5,46.31,.085],[12.45,49,.49-(49-44.17)*.0675],
    [-12.4,45,.49-(45-44.17)*.0675],[-40,8.08,.78],[-39.7,26.72,.78],[-41.92,26.72,.634]]){
    const p=point(x,z,y),error=Math.abs(lm.platformAt(p.x,p.z)-p.y);
    assert.ok(error<.002&&heightAt(p.x,p.z)<=p.y,'deck '+[x,z,y,error]);
    for(const low of [false,true]){
      const gap=Math.abs(.45-ray(x,y+.45,z,0,-1,0,low));
      assert.ok(gap<.039,'mesh '+[x,z,y,gap,low]);
      peakGap=Math.max(peakGap,gap);
    }
  }
  for(const fps of [20,30,60])for(const mode of ['walk','run','bike']){
    for(const x of [-12.35,-5.5,0,5.5,12.35])ride(x,mode,fps);
    for(const z of [8.08,26.72])ride(z,mode,fps,true);
  }
  for(const [x,z,y] of [[-10.14,42.28,.49],[10.14,42.28,.49],[-10.14,48.46,.2],[10.14,48.46,.2],[-38.15,10.18,.78],[-38.15,24.62,.78]]){
    const p=point(x,z,y);
    assert.ok(coll.push(p,.35,p.y+.5),'missing post '+[x,z]);
    for(const sign of [-1,1]){
      const q=point(x+sign*.88,z,y);
      assert.ok(!coll.push(q,.35,q.y+.5),'bypass '+[x,z,sign]);
      for(const low of [false,true]){
        const edge=.8-ray(x+.8*sign,y+1.5,z,-sign,0,0,low);
        assert.ok(edge>.28&&edge<.4,'post '+[x,z,sign,low,edge]);
      }
    }
  }
  for(const pitch of [.12,.28,.55,.8]){
    for(const x of [-5.5,0,5.5])for(const a of [-.35,0,.35])sight(x,38.006,.49,pitch,a);
    for(const x of [-10.14,10.14])sight(x,42.614,.49,pitch);
    for(const z of [10.18,24.62])sight(-38.51,z,.78,pitch,-Math.PI/2);
  }
  const h=point(0,54,1.6),eye=point(0,61,1.6);
  createWalkCamera(coll)(eye,h,1/30);
  assert.ok(eye.distanceTo(h)>6.99,'free plaza');
}
lm.dispose();
assert.ok(!coll.viewWalls,'camera cleanup');
console.log({routes,maxStep,maxDrift,maxAir,peakGap,shortest,cameras});
