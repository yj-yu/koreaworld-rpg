// node tests/kangwon-univ-porch.mjs [terrain-detailed.json terrain-no-dem.json]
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
import {id,gates,posts,angle,turnPoint,planPoint,top,level,hospitalMeta,approaches} from '../scripts/regional-landmarks/gangwon/hospital-site.mjs';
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
assert.deepEqual([lat,lon,h],[37.8752,127.7448,top]);
assert.equal(row[0].excludeYards,true);
const {origin}=read('public/chunks/manifest.json'), {circles}=read('public/data/landmark-tree-clear.json');
const {poly}=heroLandmarkExclusion(row[0],x=>(x-lon)*origin.kx,z=>(lat-z)*origin.kz);
const yards=makeYards({}).siteEx({circles},origin).map(([x,z,r])=>[x-(lon-origin.lon)*origin.kx,z-(origin.lat-lat)*origin.kz,r]);
const clear=(x,z)=>inPoly(x,z,poly)||yards.some(([a,b,r])=>Math.hypot(a-x,b-z)<r);
for(const {x,z} of gates)assert.ok(clear(...turnPoint(x,z)),'yard exclusion');
const marks=approaches(row[0],origin);
for(const mark of marks)assert.deepEqual(circles.filter(t=>t[3]===mark[3]),[mark]);
for(const [u,v] of [[-71.61,32.78],[-63.99,18.92],[-49.46,15.74],[-42.85,48.68],[-83.36,29.37],[-68.08,8.41]])
  assert.ok(clear(...turnPoint(u,v)),'open approach '+[u,v]);
catalog.meta=catalog.meta.filter(e=>e.id===id);
assert.deepEqual(catalog.meta,[hospitalMeta()]);
const [site]=catalog.meta;
assert.equal(site.plat.length,12);
const region=read('scripts/regional-landmarks/gangwon/r3-chuncheon-outer.json');
assert.deepEqual(region.landmarks.filter(l=>l.hero.id===id).map(l=>l.meta),[site]);
assert.ok(site.plat.every(t=>t.pts.every(([x,z])=>Math.hypot(x,z)<site.r)));
assert.ok(JSON.stringify(site.coll).length<1500);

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
assert.ok(standardCount%3===0&&standardCount>0&&standardCount/3<7400&&I.length/3>standardCount/3);
assert.ok(detailWithin>270&&detailWithin<330&&everyDevice);
assert.ok(I.length/3<=9960+6000&&raw.length<640*1024);
const P=prim.getAttribute('POSITION'),matrix=new Matrix4().makeRotationY(angle).multiply(new Matrix4().fromArray(node.getWorldMatrix()));
const V=Array.from({length:P.getCount()},(_,j)=>new Vector3(...P.getElement(j,[])).applyMatrix4(matrix));
assert.ok(Math.abs(Math.max(...V.map(v=>v.y))-top)<.01);
const atlas=PNG.sync.read(Buffer.from(prim.getMaterial().getEmissiveTexture().getImage()));
assert.deepEqual([atlas.width,atlas.height],[128,64]);
const red=(i,j)=>atlas.data[4*(i+j*128)];
assert.ok(red(75,4)>red(75,42)*2&&red(107,42)>red(88,40)*2);

const restore=localLandmarkFiles(), localFetch=globalThis.fetch;
globalThis.fetch=async input=>(input.url??input)==='data/landmarks-meta.json'?Response.json(catalog):localFetch(input);
const {createLandmarkManager}=await import('../src/landmarks/index.js');
const files=process.argv.slice(2);
assert.ok(!files.length||files.length===2);
let ground=()=>0, original, quality=.6, ready=false;
const heightAt=(x,z)=>ground(x,z), coll=new ChunkCollider();
const lm=createLandmarkManager({scene:new Scene(),coll,heightAt,hasTerrainAt:()=>ready,nearScale:()=>quality});
const e=lm.get(id);
const floor=(x,z,y,step)=>Math.max(heightAt(x,z),lm.platformAt(x,z,y,step));
const pos=(u,v)=>{
  const [i,j]=turnPoint(u,v),x=e.x+i,z=e.z+j;
  return new Vector3(x,floor(x,z),z);
};
const loaded=async()=>{
  for(let t=0;t<34;t++)lm.update(pos(-30,16));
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

let boundaries=[];
function surface(i){
  ready=true;
  const data=files.length?read(files[i]):null;
  const n=105,ox=66980,oz=-35020;
  const H=new Float32Array(n*n), C=new Uint8Array(n*n);
  boundaries=[];
  if(data){
    assert.ok(data.id===id&&Math.hypot(e.x-data.x,e.z-data.z)<.01);
    if(!i)assert.ok(data.houses?.length&&data.roads?.length,'supply nearby roads and buildings with the detailed sample');
    for(const [x,z,y,c] of data.points){
      const a=(x-ox)/10,b=(z-oz)/10;
      if(a<0||b<0||a>=n||b>=n)continue;
      H[b*n+a]=y; C[b*n+a]=c;
    }
    for(const {pts,w} of [...(data.roads||[]),...(data.houses||[])]){
      const line=w?pts:[...pts,pts[0]];
      for(let j=1;j<line.length;j++){
        const [a,b]=line[j-1],[c,d]=line[j],r=(w||0)/2;
        if(segD(e.x,e.z,a,b,c,d)<128+r)boundaries.push([a,b,c,d,r]);
      }
    }
  }else{
    for(let k=0;k<H.length;k++){
      const [x,z]=planPoint(ox+(k%n)*10-e.x,oz+Math.floor(k/n)*10-e.z);
      H[k]=i?109.4+.021*x+.007*z:118+.04*x-.047*z;
    }
  }
  if(data)for(const [a,b,r] of marks){
    const x=(b-origin.lon)*origin.kx,z=(origin.lat-a)*origin.kz;
    for(const [u,v,U,V,w] of boundaries)assert.ok(segD(x,z,u,v,U,V)>r+w+1,'yard boundary '+[x,z,r]);
  }
  original=ground=(x,z)=>sampleTri(H,n,n,ox,oz,10,x,z,C);
  return ground(e.x,e.z);
}

let walks=0,cameras=0,maxStep=0,maxLag=0,curbStep=0,error=0,clearance=Infinity,lensGap=Infinity,edge=-Infinity;
const hit=new Vector3(),down=new Vector3(0,-1,0);
function rays(x,z,y,dir) {
  const [u,v]=turnPoint(x,z),ray=new Ray(new Vector3(u,y,v),dir);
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
  const [a,b]=turnPoint(dx,dz);
  const lens=aim.clone().add(new Vector3(a,dy,b));
  camera(lens,aim,1);
  const arm=lens.sub(aim),length=arm.length();
  for(const d of rays(x,z,aim.y-e.y,arm.normalize())){
    lensGap=Math.min(lensGap,d-length);
    assert.ok(d-length>(contact ? .03 : .12),'lens '+[x,z,dx,dy,dz,d,length]);
  }
  cameras++;
  return length;
}

const wallHeight=(x,z)=>{
  // Independent description of the two crossing falls.
  const north=level+.08*Math.min(0,x+35.5)+.1*Math.min(0,x+60.5)+.23*Math.min(0,z-8.1)-.19*Math.max(0,z-18);
  const west=level+.205*Math.min(0,x+24)-.21*Math.max(0,z-51);
  return z>=18?Math.max(north,west):north;
};
const direction=(dx,dz)=>{
  const [x,z]=turnPoint(dx,dz);
  return new Vector3(x,0,z);
};
function shape(){
  const above=(x,z)=>e.y+wallHeight(x,z)-heightAt(e.x+turnPoint(x,z)[0],e.z+turnPoint(x,z)[1]);
  const joint=x=>18+((-24-x)*.205-Math.max(0,-35.5-x)*.08-Math.max(0,-60.5-x)*.1)/.19;
  for(let j=0;j<=100;j++){
    const u=j/100;
    edge=Math.max(edge,above(-72,8.1+u*(joint(-72)-8.1)),
      above(-72+36.5*u,8.1-13.1*u),above(-72,joint(-72)+u*(51-joint(-72))),
      above(-72+48*u,51+u*38),above(-24+6.8*u,89));
  }
  // A two-metre rise in 25 m along the entrance wall and a level
  // alternate route between the glass doors, inside the four piers.
  for(let j=0;j<=50;j++){
    const u=j/50;
    for(const [x,z,y] of [[-60.5+25*u,14,level+2*(u-1)],[-22.15,16+32*u,level]]){
      const p=pos(x,z);
      assert.ok(Math.abs(lm.platformAt(p.x,p.z)-e.y-y)<.002,'continuous apron '+[x,z]);
      for(const dist of rays(x,z,y+.86,down))
        error=Math.max(error,Math.abs(dist-.86));
    }
  }
  for(const [x,z] of [[-25,18],[-28,18],[-24,28],[-24,51],[-35.5,18],[-60.5,18],[-48,joint(-48)],[-68,joint(-68)]]){
    const p=pos(x,z);
    assert.ok(Math.abs(lm.platformAt(p.x,p.z)-e.y-wallHeight(x,z))<.002,'join '+[x,z]);
  }
  for(const {x,z,dx,dz} of gates){
    for(const k of [-2.1,-.47,0,.47,2.1]){
      const a=x+k*dz,b=z-k*dx;
      const along=t=>[a+dx*t,b+dz*t];
      clearance=Math.min(clearance,above(...along(.36)));
      for(const v of [.36,1.1,1.6,2.7,5,8,12,15]){
        const [u,w]=along(v),y=wallHeight(u,w),p=pos(u,w);
        for(const person of [false,true])
          assert.ok(Math.abs(lm.platformAt(p.x,p.z,p.y,.3,person)-e.y-y)<.002,'slope '+[u,w]);
        for(const dist of rays(u,w,y+.86,down))error=Math.max(error,Math.abs(dist-.86));
      }
      for(const hit of rays(...along(1.5),level+1.48,direction(-dx,-dz)))
        assert.ok(hit>1.61&&hit<1.93,'packed glass '+[x,k,hit]);
      const d=view(...along(1.5),dx*7,0,dz*7);
      assert.ok(d>6.99,'clear outward view '+[x,z,k,d]);
      for(const pitch of [0,.35,.8]){
        const arm=view(...along(2.14),-dx*7*Math.cos(pitch),7*Math.sin(pitch),-dz*7*Math.cos(pitch));
        assert.ok(arm>.6&&arm<3.3);
      }
      assert.ok(view(...along(.351),-dx*7,0,-dz*7,true)<.401);
      const header=view(...along(1.53),0,7,0);
      assert.ok(header>1.77&&header<1.93,'header '+header);
    }
  }
  for(const z of posts){
    const p=pos(-23.355,z);
    assert.ok(coll.push(p,.35,p.y+.5),'column '+z);
    for(const sign of [-1,1]){
      const q=pos(-23.355,z+sign*1.12);
      assert.ok(!coll.push(q,.35,q.y+.5),'blocked bypass '+z);
    }
    for(const hit of rays(-25.7,z,level+1.58,direction(1,0)))
      assert.ok(Math.abs(2.06-hit)<.035,'packed post '+[z,hit]);
    assert.ok(view(-25.7,z,7,0,0)<2.2);
  }
  assert.ok(clearance>.1&&edge<0&&error<.047,'transition '+[clearance,edge,error]);
}

let minRoad=Infinity,minHouse=Infinity;
function follow(route,run,bike,door){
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
      assert.ok(state.onGround&&lag<.15,'lost contact '+[x,z,lag,run,bike,...planPoint(a.x-e.x,a.z-e.z),y,a.y,prev,next,e.y]);
      maxLag=Math.max(maxLag,lag);
      // On the unmodified street a bicycle coasting down a bank can lag
      // behind the surface under gravity. Check the surface step itself.
      if(old===prev&&next===original(a.x,a.z))curbStep=Math.max(curbStep,jump);
      else {
        maxStep=Math.max(maxStep,jump);
        assert.ok(jump<.16,'step on graded plaza '+[x,z,y,a.y]);
      }
      assert.ok(Math.abs(prev-next)<.16,'floor drop '+[x,z,prev,next,...planPoint(a.x-e.x,a.z-e.z)]);
    }
    assert.ok(gap<.024,'blocked '+[run,bike,x,z,gap]);
    if(door&&Math.abs((x-door.x)*door.dx+(z-door.z)*door.dz-.36)<.0001){
      const [dx,dz]=turnPoint(door.dx,door.dz);
      state.camYaw=Math.atan2(dx,dz);
      for(let i=0;i<6;i++)updateWalk(.05);
      const [u,v]=planPoint(a.x-e.x,a.z-e.z);
      assert.ok(Math.abs((u-door.x)*door.dx+(v-door.z)*door.dz-.35)<.014&&
        Math.abs((u-x)*door.dz-(v-z)*door.dx)<.04,'glass '+[x,z,u,v]);
    }
  }
  walks++;
}
function roundTrip(points,door){
  const route=points.concat(points.slice(0,-1).reverse());
  if(boundaries.length){
    for(let i=1;i<points.length;i++){
      const a=pos(...points[i-1]), b=pos(...points[i]), n=Math.ceil(a.distanceTo(b)*4);
      for(let j=0;j<=n;j++){
        const x=a.x+(b.x-a.x)*j/n,z=a.z+(b.z-a.z)*j/n;
        for(const [u,v,U,V,r] of boundaries){
          const gap=segD(x,z,u,v,U,V)-r;
          if(r)minRoad=Math.min(minRoad,gap);
          else minHouse=Math.min(minHouse,gap);
          assert.ok(gap>.48,'route clearance '+[i,x,z,r,gap]);
        }
      }
    }
  }
  for(const [run,bike] of [[false,false],[true,false],[true,true]])follow(route,run,bike,door);
}
try{
  await loaded();
  assert.ok(Math.abs(e.y-e.demY)<.001);
  let first;
  // No DEM, detailed, then a fresh visit after unloading the GLB.
  for(const [visit,i] of [1,0,1].entries()){
    const base=surface(i);
    await loaded();
    assert.ok(Math.abs(e.y-base)<.001);
    const [part]=e.detailParts;
    if(!visit)first=part;
    else assert.equal(part===first,visit===1);
    shape();
    for(const [n,g] of gates.entries())for(const k of [0,-.47,.47]){
      const x=g.x+k*g.dz+.36*g.dx,z=g.z-k*g.dx+.36*g.dz;
      roundTrip(n ? [[-89,33],[-70,33],[-55,35],[-51,48],[x,z]]
        : [[-89,33],[-63,18],[-46,16],[x,16],[x,z]],g);
    }
    roundTrip([[-80,10.1],[-60.5,10.1],[-36.6,10.1],[-36.6,15],[-30,15],[-30,10.91]],gates[0]);
    roundTrip([[-30,11],[-30,16],[-22.15,16],[-22.15,48],[-21.97,48]]);
    roundTrip([[-30,11],[-30,16],[-25,16],[-25,48],[-21.97,48]]);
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
