// node tests/ulsan-terminal-entrances.mjs [terrain-detailed.json terrain-no-dem.json]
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
import {aprons,entry,id,layout,posts,yaw} from '../scripts/lib/ulsan/bus-terminal.mjs';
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
const [{lat,lon,h:top}]=row;
assert.deepEqual([lat,lon,top],[35.53734,129.33936,7.5]);

const {origin}=read('public/chunks/manifest.json'), {circles}=read('public/data/landmark-tree-clear.json');
const {poly}=heroLandmarkExclusion(row[0],x=>(x-lon)*origin.kx,z=>(lat-z)*origin.kz);
const yards=makeYards({}).siteEx({circles},origin).map(([x,z,r])=>[x-(lon-origin.lon)*origin.kx,z-(origin.lat-lat)*origin.kz,r]);
const clear=(x,z)=>inPoly(x,z,poly)||yards.some(([a,b,r])=>Math.hypot(a-x,b-z)<r);
const c=Math.cos(yaw),s=Math.sin(yaw);
const turnPoint=(x,z)=>[x*c+z*s,z*c-x*s],planPoint=(x,z)=>[x*c-z*s,x*s+z*c];
const gates=[-3.3,-1.1,1.1,3.3].map(x=>({x,z:entry.glass,h:entry.level,n:0,m:1}));
const axis=({x,z,n,m},d,k=0)=>[x+d*n+k*m,z+d*m-k*n];
for(const g of gates)assert.ok(clear(...turnPoint(g.x,g.z)),'yard exclusion');
catalog.meta=catalog.meta.filter(e=>e.id===id);
const [site]=catalog.meta;
assert.deepEqual(site,layout(site));
assert.equal(site.walkSlope,true);
assert.deepEqual(site.plat,aprons().map(r=>r.walk));
assert.ok(site.plat.every(t=>t.pts.every(([x,z])=>Math.hypot(x,z)<site.r)));
assert.equal(site.yOff,0);
assert.equal(site.ry,0);
assert.deepEqual(site.viewColl,site.coll.map((_,i)=>i));
assert.ok(gates.length===4&&posts.length===8);
assert.ok(JSON.stringify(site.coll).length<3500);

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
assert.ok(standardCount%3===0&&standardCount>0&&standardCount/3<2900&&I.length/3>standardCount/3);
assert.ok(detailWithin>=210&&detailWithin<=221&&everyDevice);
assert.ok(I.length/3<=2952+5000&&raw.length<400000);
for(let i=0;i<I.length;i+=3){
  assert.ok(I[i]!==I[i+1]&&I[i]!==I[i+2]&&I[i+1]!==I[i+2],'duplicate packed index at '+i);
}
const P=prim.getAttribute('POSITION'),matrix=new Matrix4().fromArray(node.getWorldMatrix());
// The old terminal and the replacement carry the same baked angle.
const V=Array.from({length:P.getCount()},(_,j)=>{
  const p=new Vector3(...P.getElement(j,[])).applyMatrix4(matrix);
  const [u,v]=planPoint(p.x,p.z);
  return new Vector3(u,p.y,v);
});
assert.ok(Math.abs(Math.max(...V.map(v=>v.y))-top)<.6);
const atlas=PNG.sync.read(Buffer.from(prim.getMaterial().getEmissiveTexture().getImage()));
assert.deepEqual([atlas.width,atlas.height],[256,128]);
const red=(i,j)=>atlas.data[4*(i+j*256)];
assert.ok(red(71,103)>red(71,9)*2,'lobby light');
assert.ok(red(196,25)>red(196,114)*2,'door apron');
assert.ok(red(236,26)>red(236,118)*2,'bus apron');

const restore=localLandmarkFiles(), localFetch=globalThis.fetch;
globalThis.fetch=async input=>(input.url??input)==='data/landmarks-meta.json'?Response.json(catalog):localFetch(input);
const {createLandmarkManager}=await import('../src/landmarks/index.js');
const files=process.argv.slice(2);
assert.ok(!files.length||files.length===2);
let ground=()=>0, original, quality=.6, ready=false;
const heightAt=(x,z)=>ground(x,z), coll=new ChunkCollider();
const lm=createLandmarkManager({scene:new Scene(),coll,heightAt,hasTerrainAt:()=>ready,nearScale:()=>quality});
const e=lm.get(id);
const fromStop=([x,z])=>planPoint(x/10-e.x,z/10-e.z);
const coach=read('public/bus/coach/t_26_28.json').s.map(fromStop)
  .filter(([u,v])=>Math.abs(u+38)<2&&v>20&&v<43).sort((a,b)=>a[1]-b[1]);
assert.equal(coach.length,2,'two coach stops facing Dalsam-ro');
// The refitted tile moved the boarding point 4.1 m west.
// Check the side and direction before walking to the entrance.
const stops=read('public/bus/gyeongnam/t_26_28.json').s.filter(r=>r[4]==='고속버스터미널앞');
assert.equal(stops.length,1,'city stop to the north-east');
const urban=stops.map(fromStop), [[u,v]]=urban;
assert.ok(Math.hypot(u-36.90,v+34.40)<.25,'boarding point '+[u,v]);
assert.ok(planPoint(stops[0][2],stops[0][3])[1]>990,'bus along the east side');
const floor=(x,z,y,step)=>Math.max(heightAt(x,z),lm.platformAt(x,z,y,step));
const pos=(u,v)=>{
  const [i,j]=turnPoint(u,v),x=e.x+i,z=e.z+j;
  return new Vector3(x,floor(x,z),z);
};
const loaded=async()=>{
  for(let t=0;t<34;t++)lm.update(pos(4,21));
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
  const n=53,ox=208100,oz=224870;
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
        if(segD(e.x,e.z,a,b,c,d)<95+r)boundaries.push([a,b,c,d,r]);
      }
    }
  }else{
    for(let k=0;k<H.length;k++){
      const [x,z]=planPoint(ox+(k%n)*10-e.x,oz+Math.floor(k/n)*10-e.z);
      // Stand-in slopes with the two observed directions of fall.
      H[k]=i?17.5-.005*x+.004*z:4.85-.006*x+.007*z;
    }
  }
  original=ground=(x,z)=>sampleTri(H,n,n,ox,oz,10,x,z,C);
  return ground(e.x,e.z);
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
function view(x,z,dx,dy,dz){
  const aim=pos(x,z);
  aim.y+=1.61;
  const [a,b]=turnPoint(dx,dz);
  const lens=aim.clone().add(new Vector3(a,dy,b));
  camera(lens,aim,1);
  const arm=lens.sub(aim),length=arm.length();
  // The walking camera can lift or shorten its boom before drawing.
  const [u,v]=planPoint(arm.x,arm.z),dir=new Vector3(u,arm.y,v).normalize();
  for(const d of rays(x,z,aim.y-e.y,dir)){
    lensGap=Math.min(lensGap,d-length);
    assert.ok(d-length>.12,'lens '+[x,z,dx,dy,dz,d,length]);
  }
  cameras++;
  return length;
}

let minRoad=Infinity,minHouse=Infinity,underCover=Infinity;
function gaps(x,z,min){
  for(const [u,v,U,V,r] of boundaries){
    const d=segD(x,z,u,v,U,V)-r;
    if(r)minRoad=Math.min(minRoad,d);
    else minHouse=Math.min(minHouse,d);
    assert.ok(d>min,'road or building '+[...planPoint(x-e.x,z-e.z),min,d,r]);
  }
}
function shape(){
  // Compare every walk plane with both packed draw ranges, including
  // the diagonal joins at the end of each ramp.

  for(const {pts,h,slope} of site.plat){
    if(slope)assert.ok(Math.hypot(slope[1],slope[3]||0)<.15,'apron grade');
    const height=(x,z)=>slope?slope[0]+slope[1]*(z+slope[2])+(slope[3]||0)*(x+(slope[4]||0)):h;
    const [x,z]=[0,1].map(k=>pts.reduce((sum,p)=>sum+p[k],0)/pts.length);
    const [u,v]=planPoint(x,z),y=height(x,z);
    for(const dist of rays(u,v,y+.77,down))error=Math.max(error,Math.abs(dist-.77));
    for(let j=0;j<pts.length;j++){
      const a=pts[j],b=pts[(j+1)%pts.length];
      for(let i=0;i<=25;i++){
        const [x,z]=a.map((n,k)=>n+(b[k]-n)*i/25);
        gaps(e.x+x,e.z+z,.4);
        const [u,v]=planPoint(x,z);
        if(v>19.83||u>26.89||(u<-28.59&&v>2.21))
          edge=Math.max(edge,e.y+height(x,z)-heightAt(e.x+x,e.z+z));
      }
    }
  }
  for(const g of gates){
    const {n,m,h}=g;
    for(const k of [-.33,0,.33]){
      const [x,z]=axis(g,.61,k),p=pos(x,z);
      clearance=Math.min(clearance,e.y+h-heightAt(p.x,p.z));
      for(const resident of [false,true])
        assert.ok(Math.abs(lm.platformAt(p.x,p.z,p.y,.3,resident)-e.y-h)<.002,'slope '+[x,z,h]);
      for(const d of rays(x,z,h+.65,down))error=Math.max(error,Math.abs(d-.65));
      const [a,b]=axis(g,1.75,k);
      for(const hit of rays(a,b,h+1.61,new Vector3(-n,0,-m)))
        assert.ok(hit>1.54&&hit<1.80,'glass '+[a,b,hit]);
      const open=view(a,b,7*n,0,7*m);
      assert.ok(open>6.98,'outward camera '+[a,b,open]);
      for(const pitch of [0,.4,.84]){
        const d=-7*Math.cos(pitch),arm=view(a,b,n*d,7*Math.sin(pitch),m*d);
        assert.ok(arm>.55&&arm<3.1,'inside glass '+[x,z,pitch,arm]);
      }
      const y=view(a,b,0,7,0);
      assert.ok(y>.7&&y<4.1,'canopy '+[x,z,y]);
    }
  }
  for(const x of posts){
    const p=pos(x+.11,-6.25);
    assert.ok(coll.push(p,.35,p.y+.52),'support '+x);
    for(const k of [-1,1]){
      const q=pos(x+k,-6.25);
      assert.ok(!coll.push(q,.35,q.y+.52),'bypass '+x);
    }
    assert.ok(view(x,-4,0,0,-7)<2.3,'column camera '+x);
  }
  for(const x of posts.slice(1).map((x,j)=>(x+posts[j])/2)){
    for(const z of [-8.55,-6.25,-4.13]){
      const p=pos(x,z);
      assert.ok(!coll.push(p,.35,p.y+.52),'open bay '+[x,z]);
      for(const h of rays(x,z,p.y-e.y+.06,new Vector3(0,1,0)))underCover=Math.min(underCover,h+.06);
      assert.ok(view(x,z,0,7,0)<4,'cover');
    }
    const q=pos(x,-11.17);
    assert.ok(coll.push(q,.35,q.y+.52),'bench '+x);
  }
  for(const [x,z] of [[posts.at(-1),-6.25],[-28,-12.49],[-52,-5.5],[-20.73,-8.75],[20.73,9]]){
    const p=pos(x,z);
    assert.ok(coll.push(p,.35,p.y+.52),'closed surface '+[x,z]);
  }
  assert.ok(underCover>3.64&&clearance>.045&&edge<.04&&error<.041,
    'terrain '+[underCover,clearance,edge,error]);
}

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
    for(let j=0;j<1250;j++){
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
    if(door&&Math.abs((x-door.x)*door.n+(z-door.z)*door.m-.61)<1e-6){
      const [dx,dz]=turnPoint(door.n,door.m);
      state.camYaw=Math.atan2(dx,dz);
      for(let i=0;i<6;i++)updateWalk(.05);
      const [u,v]=planPoint(a.x-e.x,a.z-e.z);
      // At Ulsan the packed coordinates step in 1.5625 cm units.
      // Measure the player's radius against the actual four wall edges.
      const pts=e.footprints[0].pts;
      let radius=Infinity;
      for(let j=0;j<pts.length;j+=2){
        const k=(j+2)%pts.length;
        radius=Math.min(radius,segD(a.x,a.z,pts[j],pts[j+1],pts[k],pts[k+1]));
      }
      // ChunkCollider pushes the .35 m radius an extra .01 m clear.
      assert.ok(Math.abs(radius-.36)<.002&&Math.abs((u-x)*door.m-(v-z)*door.n)<.04,'glass '+[x,z,u,v,radius]);
    }
  }
  walks++;
}
function roundTrip(points,door,crossing=false){
  const route=points.concat(points.slice(0,-1).reverse());
  if(boundaries.length){
    for(let i=1;i<points.length;i++){
      const a=pos(...points[i-1]), b=pos(...points[i]), n=Math.ceil(a.distanceTo(b)*4);
      for(let j=0;j<=n;j++){
        const x=a.x+(b.x-a.x)*j/n,z=a.z+(b.z-a.z)*j/n;
        // The opposite coach stop requires crossing Dalsam-ro.
        if(!crossing)gaps(x,z,.4);
        else for(const [a,b,c,d,r] of boundaries)if(!r)assert.ok(segD(x,z,a,b,c,d)>.4);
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
    for(const g of gates)for(const k of [0,-.31,.31])roundTrip([axis(g,7.6,k),axis(g,.61,k)],g);
    // The small building across from the middle doors stays in place.
    // Use the south sidewalk to turn towards the hall and the west apron
    // to reach all the bays. Boarding remains on the existing road.
    for(const [x,z] of [...coach,...urban]){
      const p=pos(x,z);
      assert.ok(!coll.push(p,.35,p.y+.52),'stop clearance '+[x,z]);
      assert.equal(p.y,heightAt(p.x,p.z),'stay on the original stop surface');
    }
    for(const [u,v] of coach){
      const p=pos(u,v);
      assert.ok(!coll.push(p,1.4,p.y+3.95),'coach envelope');
    }
    roundTrip(coach,null,true);
    roundTrip([coach[0],[-38,19.5],[3.3,19.5],[3.3,13.73]],gates[3]);
    roundTrip([urban[0],[33,-16],[32,20.5],[12,20.5],[12,15],[3.3,15],[3.3,13.73]],gates[3]);
    roundTrip([[3.3,13.73],[3.3,15.1],[-21.69,15.1],[-21.69,-8.75],[-48,-8.75]]);
    for(const x of posts.slice(1).map((x,j)=>(x+posts[j])/2))roundTrip([[x,19.8],[x,-10.55]]);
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
  underCover:round(underCover),meshDeviation:round(error),edge:round(edge),lensGap:round(lensGap),...(files.length?{minRoad:round(minRoad),minHouse:round(minHouse)}:{}),
  near:I.length/3,far:standardCount/3,bytes:raw.length});
