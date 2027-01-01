// node tests/exco-foyers.mjs [terrain-detailed.json terrain-no-dem.json]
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
import {id,gates,forks,piers,east,worldPoint as turnPoint,localPoint as planPoint,excoMeta,squareClear} from '../scripts/lib/daegu/exco-site.mjs';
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
assert.deepEqual([lat,lon,top],[35.907469,128.613039,38]);
assert.equal(row[0].excludeYards,true);
const {origin}=read('public/chunks/manifest.json'), {circles}=read('public/data/landmark-tree-clear.json');
const {poly}=heroLandmarkExclusion(row[0],x=>(x-lon)*origin.kx,z=>(lat-z)*origin.kz);
const yards=makeYards({}).siteEx({circles},origin).map(([x,z,r])=>[x-(lon-origin.lon)*origin.kx,z-(origin.lat-lat)*origin.kz,r]);
const clear=(x,z)=>inPoly(x,z,poly)||yards.some(([a,b,r])=>Math.hypot(a-x,b-z)<r);
for(const {u,v} of gates)assert.ok(clear(...turnPoint(u,v)),'yard exclusion');
const marks=squareClear(row[0],origin);
for(const mark of marks)assert.deepEqual(circles.filter(t=>t[3]===mark[3]),[mark]);
for(const [u,v] of [[-81.69,23.51],[-81.98,-42.38],[-67.72,10.12],[-86,49],[-99,-93]])
  assert.ok(clear(...turnPoint(u,v)),'open approach '+[u,v]);
catalog.meta=catalog.meta.filter(e=>e.id===id);
assert.deepEqual(catalog.meta,[excoMeta()]);
const [site]=catalog.meta;
assert.equal(site.plat.length,30);
assert.ok(site.plat.every(t=>t.pts.every(([x,z])=>Math.hypot(x,z)<site.r)));
assert.equal(site.yOff??0,0);
assert.deepEqual(site.viewColl,site.coll.map((_,i)=>i));
assert.ok(JSON.stringify(site.coll).length<2700);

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
assert.ok(detailWithin>355&&detailWithin<=410&&everyDevice);
assert.ok(I.length/3<=9373+6000&&raw.length<640*1024);
const P=prim.getAttribute('POSITION'),matrix=new Matrix4().fromArray(node.getWorldMatrix());
const V=Array.from({length:P.getCount()},(_,j)=>new Vector3(...P.getElement(j,[])).applyMatrix4(matrix));
assert.ok(Math.abs(Math.max(...V.map(v=>v.y))-top)<.6);
const atlas=PNG.sync.read(Buffer.from(prim.getMaterial().getEmissiveTexture().getImage()));
assert.deepEqual([atlas.width,atlas.height],[128,128]);
const red=(i,j)=>atlas.data[4*(i+j*128)];
assert.ok(red(48,103)>red(48,9)*2,'door lights');
assert.ok(red(14,17)>234,'gold cornice');
assert.ok(red(99,96)>red(79,96)*1.8,'light on west plaza');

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
  for(let t=0;t<34;t++)lm.update(pos(-72,32));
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
  const n=81,ox=143930,oz=183720;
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
      // A gentle diagonal forecourt, plus the lower end of the east hall.
      const east=Math.max(0,Math.min(1,(x-40)/44));
      H[k]=i?34.4-.003*x-.005*z:31.3+east*Math.min(.77,.51-.031*z);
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
function view(x,z,dx,dy,dz){
  const aim=pos(x,z);
  aim.y+=1.61;
  const [a,b]=turnPoint(dx,dz);
  const lens=aim.clone().add(new Vector3(a,dy,b));
  camera(lens,aim,1);
  const arm=lens.sub(aim),length=arm.length();
  for(const d of rays(x,z,aim.y-e.y,arm.normalize())){
    lensGap=Math.min(lensGap,d-length);
    assert.ok(d-length>.12,'lens '+[x,z,dx,dy,dz,d,length]);
  }
  cameras++;
  return length;
}

function shape(){
  const [a,b]=turnPoint(1,0),through=new Vector3(a,0,b).normalize();
  const gap=(u,v,y)=>{
    const [i,j]=turnPoint(u,v);
    return e.y+y-heightAt(e.x+i,e.z+j);
  };
  for(const p of site.plat)for(let j=0;j<4;j++){
    const [x,z]=p.pts[j],[X,Z]=p.pts[(j+1)%4],s=p.slope;
    const [u,v]=planPoint(x,z),[U,V]=planPoint(X,Z);
    const at=(a,b)=>Math.abs(a-b)<.0001;
    const outside=[-103,86.95].some(k=>at(u,k)&&at(U,k))||
      [-100,-70,0,.1,75,86].some(k=>at(v,k)&&at(V,k));
    if(!outside)continue;
    for(let k=0;k<=20;k++){
      const a=x+(X-x)*k/20,b=z+(Z-z)*k/20;
      const y=s[0]+s[1]*(b+s[2])+s[3]*(a+s[4]);
      edge=Math.max(edge,gap(...planPoint(a,b),y));
    }
  }
  for(const {u,v,y} of gates){
    for(const k of [-1.7,0,1.7]){
      const z=v+k;
      clearance=Math.min(clearance,gap(u-.61,z,y));
      for(const d of [.61,.93,1.8,3.5,6,8]){
        const x=u-d, p=pos(x,z);
        const h=y+(x>0?.19*Math.min(0,x-94.75):0);
        for(const resident of [false,true])
          assert.ok(Math.abs(lm.platformAt(p.x,p.z,p.y,.3,resident)-e.y-h)<.002,'slope '+[x,z,h]);
        for(const dist of rays(x,z,h+.82,down))error=Math.max(error,Math.abs(dist-.82));
      }
      for(const hit of rays(u-1.75,z,y+1.61,through))
        assert.ok(hit>1.59&&hit<1.89,'packed glass '+[u,z,hit]);
      const d=view(u-1.75,z,-7,0,0);
      assert.ok(d>6.98,'open view '+[u,z,d]);
      for(const pitch of [0,.4,.84]){
        const arm=view(u-2.36,z,7*Math.cos(pitch),7*Math.sin(pitch),0);
        assert.ok(arm>.63&&arm<3.4,'glass view '+[u,v,pitch,arm]);
      }
      // The collision face projects 25 cm beyond the glass. At contact
      // keep a tenth of the remaining gap clear in the rotated site grid.
      // At these world coordinates Float32 footprints round by up to
      // 7.8125 mm on each axis. Intersect the uploaded quad independently.
      const fp=e.footprints[7+gates.findIndex(g=>g.u===u && g.v===v)].pts;
      const ray=new Ray(pos(u-.601,z),through), edges=[];
      for(let i=0;i<fp.length;i+=2) {
        const j=(i+2)%fp.length;
        const a=new Vector3(fp[i],ray.origin.y,fp[i+1]);
        const b=new Vector3(fp[j],ray.origin.y,fp[j+1]);
        if(ray.distanceSqToSegment(a,b,hit)<1e-8)edges.push(ray.origin.distanceTo(hit));
      }
      const space=Math.min(...edges);
      assert.ok(Math.abs(space-.351*Math.hypot(a,b))<.012,'projecting frame '+space);
      const close=view(u-.601,z,7,0,0);
      assert.ok(Math.abs(close-space*.9)<1e-6,'door frame '+[u,z,close,space]);
      assert.ok(Math.abs(view(u-.71,z,7,0,0)-.4)<1e-7,'ordinary camera minimum');
      if(u<0){
        const header=view(u-1.75,z,0,7,0);
        assert.ok(header>2.23&&header<3.25,'header '+header);
      }
    }
  }
  for(const [x,line] of [[-71.14,forks.map(z=>z+2.5)],[89,piers]])for(const z of line){
    const p=pos(x,z);
    assert.ok(coll.push(p,.35,p.y+.52),'column '+[x,z]);
    for(const k of [-1,1]){
      const q=pos(x,z+k*1.46);
      assert.ok(!coll.push(q,.35,q.y+.52),'bypass '+[x,z]);
    }
    const d=view(x-2.65,z,7,0,0);
    assert.ok(d<2.54,'post camera '+[x,z,d]);
  }
  assert.ok(clearance>.1&&edge<0&&error<.055,'edge '+[clearance,edge,error]);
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
    if(door&&Math.abs(x-door.u+.61)<1e-6){
      const [dx,dz]=turnPoint(-1,0);
      state.camYaw=Math.atan2(dx,dz);
      for(let i=0;i<6;i++)updateWalk(.05);
      const [u,v]=planPoint(a.x-e.x,a.z-e.z);
      // At 144 km the packed world coordinates step in 1.5625 cm units.
      // Measure the player's radius against the actual four wall edges.
      const pts=e.footprints[7+gates.indexOf(door)].pts;
      let radius=Infinity;
      for(let j=0;j<pts.length;j+=2){
        const k=(j+2)%pts.length;
        radius=Math.min(radius,segD(a.x,a.z,pts[j],pts[j+1],pts[k],pts[k+1]));
      }
      // ChunkCollider pushes the .35 m radius an extra .01 m clear.
      assert.ok(Math.abs(radius-.36)<.002&&Math.abs(v-z)<.04,'glass '+[x,z,u,v,radius]);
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
    for(const g of gates)for(const k of [0,-.5,.5]){
      const x=g.u-.61,z=g.v+k;
      roundTrip([[g.u>0?86.97:-105,z],[x,z]],g);
    }
    // The columns should leave two-way paths as well as the door axes.
    roundTrip([[-103,48],[-68.4,48],[-68.4,12],[-78,8],[-78,-23],[-69,-30],
      [-84,-30],[-99.5,-75],[-99.5,-106]]);
    roundTrip([...east.map(v=>[93.4,v]),...east.toReversed().map(v=>[87.45,v])]);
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
