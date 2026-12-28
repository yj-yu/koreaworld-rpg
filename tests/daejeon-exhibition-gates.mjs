// node tests/daejeon-exhibition-gates.mjs [terrain-detailed.json terrain-no-dem.json]
// With no local 10 m surveys supplied the two grades are synthetic. In both
// cases exercise the inline collider path and the actual walking controller.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Group, Matrix4, Ray, Scene, Vector3} from 'three';
import {NodeIO} from '@gltf-transform/core';
import {KHRMeshQuantization} from '@gltf-transform/extensions';
import {PNG} from 'pngjs';
import '../scripts/lib/world-static.mjs';
import {verifyGlbBuffer} from '../scripts/lib/glb-watermark.mjs';
import {id,A,B,C,doors,front,local,siteMeta,centres,gradeAt,postDepth} from '../scripts/regional-landmarks/chungcheong/exhibition-gates.mjs';
import {LANDMARK_LAWNS} from '../public/props/landmark-lawns-data.js';
import {ChunkCollider, sampleTri} from '../src/streamer.js';
import {inPoly,segD} from '../scripts/lib/korea-cells.mjs';
import {createWalking} from '../src/walking.js';
import {createWalkCamera} from '../public/structs/walk-camera.js';
import {localLandmarkFiles} from './helpers/landmark-meshes.mjs';

const read=path=>JSON.parse(readFileSync(path,'utf8'));
const catalog=read('public/data/landmarks-meta.json');
const rows=catalog.meta.filter(e=>e.id===id);
assert.equal(rows.length,1);
const [site]=rows;
assert.deepEqual(site,siteMeta());
assert.deepEqual(site,read('scripts/regional-landmarks/bespoke/'+id+'.json').meta);
assert.equal(site.yOff,0);
assert.deepEqual(site.groundOffset,[45,32,0]);
assert.equal(site.ry,0);
assert.ok(site.plat.every(t=>t.pts.every(([x,z])=>Math.hypot(x,z)<site.r)));

// pack-chunks-v2 keeps short walls with buildings that have walking floors.
// No separate request should be needed to stop the player at the doors.
assert.ok(site.plat.length && JSON.stringify(site.coll).length<1500);
catalog.meta=[site];
const restore=localLandmarkFiles(), localFetch=globalThis.fetch;
globalThis.fetch=async input=>{
  const path=input.url??input;
  return path==='data/landmarks-meta.json' ? Response.json(catalog) : localFetch(input);
};
const {createLandmarkManager}=await import('../src/landmarks/index.js');
let ground=()=>0, quality=.6, ready=false;
const heightAt=(x,z)=>ground(x,z), coll=new ChunkCollider();
const lm=createLandmarkManager({scene:new Scene(),coll,heightAt,hasTerrainAt:()=>ready,nearScale:()=>quality});
const e=lm.get(id);
const floor=(x,z,y,step)=>Math.max(heightAt(x,z),lm.platformAt(x,z,y,step));
const pos=(d,u,v)=>{
  const [a,b]=front(d,u,v), x=e.x+a,z=e.z+b;
  return new Vector3(x,floor(x,z),z);
};
const files=process.argv.slice(2);
const round=n=>+n.toFixed(4);
assert.ok(!files.length||files.length===2);
// The optional ground surveys include full polylines, including segments
// with both ends outside the square. Require a sidewalk start and space
// for the complete player cylinder along each route to the gate.
const streetStart=g=>g===A?40:g===B?31.4:30.1;
// block-yards caps circular exclusions at 60 m. Test the actual published
// pavement polygons, including the paths beyond the toes of all three ramps.
const paved=LANDMARK_LAWNS.filter(poly=>poly.some((x,i)=>i%2===0&&Math.hypot(x-e.x,poly[i+1]-e.z)<120));
const clear=(x,z)=>paved.some(poly=>inPoly(e.x+x,e.z+z,poly));
for(const outline of site.coll.slice(0,2)) {
  for(const [x,z] of outline.pts) assert.ok(clear(x,z),'parking under hall '+[x,z]);
}
for(const g of doors) {
  for(const u of [-g.width+.2,0,g.width-.2]) {
    for(let v=.2;v<streetStart(g)-.1;v+=.5) {
      assert.ok(clear(...front(g,u,v)),'parking on gate approach '+[g.name,u,v]);
    }
  }
}
// Neither the adjoining parking area nor the first hall belongs to this building.
assert.ok(!clear(70,45)&&!clear(122,0));
let edges=[], buildings=[], checked=new Set();
function sceneData(a) {
  checked.clear();
  const paths=[...a.roads.map(r=>[r.pts,r.w/2]),...a.houses.map(h=>[[...h.pts,h.pts[0]],0])];
  edges=paths.flatMap(([pts,w])=>pts.slice(1).map(([x,z],i)=>[...pts[i],x,z,w]))
    .filter(([x,z,X,Z,w])=>segD(e.x,e.z,x,z,X,Z)<118+w);
  buildings=a.houses.map(h=>h.pts.flat());
  for(const g of doors) {
    const p=pos(g,0,streetStart(g));
    const curb=Math.min(...edges.filter(row=>row[4]).map(([x,z,X,Z,w])=>segD(p.x,p.z,x,z,X,Z)-w));
    assert.ok(curb>.35&&curb<3,'sidewalk '+[g.name,curb]);
  }
}
function checkPath(g,start,end){
  if(!edges.length)return;
  const key=[g.name,...start,...end].join();
  if(checked.has(key))return;
  checked.add(key);
  const a=pos(g,...start),b=pos(g,...end);
  assert.ok(!buildings.some(pts=>inPoly(a.x,a.z,pts)));
  const n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.2));
  for(let j=0;j<=n;j++) {
    const x=a.x+(b.x-a.x)*j/n,z=a.z+(b.z-a.z)*j/n;
    // Every point is within .1 m of a sample.
    for(const [u,v,U,V,w] of edges)assert.ok(segD(x,z,u,v,U,V)-w>.45);
  }
}
async function grade(i) {
  ready=true;
  if(files.length) {
    const a=read(files[i]);
    assert.ok(a.id===id&&Math.hypot(e.x-a.x,e.z-a.z)<.01);
    edges=[];
    if(a.roads?.length&&a.houses?.length)sceneData(a);
    const axis=k=>[...new Set(a.points.map(p=>p[k]))].sort((j,k)=>j-k);
    const xs=axis(0),zs=axis(1),H=new Float32Array(xs.length*zs.length),C=new Uint8Array(H.length);
    for(const [x,z,h,cover] of a.points){
      const j=(x-xs[0])/10+xs.length*((z-zs[0])/10);
      H[j]=h; C[j]=cover;
    }
    ground=(x,z)=>sampleTri(H,xs.length,zs.length,xs[0],zs[0],10,x,z,C);
  }else{
    ground=(x,z)=>{
      const dz=z-e.z-32;
      return i ? 48.7 : 42.32-.013*dz-.014*Math.max(0,dz)-.002*(x-e.x-45);
    };
  }
  const [a,b,dy]=site.groundOffset, base=heightAt(e.x+a,e.z+b)-dy;
  for(let j=0;j<34;j++)lm.update(pos(A,0,9));
  await Promise.all([e.collP,e.nearPromise]);
  assert.ok(e.nearLoaded&&e.detailParts?.length===1,'single loaded primitive');
  assert.ok(Math.abs(e.y-base)<.001&&Math.abs(e.nearGroup.position.y-base)<.001);
  assert.equal(e.footprints.length,site.coll.length);
  for(const [j,t] of site.coll.entries()){
    const fp=e.footprints[j];
    assert.ok(Math.abs(fp.top-base-t.h)<.001);
    if(t.low!=null)assert.ok(Math.abs(fp.low-base-t.low)<.001);
  }
  console.log({detail:!i,centre:round(heightAt(e.x,e.z)),datum:round(base)});
}

const path='public/models/heroes/daejeon-convention-center-2.glb';
assert.equal('public/'+site.glb,path);
const raw=readFileSync(path);
const record=read('data/asset-watermark-registry.json').assets.find(row=>row.path===site.glb);
assert.equal(record?.bytes,raw.length,'register the rebuilt model');
for(const blind of [false,true]) assert.ok(verifyGlbBuffer(raw,{blind}).passed,'watermark');
const doc=await new NodeIO().registerExtensions([KHRMeshQuantization]).readBinary(raw);
const root=doc.getRoot(), [node]=root.listNodes(), [p]=node.getMesh().listPrimitives();
assert.equal(root.listNodes().length,1);
assert.equal(node.getMesh().listPrimitives().length,1);
const {standardCount,detailWithin,everyDevice}=node.getExtras(), I=p.getIndices().getArray();
assert.equal(record.tris,I.length/3);
assert.ok(standardCount>0&&standardCount<I.length&&standardCount%3===0&&detailWithin>=242&&detailWithin<=278&&everyDevice);
assert.ok(standardCount/3<=4268&&I.length/3<=4268+6000&&raw.length<600000);
const P=p.getAttribute('POSITION'), matrix=new Matrix4().fromArray(node.getWorldMatrix());
const V=Array.from({length:P.getCount()},(_,j)=>new Vector3(...P.getElement(j,[])).applyMatrix4(matrix));
assert.ok(V.every(v=>v.y>=-4.61)&&Math.abs(Math.max(...V.map(v=>v.y))-26.5)<.01);
const m=p.getMaterial(),uv=p.getAttribute('TEXCOORD_0'), lanes=new Set();
const atlas=PNG.sync.read(Buffer.from(m.getEmissiveTexture().getImage()));
assert.deepEqual([atlas.width,atlas.height],[256,128]);
for(let j=0;j<uv.getCount();j++)lanes.add(Math.floor(atlas.width*uv.getElement(j,[])[0]));
assert.ok(lanes.has(0)&&lanes.has(1)&&lanes.has(8));
const red=(i,y)=>atlas.data[4*(i+atlas.width*y)];
assert.ok(red(64,8)>red(64,94)*2&&red(232,48)>red(254,48)*2);
// Use the manager's draw ranges and material updates on the real GLB.
// The test helper replaces browser image decoding, not the Three.js mesh.
function checkPresentation(evict) {
  const [part]=e.detailParts;
  assert.ok(part.castShadow&&part.receiveShadow&&part.material.emissiveMap);
  assert.equal(part.geometry.index.count,I.length);
  const at=d=>lm.update(new Vector3(e.x+d,e.y+1.61,e.z));
  for(const k of [.6,1]){
    quality=k;
    for(const d of [detailWithin-1,detailWithin+1,detailWithin-1]){
      at(d);
      assert.equal(part.geometry.drawRange.count,d<detailWithin?Infinity:standardCount);
    }
  }
  quality=.6;
  for(const [id,intensity] of [['morning',0],['night',site.emissiveNight],['morning',0]]){
    lm.setTod({id});
    assert.equal(part.material.emissiveIntensity,intensity,id);
  }
  if(evict){
    at(4500);
    assert.ok(!e.nearLoaded);
  }
}
const hit=new Vector3();
function rays(d,u,v,h,direction) {
  const [x,z]=front(d,u,v), ray=new Ray(new Vector3(x,h,z),direction);
  let near=Infinity,far;
  for(let j=0;j<I.length;j+=3){
    if(j===standardCount)far=near;
    if(ray.intersectTriangle(V[I[j]],V[I[j+1]],V[I[j+2]],false,hit))near=Math.min(near,hit.distanceTo(ray.origin));
  }
  return [near,far];
}


const normal=g=>new Vector3(-g.tz,0,g.tx);
let walks=0,cameras=0,maxStep=0,error=0,headroom=Infinity,cover=-Infinity;
let sideStep=-Infinity, clearance=Infinity,edgeStep=-Infinity;
function shape(g){
  const r=g.run,w=g.width;
  const excess=(u,v)=>{
    const pt=pos(g,u,v);
    return e.y+gradeAt(g,u,v)-ground(pt.x,pt.z);
  };
  for(const u of centres(g))for(const t of [u-.47,u,u+.47]){
    const ray=rays(g,t,2,g.h+1.48,normal(g).negate());
    for(const d of ray)assert.ok(Math.abs(d-1.62)<.06,'glass '+[g.name,t,d]);
    cover=Math.max(cover,-excess(t,.45));
    for(const v of [.56,.87,1.01,1.67,3.55,r*.51,r-.1]){
      const y=gradeAt(g,t,v), p=pos(g,t,v);
      for(const person of [false,true])
        assert.ok(Math.abs(lm.platformAt(p.x,p.z,p.y,.3,person)-e.y-y)<.002,'slope '+[g.name,t,v]);
      for(const depth of rays(g,t,v,y+.83,new Vector3(0,-1,0)))error=Math.max(error,Math.abs(depth-.83));
      for(const depth of rays(g,t,v,y+.1,new Vector3(0,1,0)))headroom=Math.min(headroom,.1+depth);
    }
  }
  // Check both sides and the toe. The west wing of C runs directly
  // into the solid north wall until the outer corner of the hall.
  for(let j=0;j<=80;j++){
    const t=j/80;
    edgeStep=Math.max(edgeStep,excess((2*t-1)*w,r));
    for(const s of [-1,1]){
      const v=r-(r-g.flat)*t;
      if(g===C&&s===1){if(v>16.38)sideStep=Math.max(sideStep,excess(w,v));continue;}
      sideStep=Math.max(sideStep,excess(s*(w+g.wing*t),v),excess(s*(w+g.wing),t*g.flat));
    }
  }
  assert.ok(cover<-.025&&edgeStep<.02&&sideStep<.02&&error<.025&&headroom>2.8,
    'threshold '+[g.name,cover,edgeStep,sideStep,error,headroom]);
}
function follow(d,run,bike,route,door=false){
  for(let i=1;i<route.length;i++)checkPath(d,route[i-1],route[i]);
  const back=.53, a=pos(d,...route[0]), person=new Group(), keys=new Set(['KeyW']);
  for(const joint of ['la','ra','ll','rl'])person.userData[joint]=new Group();
  if(run)keys.add('ShiftLeft');
  const state={pos:a,vy:0,yaw:0,walkPhase:0,onGround:true,mode:'walk',camYaw:0,bike};
  const noop=()=>{};
  const {updateWalk}=createWalking([coll,state,{},{},keys,new Vector3()],
    [heightAt,floor,noop,()=>person,noop,noop,noop],{t:[],lsK:[]});
  for(const [x,z] of route.slice(1)){
    const goal=pos(d,x,z);
    let gap=Infinity;
    for(let j=0;j<660;j++){
      const dx=a.x-goal.x,dz=a.z-goal.z;
      gap=Math.hypot(dx,dz);
      if(gap<.024)break;
      state.camYaw=Math.atan2(dx,dz);
      const h=a.y;
      updateWalk(Math.min(.05,gap/(bike?10.5:run?5:1.4)));
      maxStep=Math.max(maxStep,Math.abs(h-a.y));
      assert.ok(state.onGround&&Math.abs(h-a.y)<.16,'drop '+[x,z,h,a.y]);
    }
    assert.ok(gap<.024,'blocked '+[run,bike,x,z,gap]);
    if(door&&z===.88){
      state.camYaw=Math.atan2(-d.tz,d.tx);
      for(let i=0;i<6;i++)updateWalk(.05);
      const [U,V]=local(d,a.x-e.x,a.z-e.z);
      assert.ok(Math.abs(V-back-.35)<.02&&Math.abs(U-x)<.035,'door '+[x,U,V]);
    }
  }
  walks++;
}

// Cast from the player's eyes towards the canopy and glass. The
// collision wall and the loaded GLB must agree in both detail ranges.
function camera(g,u,v,direction){
  const aim=pos(g,u,v);
  aim.y+=1.61;
  const lens=aim.clone().add(direction);
  createWalkCamera(coll)(lens,aim,1/60);
  const arm=lens.sub(aim), length=arm.length();
  for(const hit of rays(g,u,v,aim.y-e.y,arm.normalize()))
    clearance=Math.min(clearance,hit-length);
  assert.ok(clearance>.12,'lens '+[g.name,u,v,clearance]);
  cameras++;
  return length;
}
// At full contact the arm is at the 40 cm camera minimum, or shorter
// where a close doorway needs it (walk-camera.js since PR 2420).
// Test this separately from the normal 12 cm framing margin above.
let contactShots=0,contactGap=Infinity;
function contact(g,u,v){
  const aim=pos(g,u,v-.12);
  assert.ok(coll.push(aim,.35,aim.y+.5),'contact '+[g.name,u,v]);
  const [U,V]=local(g,aim.x-e.x,aim.z-e.z);
  assert.ok(Math.abs(V-v)<.012&&Math.abs(U-u)<.012,'contact point '+[g.name,u,v,U,V]);
  aim.y=floor(aim.x,aim.z)+1.61;
  for(const pitch of [0,.28]){
    const lens=aim.clone().addScaledVector(normal(g),-7*Math.cos(pitch));
    lens.y+=7*Math.sin(pitch);
    createWalkCamera(coll)(lens,aim,1/60);
    const arm=lens.sub(aim), length=arm.length();
    assert.ok(length>.1&&length<.401,'arm '+[g.name,u,v,pitch,length]);
    for(const hit of rays(g,U,V,aim.y-e.y,arm.normalize())){
      contactGap=Math.min(contactGap,hit-length);
      assert.ok(hit>length+.03,'touch '+[g.name,u,v,pitch,hit]);
    }
    contactShots++;
  }
}
function checkSight(g){
  for(const u of centres(g)){
    for(const offset of [-.47,0,.47])for(const pitch of [.12,.32,.55,.8]){
      const direction=normal(g).multiplyScalar(-7*Math.cos(pitch));
      direction.y=7*Math.sin(pitch);
      const length=camera(g,u+offset,1.92,direction);
      assert.ok(length>.91&&length<2.69,'glass '+[g.name,u,length]);
    }
    contact(g,u,.89);
    const length=camera(g,u,.91,new Vector3(0,7,0));
    assert.ok(Math.abs(length-1.19)<.012,'header '+length);
  }
  assert.ok(camera(g,0,1.15,normal(g).multiplyScalar(7))>6.99,'outward boom');
  const v=postDepth(g);
  const above=camera(g,0,v-.76,new Vector3(0,7,0));
  assert.ok(above>2&&above<5,'porch '+[g.name,above]);
  for(const u of g.posts){
    const a=pos(g,u,v);
    assert.ok(coll.push(a,.35,a.y+.5),'post '+[g.name,u]);
    for(const gap of [-.71,.71]){
      const b=pos(g,u+gap,v);
      assert.ok(!coll.push(b,.35,b.y+.5),'bypass '+[g.name,u,gap]);
    }
    for(const dot of rays(g,u,v+2.38,g.h+1.62,normal(g).negate()))
      assert.ok(Math.abs(dot-2.214)<.012,'packed post face '+[g.name,dot]);
    contact(g,u,v+.61);
    const d=camera(g,u,v+2.38,normal(g).multiplyScalar(-7));
    assert.ok(d>2&&d<2.32,'column '+[g.name,u,d]);
  }
}
function circuit(){
  // Pass west of the separate car-park mouth on the east side. Continue
  // past the corner, approach B along the river and retrace the route.
  const world=[front(C,0,1.52),[37,-59],[53,-58],[64,-30],[65,12],[52,17],
    front(A,0,1.5),[51,17],[51,30],[53,41],[57,57],[57,82],[47,91],[35,92],front(B,0,1.52)];
  const route=world.map(p=>local(A,...p));
  for(const [run,bike] of [[false,false],[true,false],[true,true]])
    follow(A,run,bike,route.concat(route.slice(0,-1).reverse()));
}
try {
  // No tile yet. A zero from the provisional sampler must not win.
  for(let j=0;j<32;j++)lm.update(new Vector3(e.x,e.demY,e.z));
  await Promise.all([e.collP,e.nearPromise]);
  assert.ok(e.footprints.length===16&&!e.collF);
  assert.ok(e.nearLoaded&&Math.abs(e.y-e.demY)<.001&&Math.abs(e.nearGroup.position.y-e.demY)<.001);
  let first;
  for(const [visit,i] of [1,0,1].entries()){
    await grade(i);
    if(!visit)first=e.detailParts[0];
    else assert.equal(first===e.detailParts[0],visit===1);
    circuit();
    for(const g of doors){
      shape(g);
      checkSight(g);
      const v=streetStart(g);
      for(const u of centres(g))for(const delta of [-.47,0,.47]){
        const x=u+delta;
        for(const [run,bike] of [[false,false],[true,false],[true,true]])
          follow(g,run,bike,[[0,v],[0,7.12],[x,7.12],[x,.88],[x,7.12],[0,7.12],[0,v]],true);
      }
    }
    checkPresentation(visit===1);
  }
} finally {
  lm.dispose();
  restore();
}
console.log({walks,cameras,sideStep:round(sideStep),clearance:round(clearance),maxStep:round(maxStep),edgeStep:round(edgeStep),cover:round(cover),
  contactShots,contactGap:round(contactGap),error:round(error),headroom:round(headroom),near:I.length/3,far:standardCount/3,bytes:raw.length});
