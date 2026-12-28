// node tests/changwon-ceco.mjs [terrain-detailed.json terrain-no-dem.json]
// Without optional local game samples use two synthetic 10 m surfaces.
// No online terrain request or source images are needed.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Group, Matrix4, Ray, Scene, Vector3} from 'three';
import {NodeIO} from '@gltf-transform/core';
import {KHRMeshQuantization} from '@gltf-transform/extensions';
import {PNG} from 'pngjs';
import '../scripts/lib/world-static.mjs';
import {sha256Hex,verifyGlbBuffer} from '../scripts/lib/glb-watermark.mjs';
import {id,entrances,angle,turnPoint,planPoint,top,heightOn,siteMeta,forecourtClear} from '../scripts/lib/changwon/ceco-site.mjs';
import {plaza} from '../scripts/lib/changwon/ceco-plaza.mjs';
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
assert.deepEqual([lat,lon,h],[35.238423,128.656913,top]);
// Check the polygons and capped radii consumed by block-yards. Include
// the parking slot centred on the approach and the tree behind it.
assert.equal(row[0].excludeYards,true);
const {origin}=read('public/chunks/manifest.json'), {circles}=read('public/data/landmark-tree-clear.json');
const clear=forecourtClear(row[0],origin);
assert.deepEqual(circles.filter(c=>clear.some(a=>a[3]===c[3])),clear);
assert.deepEqual(circles.filter(c=>c[3]==='지방 랜드마크 창원컨벤션센터').map(c=>c[2]),[87,87]);
const yards=makeYards({}).siteEx({circles:clear},origin);
const {poly}=heroLandmarkExclusion(row[0],x=>(x-lon)*origin.kx,z=>(lat-z)*origin.kz);
for(const g of entrances)for(const d of g.doors)assert.ok(inPoly(...turnPoint(d,g.z-1.5),poly));
catalog.meta=catalog.meta.filter(e=>e.id===id);
assert.deepEqual(catalog.meta,[siteMeta()]);
const [site]=catalog.meta;
assert.equal(site.plat.length,18);
assert.ok(site.plat.every(t=>t.pts.every(([x,z])=>Math.hypot(x,z)<site.r)));
assert.ok(JSON.stringify(site.coll).length<1500,'keep contact walls inline with the floors');
const pads=read('public/data/korea-atlas.json').cfg.pads;
const [tx,tz,q,cells,needsDem,,,level]=plaza;
assert.deepEqual(pads.filter(([x,z,k])=>x===tx&&z===tz&&k===q),[plaza]);
assert.equal(new Set(cells.map(([i])=>i)).size,cells.length);
assert.ok(cells.every(([i])=>i&&(q+i)%105>4&&(q+i)%105<100&&q+i>=5*105&&q+i<100*105));
assert.equal(needsDem,1);
assert.equal(level,null);

const raw=readFileSync('public/'+site.glb);
for(const blind of [false,true])assert.ok(verifyGlbBuffer(raw,{blind}).passed);
const doc=await new NodeIO().registerExtensions([KHRMeshQuantization]).readBinary(raw);
const root=doc.getRoot(), [node]=root.listNodes(), [prim]=node.getMesh().listPrimitives();
assert.equal(root.listNodes().length,1);
assert.equal(node.getMesh().listPrimitives().length,1);
const {standardCount,detailWithin,everyDevice}=node.getExtras(), I=prim.getIndices().getArray();
assert.ok(standardCount%3===0&&standardCount>0&&standardCount/3<3000&&I.length/3>standardCount/3);
assert.ok(detailWithin>267&&detailWithin<355&&everyDevice);
assert.ok(I.length/3<=6325+6000&&raw.length<600000);
const stamp=read('data/asset-watermark-registry.json').assets.find(x=>x.path===site.glb);
assert.equal(stamp.bytes,raw.length,'CECO registry bytes');
assert.equal(stamp.tris,I.length/3);
assert.equal(stamp.sha256,sha256Hex(raw));
const P=prim.getAttribute('POSITION'),matrix=new Matrix4().fromArray(node.getWorldMatrix());
const V=Array.from({length:P.getCount()},(_,j)=>new Vector3(...P.getElement(j,[])).applyMatrix4(matrix));
assert.ok(Math.abs(Math.max(...V.map(v=>v.y))-top)<.01);
const atlas=PNG.sync.read(Buffer.from(prim.getMaterial().getEmissiveTexture().getImage()));
assert.deepEqual([atlas.width,atlas.height],[256,128]);
const red=(i,j)=>atlas.data[4*(i+j*256)];
assert.ok(red(80,5)>red(80,78)*2&&red(226,65)>red(137,70)*3);

const restore=localLandmarkFiles(), localFetch=globalThis.fetch;
globalThis.fetch=async input=>(input.url??input)==='data/landmarks-meta.json'?Response.json(catalog):localFetch(input);
const {createLandmarkManager}=await import('../src/landmarks/index.js');
const files=process.argv.slice(2);
assert.ok(!files.length||files.length===2);
let ground=()=>0, original, quality=.6, ready=false;
const heightAt=(x,z)=>ground(x,z), coll=new ChunkCollider();
const lm=createLandmarkManager({scene:new Scene(),coll,heightAt,hasTerrainAt:()=>ready,nearScale:()=>quality});
const e=lm.get(id);
for(const [u,v] of [[-106.47,-65.72],[-40,-85.56],[-40.28,-90.55],[56,-77],[5.25,-64.09]]){
  const [x,z]=turnPoint(u,v);
  assert.ok(yards.some(([a,b,r])=>Math.hypot(a-e.x-x,b-e.z-z)<r-4),'blocked approach '+[u,v]);
}
const floor=(x,z,y,step)=>Math.max(heightAt(x,z),lm.platformAt(x,z,y,step));
const pos=(u,v)=>{
  const [i,j]=turnPoint(u,v),x=e.x+i,z=e.z+j;
  return new Vector3(x,floor(x,z),z);
};
const outside=new Vector3(Math.sin(angle),0,-Math.cos(angle));
const start=x=>-102.8+(x+132.21)*6.76/279.17;
const loaded=async()=>{
  for(let t=0;t<34;t++)lm.update(pos(-40,-43));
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
  const H=new Float32Array(n*n).fill(i?18:8), C=new Uint8Array(n*n);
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
  // Extend the design at its perimeter when no neighbouring survey is
  // present. Avoid joining a sloping site to an artificial 8 m cliff.
  if(!data&&!i){
    const points=cells.map(([k,h])=>[...anchor(q+k),h]);
    points.push([x,z,0]);
    for(let j=4;j<44;j++)for(let a=2;a<35;a++){
      const k=j*n+a,[u,v]=anchor(k);
      let total=0,weights=0;
      for(const [r,s,h] of points){
        const w=1/(1+(r-u)**2+(s-v)**2)**3;
        total+=h*w;
        weights+=w;
      }
      H[k]=8+Math.round(total/weights)*.1;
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
          if(r)assert.ok(gap>Math.sqrt(200),'road touched by grading');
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

function shape(g){
  const {x,z,width,wing,flat,depth}=g;
  const above=(u,v)=>{
    const p=pos(x+u,z-v);
    return e.y+heightOn(g,u,v)-heightAt(p.x,p.z);
  };
  for(let j=0;j<=100;j++){
    const t=j/100;
    edge=Math.max(edge,above((2*t-1)*width,depth));
    for(const sign of [-1,1])edge=Math.max(edge,above(sign*(width+wing),t*flat),
      above(sign*(width+wing*t),depth-(depth-flat)*t));
  }
  for(const d of g.doors){
    for(const k of [-.47,0,.47]){
      const u=d+k;
      clearance=Math.min(clearance,above(u-x,1.45));
      for(const v of [1.46,2.18,3.08,flat-.14,flat+.12,depth-.1]){
        const y=heightOn(g,u-x,v), p=pos(u,z-v);
        for(const person of [false,true])
          assert.ok(Math.abs(lm.platformAt(p.x,p.z,p.y,.3,person)-e.y-y)<.002,'slope '+[u,v]);
        for(const dist of rays(u,z-v,y+.86,down))error=Math.max(error,Math.abs(dist-.86));
      }
      for(const hit of rays(u,z-2.6,g.h+1.48,outside.clone().negate()))
        assert.ok(hit>1.55&&hit<1.79,'packed glass '+[u,hit]);
      assert.ok(view(u,z-1.5,0,0,-7)>6.99,'clear outward view');
      for(const pitch of [0,.35,.8]){
        const arm=view(u,z-2.18,0,7*Math.sin(pitch),7*Math.cos(pitch));
        assert.ok(arm>.6&&arm<2.65);
      }
    }
    assert.ok(view(d,z-1.464,0,0,7,true)<.401);
    const header=view(d,z-1.52,0,7,0);
    assert.ok(header>1.35&&header<1.4,'header '+header);
  }
  for(const u of g.posts){
    const p=pos(u,g.column);
    assert.ok(coll.push(p,.35,p.y+.5),'column '+u);
    for(const sign of [-1,1]){
      const q=pos(u+sign*(g.radius+.64),g.column);
      assert.ok(!coll.push(q,.35,q.y+.5),'blocked bypass '+u);
    }
    for(const hit of rays(u,g.column-2.3,g.h+1.6,outside.clone().negate()))
      assert.ok(Math.abs(2.3-g.radius-hit)<.04,'packed post '+[u,hit]);
    assert.ok(view(u,g.column-2.3,0,0,7)<2.36);
    assert.ok(view(u,g.column-1,0,7,0)<6.94);
  }
  assert.ok(clearance>.1&&edge<0&&error<.036,'transition '+[g.name,clearance,edge,error]);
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
      assert.ok(state.onGround&&lag<.15,'lost contact '+[x,z,lag]);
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
    if(door&&z===door.z-1.45){
      state.camYaw=Math.atan2(outside.x,outside.z);
      for(let i=0;i<6;i++)updateWalk(.05);
      const [u,v]=planPoint(a.x-e.x,a.z-e.z);
      assert.ok(Math.abs(door.z-v-1.45)<.018&&Math.abs(u-x)<.035,'glass '+[x,u,v]);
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
        for(const [u,v,U,V,r] of boundaries)assert.ok(segD(x,z,u,v,U,V)-r>.48);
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
    for(const g of entrances){
      shape(g);
      for(const x of g.doors)for(const dx of [0,-.47,.47]){
        const u=x+dx;
        roundTrip([[u,start(u)],[u,g.z-1.45]],g);
      }
    }
    roundTrip([[-117.5,-60],[-117.5,-74],[-93,-74],[-76,-63],[-40,-60],[-40,-42],
      [-40,-59],[18,-66],[55,-72],[56,-60]]);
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
