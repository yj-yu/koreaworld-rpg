// node tests/daejeon-terminal-entrances.mjs [terrain-detailed.json terrain-no-dem.json]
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
import {id,gates,posts,yaw,aprons} from '../scripts/regional-landmarks/chungcheong/terminal-daejeon.mjs';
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
assert.deepEqual([lat,lon,top],[36.3509,127.4372,28.5]);
assert.equal(row[0].excludeYards,true);
const {origin}=read('public/chunks/manifest.json'), {circles}=read('public/data/landmark-tree-clear.json');
const {poly}=heroLandmarkExclusion(row[0],x=>(x-lon)*origin.kx,z=>(lat-z)*origin.kz);
const yards=makeYards({}).siteEx({circles},origin).map(([x,z,r])=>[x-(lon-origin.lon)*origin.kx,z-(origin.lat-lat)*origin.kz,r]);
const clear=(x,z)=>inPoly(x,z,poly)||yards.some(([a,b,r])=>Math.hypot(a-x,b-z)<r);
const c=Math.cos(yaw),s=Math.sin(yaw);
const turnPoint=(x,z)=>[x*c+z*s,z*c-x*s],planPoint=(x,z)=>[x*c-z*s,x*s+z*c];
const axis=({x,z,n,m},d,k=0)=>[x+d*n+k*m,z+d*m-k*n];
for(const g of gates)assert.ok(clear(...turnPoint(g.x,g.z)),'yard exclusion');
catalog.meta=catalog.meta.filter(e=>e.id===id);
const source=read('scripts/regional-landmarks/bespoke/'+id+'.json');
assert.deepEqual(catalog.meta,[source.meta]);
assert.deepEqual(source.hero,row[0]);
assert.equal(source.demY,world.landmarkDemY[id]);
const [site]=catalog.meta;
assert.equal(site.walkSlope,true);
assert.deepEqual(site.plat,aprons().map(r=>r.walk));
assert.ok(site.plat.every(t=>t.pts.every(([x,z])=>Math.hypot(x,z)<site.r)));
assert.equal(site.yOff,0);
assert.equal(site.ry,yaw);
assert.deepEqual(site.viewColl,site.coll.map((_,i)=>i));
assert.ok(gates.length===7&&posts.length===6);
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
assert.ok(standardCount%3===0&&standardCount>0&&standardCount/3<8000&&I.length/3>standardCount/3);
assert.ok(detailWithin>=280&&detailWithin<=340&&everyDevice);
assert.ok(I.length/3<=7724+6000&&raw.length<640*1024);
const P=prim.getAttribute('POSITION'),matrix=new Matrix4().fromArray(node.getWorldMatrix());
const V=Array.from({length:P.getCount()},(_,j)=>new Vector3(...P.getElement(j,[])).applyMatrix4(matrix));
assert.ok(Math.abs(Math.max(...V.map(v=>v.y))-top)<.6);
const atlas=PNG.sync.read(Buffer.from(prim.getMaterial().getEmissiveTexture().getImage()));
assert.deepEqual([atlas.width,atlas.height],[256,128]);
const red=(i,j)=>atlas.data[4*(i+j*256)];
assert.ok(red(71,103)>red(71,9)*2,'lobby light');
assert.ok(red(134,1)>red(134,114)*2,'west apron');
assert.ok(red(182,1)>red(182,110)*2,'east apron');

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
const coach=read('public/bus/coach/t_5_16.json').s.map(fromStop)
  .filter(([x,z])=>Math.abs(x-3)<6&&Math.abs(z+28.34)<3).sort(([x],[u])=>x-u);
assert.equal(coach.length,2,'both intercity stops on the central lane');
const urban=read('public/bus/chungcheong/t_5_16.json').s
  .filter(r=>r[4]==='복합터미널').map(fromStop);
assert.ok(urban.some(([x,z])=>Math.abs(x+75)<12&&z>150&&z<190),'south bus stop');
const floor=(x,z,y,step)=>Math.max(heightAt(x,z),lm.platformAt(x,z,y,step));
const pos=(u,v)=>{
  const [i,j]=turnPoint(u,v),x=e.x+i,z=e.z+j;
  return new Vector3(x,floor(x,z),z);
};
const loaded=async()=>{
  for(let t=0;t<34;t++)lm.update(pos(-54,100));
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
  const n=53,ox=40260,oz=134610;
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
        if(segD(e.x,e.z,a,b,c,d)<260+r)boundaries.push([a,b,c,d,r]);
      }
    }
  }else{
    for(let k=0;k<H.length;k++){
      const [x,z]=planPoint(ox+(k%n)*10-e.x,oz+Math.floor(k/n)*10-e.z);
      // Synthetic hills test the same two grade directions without
      // redistributing any elevation data. Sampled scenes are optional.
      H[k]=i?79+.031*x+.005*z:70+.0295*x+.0048*z;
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

let minRoad=Infinity,minHouse=Infinity,underBridge=Infinity;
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
  // the clipped corner at the junction. Check the exposed perimeter.
  const edges=new Map();
  for(const {pts,h,slope} of site.plat){
    if(slope)assert.ok(Math.hypot(slope[1],slope[3]||0)<.18,'apron grade');
    const height=(x,z)=>slope?slope[0]+slope[1]*(z+slope[2])+(slope[3]||0)*(x+(slope[4]||0)):h;
    const [x,z]=[0,1].map(k=>pts.reduce((sum,p)=>sum+p[k],0)/pts.length);
    const [u,v]=planPoint(x,z),y=height(x,z);
    for(const dist of rays(u,v,y+.77,down))error=Math.max(error,Math.abs(dist-.77));
    for(let j=0;j<pts.length;j++){
      const a=pts[j],b=pts[(j+1)%pts.length],k=[a,b].sort().join();
      if(edges.has(k))edges.delete(k);
      else edges.set(k,{a,b,height});
    }
  }
  for(const {a,b,height} of edges.values()){
    for(let i=0;i<=50;i++){
      const [x,z]=a.map((n,j)=>n+(b[j]-n)*i/50);
      const [u,v]=planPoint(x,z);
      gaps(e.x+x,e.z+z,.4);
      if(gates.some(g=>(g.x-u)*g.n+(g.z-v)*g.m>.74&&
        Math.abs((g.x-u)*g.m-(g.z-v)*g.n)<17&&Math.hypot(g.x-u,g.z-v)<17))continue;
      edge=Math.max(edge,e.y+height(x,z)-heightAt(e.x+x,e.z+z));
    }
  }
  for(const g of gates){
    const {n,m,h}=g;
    for(const k of [-1.55,0,1.55]){
      const [x,z]=axis(g,.61,k),p=pos(x,z);
      clearance=Math.min(clearance,e.y+h-heightAt(p.x,p.z));
      for(const resident of [false,true])
        assert.ok(Math.abs(lm.platformAt(p.x,p.z,p.y,.3,resident)-e.y-h)<.002,'slope '+[x,z,h]);
      for(const d of rays(x,z,h+.65,down))error=Math.max(error,Math.abs(d-.65));
      const [a,b]=axis(g,1.75,k);
      for(const hit of rays(a,b,h+1.61,new Vector3(-n,0,-m)))
        assert.ok(hit>1.58&&hit<1.86,'glass '+[a,b,hit]);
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
    const p=pos(x,101.6);
    assert.ok(coll.push(p,.35,p.y+.52),'column '+x);
    for(const k of [-1,1]){
      const q=pos(x+k,101.6);
      assert.ok(!coll.push(q,.35,q.y+.52),'bypass '+x);
    }
    assert.ok(view(x,104,0,0,-7)<2.3,'column camera '+x);
  }
  // At each loading face the end of the walking radius stays outside
  // the finished glazing, even where it projects beyond the roof plan.
  for(const [x,z,n] of [[-116.45,-18,-1],[-116.45,34,-1],[-116.45,75,-1],
      [57.41,-73,1],[57.41,-26,1],[57.41,3,1]]){
    const p=pos(x+n*.19,z);
    assert.ok(coll.push(p,.35,p.y+.52),'bay '+[x,z]);
    const [u]=planPoint(p.x-e.x,p.z-e.z);
    assert.ok((u-x)*n>.34,'loading face '+[x,z,u]);
    view(x+n*1.7,z,-n*7,0,0);
  }
  // Two real coach stops face the shared street. Keep the bus and a
  // raised third-person camera clear of the ground and truss respectively.
  for(const x of [1.4,3.13,4.85])for(const z of [-5,-2,1]){
    const p=pos(x,z);
    assert.ok(!coll.push(p,1.4,p.y+4.1),'lane '+[x,z]);
    for(const y of rays(x,z,p.y-e.y,new Vector3(0,1,0)))
      underBridge=Math.min(underBridge,y);
    assert.ok(view(x,z,0,7,0)<6.4,'bridge camera');
  }
  assert.ok(underBridge>5&&clearance>.04&&edge<.01&&error<.045,'terrain '+[underBridge,clearance,edge,error]);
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
    if(door&&Math.abs((x-door.x)*door.n+(z-door.z)*door.m-.61)<1e-6){
      const [dx,dz]=turnPoint(door.n,door.m);
      state.camYaw=Math.atan2(dx,dz);
      for(let i=0;i<6;i++)updateWalk(.05);
      const [u,v]=planPoint(a.x-e.x,a.z-e.z);
      // At 135 km the packed world coordinates step in 1.5625 cm units.
      // Measure the player's radius against the actual four wall edges.
      const pts=e.footprints[site.coll.length-gates.length+gates.indexOf(door)].pts;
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
function roundTrip(points,door){
  const route=points.concat(points.slice(0,-1).reverse());
  if(boundaries.length){
    for(let i=1;i<points.length;i++){
      const a=pos(...points[i-1]), b=pos(...points[i]), n=Math.ceil(a.distanceTo(b)*4);
      for(let j=0;j<=n;j++){
        const x=a.x+(b.x-a.x)*j/n,z=a.z+(b.z-a.z)*j/n;
        gaps(x,z,.4);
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
    for(const g of gates)for(const k of [0,-.52,.52]){
      const start={west:27,east:5.09,depart:11.25,arrive:14.12}[g.wall];
      roundTrip([axis(g,start,k),axis(g,.61,k)],g);
    }
    // Exit either direction at the two coach stops. Stay on the pavement
    // between the road and the building at x=8.72, z=-35.35.
    for(const [x,z] of [...coach,...urban]){
      const p=pos(x,z);
      assert.ok(!coll.push(p,.35,p.y+.52),'stop clearance '+[x,z]);
      assert.equal(p.y,heightAt(p.x,p.z),'stay on the original stop surface');
    }
    roundTrip([coach[0],[-1,-11],[-2,9.7],[-10,9.7]]);
    roundTrip([coach[1],[6.58,-12],[8,9.7],[19.22,9.7]]);
    roundTrip([[-72,121],[-72,98],[-36,98],[-36,121],[-1.5,121],[-1.5,70],[-1.5,18]]);
    roundTrip([[29.4,27.7],[51.2,27.7]]);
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
  underBridge:round(underBridge),meshDeviation:round(error),edge:round(edge),lensGap:round(lensGap),...(files.length?{minRoad:round(minRoad),minHouse:round(minHouse)}:{}),
  near:I.length/3,far:standardCount/3,bytes:raw.length});
