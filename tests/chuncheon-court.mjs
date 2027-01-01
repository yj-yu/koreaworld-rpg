// node tests/chuncheon-court.mjs [terrain-detailed.json terrain-no-dem.json]
// Without optional local game samples use two synthetic 10 m surfaces.
// No online terrain request or source images are needed.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {Group, Matrix4, Ray, Scene, Vector3} from 'three';
import {NodeIO} from '@gltf-transform/core';
import {KHRMeshQuantization} from '@gltf-transform/extensions';
import {PNG} from 'pngjs';
import '../scripts/lib/world-static.mjs';
import {verifyGlbBuffer} from '../scripts/lib/glb-watermark.mjs';
import {id,door,posts,landing,top,path,grade,approachClear,courtMeta} from '../scripts/regional-landmarks/gangwon/district-court-site.mjs';
import {heroLandmarkExclusion} from '../src/districts.js';
import {make as makeYards} from '../public/props/block-yards.js';
import {ChunkCollider,sampleTri} from '../src/streamer.js';
import {inPoly,segD} from '../scripts/lib/korea-cells.mjs';
import {createWalking} from '../src/walking.js';
import {createWalkCamera} from '../public/structs/walk-camera.js';
import {localLandmarkFiles} from './helpers/landmark-meshes.mjs';

const read=f=>JSON.parse(readFileSync(f,'utf8'));
const catalog=read('public/data/landmarks-meta.json'),world=read('public/data/world-static.json');
const row=world.heroLandmarks.filter(h=>h.id===id);
assert.equal(row.length,1);
const [{lat,lon,h}]=row;
assert.deepEqual([lat,lon,h],[37.867356,127.733799,top]);
assert.equal(row[0].excludeYards,true);
const {origin}=read('public/chunks/manifest.json'), {circles}=read('public/data/landmark-tree-clear.json');
const clear=approachClear(row[0],origin),main=[lat,lon,48,'청사 춘천지방법원'];
assert.deepEqual(circles.filter(c=>clear.some(a=>a[3]===c[3])),clear);
assert.deepEqual(circles.filter(c=>c[3]===main[3]),[main]);
const yards=makeYards({}).siteEx({circles:clear},origin);
const {poly}=heroLandmarkExclusion(row[0],x=>(x-lon)*origin.kx,z=>(lat-z)*origin.kz);
assert.ok(inPoly(door,12,poly));
catalog.meta=catalog.meta.filter(e=>e.id===id);
assert.deepEqual(catalog.meta,[courtMeta()]);
const [site]=catalog.meta;
assert.equal(site.plat.length,6);
const region=read('scripts/regional-landmarks/gangwon/r3-chuncheon-civic.json');
assert.deepEqual(region.landmarks.filter(l=>l.hero.id===id).map(l=>l.meta),[site]);
assert.ok(site.plat.every(t=>t.pts.every(([x,z])=>Math.hypot(x,z)<site.r)));
assert.ok(JSON.stringify(site.coll).length<1500,'keep contact walls inline with the floors');
const pads=read('public/data/korea-atlas.json').cfg.pads;
const [tx,tz,q,cells,needsDem]=grade;
assert.deepEqual(pads.filter(([x,z,k])=>x===tx&&z===tz&&k===q),[grade]);
assert.equal(new Set(cells.map(([i])=>i)).size,cells.length);
assert.ok(cells.every(([i])=>i&&(q+i)%105>4&&(q+i)%105<100&&q+i>=5*105&&q+i<100*105));
assert.equal(needsDem,1);
assert.equal(grade.length,5);

const raw=readFileSync('public/'+site.glb);
const stamps=read('data/asset-watermark-registry.json').assets.filter(a=>a.path===site.glb);
assert.equal(stamps.length,1);
assert.equal(stamps[0].bytes,raw.length);
assert.equal(stamps[0].sha256,createHash('sha256').update(raw).digest('hex'));
for(const blind of [false,true])assert.ok(verifyGlbBuffer(raw,{blind}).passed);
const doc=await new NodeIO().registerExtensions([KHRMeshQuantization]).readBinary(raw);
const root=doc.getRoot(), [node]=root.listNodes(), [prim]=node.getMesh().listPrimitives();
assert.equal(root.listNodes().length,1);
assert.equal(node.getMesh().listPrimitives().length,1);
const {standardCount,detailWithin,everyDevice}=node.getExtras(), I=prim.getIndices().getArray();
assert.ok(standardCount%3===0&&standardCount>0&&standardCount/3<3800&&I.length/3>standardCount/3);
assert.ok(detailWithin>190&&detailWithin<260&&everyDevice);
assert.ok(I.length/3<=8962+6000&&raw.length<600000);
const P=prim.getAttribute('POSITION'),matrix=new Matrix4().fromArray(node.getWorldMatrix());
const V=Array.from({length:P.getCount()},(_,j)=>new Vector3(...P.getElement(j,[])).applyMatrix4(matrix));
assert.ok(Math.abs(Math.max(...V.map(v=>v.y))-top)<.01);
const atlas=PNG.sync.read(Buffer.from(prim.getMaterial().getEmissiveTexture().getImage()));
assert.deepEqual([atlas.width,atlas.height],[128,64]);
const red=(i,j)=>atlas.data[4*(i+j*128)];
assert.ok(red(65,5)>red(65,60)*2&&red(100,42)>red(34,40)*2);

const restore=localLandmarkFiles(), localFetch=globalThis.fetch;
globalThis.fetch=async input=>(input.url??input)==='data/landmarks-meta.json'?Response.json(catalog):localFetch(input);
const {createLandmarkManager}=await import('../src/landmarks/index.js');
const files=process.argv.slice(2);
assert.ok(!files.length||files.length===2);
let ground=()=>0, original, quality=.6, ready=false;
const heightAt=(x,z)=>ground(x,z), coll=new ChunkCollider();
const lm=createLandmarkManager({scene:new Scene(),coll,heightAt,hasTerrainAt:()=>ready,nearScale:()=>quality});
const e=lm.get(id);
// The centre of a tree used to be only .65 m from the tactile path,
// with a parking space .22 m from the last section towards Gongji-ro.
for(const [x,z] of [[5.28,48.97],[5.15,60.31],[3.97,65.77],[4.28,77.05],[5.53,81.89]]){
  assert.ok(yards.some(([a,b,r])=>Math.hypot(a-e.x-x,b-e.z-z)<r-2),'blocked approach '+[x,z]);
}
const floor=(x,z,y,step)=>Math.max(heightAt(x,z),lm.platformAt(x,z,y,step));
const pos=(u,v)=>new Vector3(e.x+u,floor(e.x+u,e.z+v),e.z+v);
const loaded=async()=>{
  for(let t=0;t<34;t++)lm.update(pos(door,15));
  await Promise.all([e.collP,e.nearPromise]);
  assert.ok(e.nearLoaded&&e.detailParts?.length===1);
  assert.ok(Math.abs(e.nearGroup.position.y-e.y)<.001);
  assert.ok(!e.collF&&e.footprints.length===site.coll.length);
  for(const [j,t] of site.coll.entries()){
    const fp=e.footprints[j],low=t[6]??t.low;
    assert.ok(Math.abs(fp.top-e.y-(t[4]??t.h))<.001);
    if(low!=null)assert.ok(Math.abs(fp.low-e.y-low)<.001);
  }
};

const boundaries=[];
let minRoad=Infinity, minHouse=Infinity;
function surface(i){
  ready=true;
  const data=files.length?read(files[i]):null;
  const n=105,ox=tx*1000-20,oz=tz*1000-20;
  const H=new Float32Array(n*n).fill(i?107.7:88.9), C=new Uint8Array(n*n);
  if(data){
    assert.ok(data.id===id&&Math.hypot(e.x-data.x,e.z-data.z)<.01);
    if(!i)assert.ok(data.houses?.length&&data.roads?.length,'supply neighbouring roads and buildings with the detailed sample');
    for(const [x,z,y,c] of data.points){
      const a=(x-ox)/10,b=(z-oz)/10;
      if(a<0||b<0||a>=n||b>=n)continue;
      H[b*n+a]=y; C[b*n+a]=c;
    }
  }
  const anchor=k=>[ox+(k%n)*10,oz+Math.floor(k/n)*10];
  const [x,z]=anchor(q);
  assert.ok(Math.hypot(e.x+site.groundOffset[0]-x,e.z+site.groundOffset[1]-z)<.001);
  if(!data){
    for(let k=0;k<H.length;k++){
      const [u,v]=anchor(k);
      H[k]+=(i?.01:.075)*(u-x)+(i?.02:-.07)*(v-z);
    }
  }
  const unmodified=H.slice();
  original=(x,z)=>sampleTri(unmodified,n,n,ox,oz,10,x,z,C);
  if(!i){
    for(const [offset,rise] of cells){
      assert.notEqual(C[q+offset],3);
      H[q+offset]=H[q]+rise*.1;
    }
    if(data){
      for(const {pts,w} of [...data.roads,...data.houses]){
        const line=w?pts:[...pts,pts[0]];
        for(let j=1;j<line.length;j++){
          const [a,b]=line[j-1],[c,d]=line[j],r=(w||0)/2;
          if(segD(e.x,e.z,a,b,c,d)<196+r)boundaries.push([a,b,c,d,r]);
        }
      }
      for(const [x,z,radius] of yards){
        assert.ok(!data.houses.some(o=>inPoly(x,z,o.pts.flat())));
        for(const [a,b,c,d,r] of boundaries)assert.ok(segD(x,z,a,b,c,d)>radius+r+(r?1:6));
      }
      for(const [offset] of cells){
        const [u,v]=anchor(q+offset);
        assert.ok(!data.houses.some(o=>inPoly(u,v,o.pts.flat())));
        for(const [a,b,c,d,r] of boundaries){
          const gap=segD(u,v,a,b,c,d)-r;
          if(r)minRoad=Math.min(minRoad,gap);
          else minHouse=Math.min(minHouse,gap);
          // Both far corners of each affected 10 m triangle can be
          // at most sqrt(200) from the changed vertex.
          assert.ok(gap>Math.sqrt(200),'road or house touched by grading');
        }
      }
    }
  }
  ground=(x,z)=>sampleTri(H,n,n,ox,oz,10,x,z,C);
  return H[q];
}

let walks=0,cameras=0,maxStep=0,maxLag=0,curbStep=0,error=0,clearance=Infinity,lensGap=Infinity,edge=-Infinity;
const hit=new Vector3(),down=new Vector3(0,-1,0);
function rays(x,z,y,dir) {
  const ray=new Ray(new Vector3(x,y,z),dir);
  let near=Infinity,far;
  for(let j=0;j<I.length;j+=3){
    if(j===standardCount)far=near;
    if(ray.intersectTriangle(V[I[j]],V[I[j+1]],V[I[j+2]],false,hit))near=Math.min(near,hit.distanceTo(ray.origin));
  }
  return [near,far];
}
const camera=createWalkCamera(coll);
function view(x,z,dx,dy,dz,contact=false){
  const aim=pos(x,z);
  aim.y+=1.61;
  const lens=aim.clone().add(new Vector3(dx,dy,dz));
  camera(lens,aim,1);
  const arm=lens.sub(aim),length=arm.length();
  for(const d of rays(x,z,aim.y-e.y,arm.normalize())){
    lensGap=Math.min(lensGap,d-length);
    assert.ok(d-length>(contact ? .03 : .12),'lens '+[x,z,dx,dy,dz,d,length]);
  }
  cameras++;
  return length;
}

function shape(){
  const {left:a,right:b,turn:t,run:d,west,east,grade:k}=path;
  const ramp=(x,z)=>landing-k*Math.max(0,z-t)-.2*Math.max(0,a-x)-.18*Math.max(0,x-b);
  const above=(x,z)=>e.y+ramp(x,z)-heightAt(e.x+x,e.z+z);
  for(let j=0;j<=100;j++){
    const u=j/100;
    edge=Math.max(edge,above(a+(b-a)*u,t+d));
    for(const [x,w] of [[a,-west],[b,east]])edge=Math.max(edge,above(x+w,7+u*(t-7)),
      above(x+w*u,t+d*(1-u)));
  }
  for(const x of [door-2.5,door-2.05,door-.47,door,door+.47,door+2.05,door+2.5]){
    clearance=Math.min(clearance,above(x,8.01));
    for(const z of [8.01,9.6,12.68,16.2,17.12,25,40,55,62.5]){
      const y=ramp(x,z), p=pos(x,z);
      for(const person of [false,true])
        assert.ok(Math.abs(lm.platformAt(p.x,p.z,p.y,.3,person)-e.y-y)<.002,'slope '+[x,z]);
      for(const dist of rays(x,z,y+.86,down))error=Math.max(error,Math.abs(dist-.86));
    }
    for(const hit of rays(x,9.6,landing+1.6,new Vector3(0,0,-1)))
      assert.ok(hit>2&&hit<2.32,'packed glass '+[x,hit]);
    const reach=view(x,9.15,0,0,7);
    // Only the outer 45 cm at either side meet the camera corner easing.
    if(Math.abs(x-door)<=2.05)assert.ok(reach>6.99,'clear outward view');
    else assert.ok(reach>5.72,'flanking post');
    assert.ok(view(x,8,0,0,-7,true)<.401);
    for(const pitch of [0,.35,.8]){
      const arm=view(x,9.6,0,7*Math.sin(pitch),-7*Math.cos(pitch));
      assert.ok(arm>.6&&arm<3.3);
    }
    assert.ok(view(x,11.4,0,7,0)<2.45,'canopy');
  }
  for(const x of [1.89,4.341,4.66,7.111]){
    // The pull handles project beyond the glazing at eye level.
    assert.ok(view(x,8,0,0,-7,true)<.401);
    assert.ok(view(x,8.01,0,7,0)<1.01);
  }
  for(const u of posts){
    const p=pos(u,12.65);
    assert.ok(coll.push(p,.35,p.y+.5),'column '+u);
    for(const sign of [-1,1]){
      const q=pos(u+sign*1.24,12.65);
      assert.ok(!coll.push(q,.35,q.y+.5),'blocked bypass '+u);
      assert.ok(view(u+sign*1.24,12.65,-sign*7,0,0)<.5);
    }
    for(const hit of rays(u,15,landing+1.6,new Vector3(0,0,-1)))
      assert.ok(Math.abs(1.8-hit)<.025,'packed post '+[u,hit]);
    // A 1.5 m horizontal boom rises 5/6 m over the player's shoulder.
    assert.ok(Math.abs(view(u,15,0,0,-7)-Math.hypot(1.5,5/6))<.01);
    assert.ok(view(u,14.37,0,0,-7)<1);
  }
  const desk=pos(-3,16);
  assert.ok(coll.push(desk,.35,desk.y+.5));
  assert.ok(clearance>.12&&edge<0&&error<.043,'transition '+[clearance,edge,error]);
}

function follow(route,run,bike){
  const a=pos(...route[0]), person=new Group(), keys=new Set(['KeyW']);
  for(const joint of ['la','ra','ll','rl'])person.userData[joint]=new Group();
  if(run)keys.add('ShiftLeft');
  const state={pos:a,vy:0,yaw:0,walkPhase:0,onGround:true,mode:'walk',camYaw:0,bike};
  const noop=()=>{};
  const {updateWalk}=createWalking([coll,state,{},{},keys,new Vector3()],
    [heightAt,floor,noop,()=>person,noop,noop,noop],{t:[],lsK:[]});
  for(const [x,z] of route.slice(1)){
    const goal=pos(x,z);
    let gap=Infinity;
    for(let j=0;j<1050;j++){
      const dx=a.x-goal.x,dz=a.z-goal.z;
      gap=Math.hypot(dx,dz);
      if(gap<.024)break;
      state.camYaw=Math.atan2(dx,dz);
      const y=a.y,prev=floor(a.x,a.z),old=original(a.x,a.z);
      updateWalk(Math.min(.05,gap/(bike?10.5:run?5:1.4)));
      const next=floor(a.x,a.z), lag=Math.abs(a.y-next),jump=Math.abs(y-a.y);
      assert.ok(state.onGround&&lag<.15,'lost contact '+[x,z,lag]);
      maxLag=Math.max(maxLag,lag);
      // On the unmodified street a bicycle coasting down a bank can lag
      // behind the surface under gravity. Check the surface step itself.
      if(old===prev&&next===original(a.x,a.z))curbStep=Math.max(curbStep,jump);
      else {
        maxStep=Math.max(maxStep,jump);
        assert.ok(jump<.16,'step on graded plaza '+[x,z,y,a.y]);
      }
      assert.ok(Math.abs(prev-next)<.16,'floor drop '+[x,z,prev,next,a.x-e.x,a.z-e.z]);
    }
    assert.ok(gap<.024,'blocked '+[run,bike,x,z,gap]);
    if(z===8.01){
      state.camYaw=0;
      for(let i=0;i<6;i++)updateWalk(.05);
      assert.ok(Math.abs(a.z-e.z-8)<.012&&Math.abs(a.x-e.x-x)<.035,'glass '+[x,a.x-e.x,a.z-e.z]);
    }
  }
  walks++;
}
function roundTrip(points){
  const route=points.concat(points.slice(0,-1).reverse());
  if(boundaries.length){
    for(let i=1;i<points.length;i++){
      const a=pos(...points[i-1]), b=pos(...points[i]), n=Math.ceil(a.distanceTo(b)*4);
      for(let j=0;j<=n;j++){
        const x=a.x+(b.x-a.x)*j/n,z=a.z+(b.z-a.z)*j/n;
        for(const [u,v,U,V,r] of boundaries)assert.ok(segD(x,z,u,v,U,V)-r>.48);
      }
    }
  }
  for(const [run,bike] of [[false,false],[true,false],[true,true]])follow(route,run,bike);
}
try{
  await loaded();
  assert.ok(Math.abs(e.y-e.demY)<.001);
  let first;
  // No DEM, detailed, then a fresh visit after unloading the GLB.
  for(const [visit,i] of [1,0,1].entries()){
    const base=surface(i);
    await loaded();
    assert.ok(Math.abs(e.y-base+site.groundOffset[2])<.001);
    const [part]=e.detailParts;
    if(!visit)first=part;
    else assert.equal(part===first,visit===1);
    shape();
    for(const x of [2,door-.47,door,door+.47,7])
      roundTrip([[door,88],[door,45],[x,30],[x,8.01]]);
    roundTrip([[-16,30],[-6.6,22],[2,19],[2,8.01]]);
    roundTrip([[20,33],[6.8,33],[6.8,8.01]]);
    assert.ok(part.castShadow&&part.receiveShadow&&part.material.emissiveMap);
    const at=d=>lm.update(new Vector3(e.x+d,e.y+1.61,e.z));
    for(const k of [.6,1]){
      quality=k;
      for(const d of [detailWithin-1,detailWithin+1,detailWithin-1]){
        at(d);
        assert.equal(part.geometry.drawRange.count,d<detailWithin?Infinity:standardCount);
      }
    }
    for(const [id,intensity] of [['morning',0],['night',site.emissiveNight],['morning',0]]){
      lm.setTod({id});
      assert.equal(part.material.emissiveIntensity,intensity,id);
    }
    if(visit===1){
      at(4500);
      assert.ok(!e.nearLoaded);
    }
  }
}finally{
  lm.dispose();
  restore();
}
const round=n=>+n.toFixed(4);
console.log({id,gameSamples:!!files.length,walks,cameras,maxStep:round(maxStep),curbStep:round(curbStep),maxLag:round(maxLag),clearance:round(clearance),
  meshDeviation:round(error),edge:round(edge),lensGap:round(lensGap),...(files.length?{minRoad:round(minRoad),minHouse:round(minHouse)}:{}),
  near:I.length/3,far:standardCount/3,bytes:raw.length});
