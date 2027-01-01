import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Box3, Matrix4, Group, Ray, Raycaster, Vector3 } from 'three';
import { validateBytes } from 'gltf-validator';
import { checkGlbStats, inspectGlb } from '../public/contribute/asset-checks.mjs';
import { maruSite } from '../scripts/gen-seoul-maru.mjs';
import { heightAt } from '../scripts/bake-props.mjs';
import { glowAmount, prepareGlow } from '../src/landmarks/glow.js';
import { segProj } from '../src/streamer.js';
import { createWalking } from '../src/walking.js';
import { createWalkCamera } from '../public/structs/walk-camera.js';
import { placeRoofLife } from '../src/roof-life.js';
import { gridIndex, run } from '../src/street-props.js';
import { wallFaces, faceWindows, CELL, FACE } from '../public/props-ext/facade-relief.js';
import { landmarkBlock, loadLandmarks } from './helpers/landmark-block.mjs';
import { landmarkMeshes } from './helpers/landmark-meshes.mjs';

const id='seoul-maru', {x,z,dem,p}=maruSite();
const neighbours=['church-anglican','council-hall','seoul-plaza-north','seoul-plaza','city-hall','palace-deoksugung'];
const {world,walls,coll,roads,manifest,wall,det}=await landmarkBlock(-1,-1);
const {models,lm}=await loadLandmarks(coll,e=>e.id===id||neighbours.includes(e.id),heightAt);
const m=models.meta.find(t=>t.id===id), entry=lm.get(id);
const file=readFileSync('public/'+m.glb), stats=inspectGlb(file);
const {issues}=await validateBytes(file);
const mesh=await landmarkMeshes(m);
const floorAt=(a,b,y,h)=>Math.max(heightAt(a,b),lm.platformAt(a,b,y,h),coll.surfaceAt(a,b,y,h));
const paving=(a,b)=>floorAt(a,b,heightAt(a,b),.35);
// The plaza model extends far beyond its anchor. Inspect every compressed
// triangle if its whole-model bounds cannot prove at least 5 metres.
const bounds=new Box3(new Vector3(...stats.min),new Vector3(...stats.max)).translate(new Vector3(x,dem,z));
const gap=(a,b)=>Math.hypot(...['x','z'].map(k=>Math.max(a.min[k]-b.max[k],b.min[k]-a.max[k],0)));
const clearance={};
for(const k of neighbours) {
  const meta=models.meta.find(t=>t.id===k), e=lm.get(k);
  const offset=new Vector3(e.x,e.y,e.z);
  const {min,max}=inspectGlb(readFileSync('public/'+meta.glb));
  const transform=new Matrix4().makeRotationY(meta.ry||0).scale(new Vector3().setScalar(meta.scale||1)).setPosition(offset);
  const full=new Box3(new Vector3(...min),new Vector3(...max)).applyMatrix4(transform);
  let nearest=gap(bounds,full);
  if(nearest<5) {
    nearest=Infinity;
    const tri=new Box3(),v=new Vector3();
    for(const o of await landmarkMeshes({...meta,id:meta.glb.split('/').at(-1).slice(0,-4)})) {
      const {attributes,index}=o.geometry;
      for(let i=0;i<index.count;i+=3) {
        tri.makeEmpty();
        for(let j=0;j<3;j++)
          tri.expandByPoint(v.fromBufferAttribute(attributes.position,index.getX(i+j)).applyMatrix4(o.matrixWorld).add(offset));
        nearest=Math.min(nearest,gap(bounds,tri));
      }
    }
  }
  clearance[k]=Math.floor(100*nearest)/100;
  assert.ok(nearest>5,'landmark '+[k,nearest]);
}
const noop=()=>{},deck=44.315;
const host=walls.find(w=>w.pts?.[0]===p[0][0] && w.pts[1]===p[0][1]);
assert.deepEqual(Array.from(host.pts),p.flat());
assert.ok(!host.open && !host.sg && deck-host.top>.075 && deck-host.top<.12);
assert.equal(models.meta.filter(v=>v.name===m.name).length,1);
assert.equal(m.name,'서울도시건축전시관');
assert.equal(m.gu,'중구');
assert.ok(m.inline && m.approxDims && m.approxFacade && m.keepShopFronts && m.walkSlope && m.walkableRoof);
assert.equal(JSON.parse(readFileSync('public/i18n/en.json'))[m.name],'Seoul Hall of Urbanism & Architecture');
assert.ok(!world.heroLandmarks.some(v=>v.id===id || v.name===m.name));
assert.ok(m.viewColl.every(i=>coll.viewWalls.includes(entry.footprints[i])));
assert.ok(entry.viewWalls.length && entry.viewWalls.every(w=>coll.viewWalls.includes(w)));
const arch=readFileSync('public/data/arch-inst/-1_-1.bin');
for(let i=48;i<arch.length;i+=28)assert.notEqual(arch.readUInt16LE(i+26),172,'second facade on the hall');
const bAt=gridIndex(walls.filter(b=>b.pts),b=>[b.x0-.4,b.z0-.4,b.x1+.4,b.z1+.4]);
assert.equal(placeRoofLife({coll:[host],bAt,H:heightAt,kr:false}).length,0,'equipment over the public deck');
const {origin}=manifest;
for(const v of world.heroLandmarks)
  assert.ok(Math.hypot((v.lon-origin.lon)*origin.kx-x,(origin.lat-v.lat)*origin.kz-z)>20,'duplicate anchor '+v.id);
assert.ok(Math.hypot(entry.x-x,entry.z-z,entry.y-dem)<.002);
assert.equal(entry.footprints.length,m.coll.length);
assert.ok(m.plat.every(v=>v.pts.every(([a,b])=>Math.hypot(a,b)<m.r)));
assert.equal(issues.numErrors+issues.numWarnings,0);
// The source has to work in the asset intake viewer as well as in the game.
assert.deepEqual(checkGlbStats(stats,'landmark',m.glb).errors,[]);
assert.ok(stats.bytes<239000 && stats.tris<9000);
assert.equal(stats.drawCalls,2);
assert.deepEqual(stats.textures.map(t=>[t.w,t.h]),[[512,256]]);
assert.equal(mesh.length,2);
const opaque=mesh.find(o=>!o.material.transparent),clear=mesh.find(o=>o.material.transparent);
assert.equal(opaque.material.map.source,opaque.material.emissiveMap.source);
const glow=opaque.material.emissiveMap;
assert.equal(glow.channel,opaque.material.map.channel);
assert.ok(Math.abs(glow.offset.x-.5)<1/65535 && glow.offset.y===0,'sample the night half of the atlas');
assert.ok(prepareGlow(opaque.material,m,false));
assert.equal(opaque.material._em,m.emissiveNight);
assert.deepEqual(['day','sunset','night'].map(phase=>glowAmount(m,phase)),[0,.55,1]);
assert.ok(clear.material.opacity<.26 && clear.material.opacity>.13);

// The exhibition hall fits in a single map tile. No other live wall or baked item
// should be hidden by the hall, the porch, or the folded approach.
const shape=(l,n,r,s)=>new Box3(new Vector3(l,38,n),new Vector3(r,49,s));
const mass=[shape(-126.16,-66.93,-99.94,-21.75),shape(-134.08,-68.58,-126.14,-50.98),shape(-136.55,-67.54,-134.03,-65.99)];
const nearWalls=walls.filter(w=>w!==host&&w.pts&&w.x0<-95&&w.x1>-142&&w.z0<-18&&w.z1>-73);
let separation=Infinity;
for(const w of nearWalls)
  for(const part of mass)separation=Math.min(separation,gap(part,shape(w.x0,w.z0,w.x1,w.z1)));
assert.ok(nearWalls.length && separation>.42,'retained wall distance '+separation);
for(const [,a,,b] of JSON.parse(readFileSync('public/chunks/bake_-1_-1.json')))
  assert.ok(mass.every(part=>gap(part,shape(a,b,a,b))>1),'existing prop at '+[a,b]);

// A road of class 7 ends at the door. Its narrow walk and the parallel
// cycle path are independent of the three motor roads around the parcel.
const lanes=[];
for(const road of roads) {
  if(road.c===7)continue;
  const P=road.pts;
  for(let i=2;i<P.length;i+=2) {
    const seg=[P[i-2],P[i-1],P[i],P[i+1]];
    if(Math.max(seg[0],seg[2])>=-150 && Math.min(seg[0],seg[2])<=-70 &&
       Math.max(seg[1],seg[3])>=-85 && Math.min(seg[1],seg[3])<=-10)lanes.push([...seg,road.w/2]);
  }
}
assert.ok(lanes.length>=4);
function laneGap(x,z) {
  let d=Infinity;
  for(const [a,b,u,v,w] of lanes)d=Math.min(d,Math.sqrt(segProj(x,z,a,b,u,v)[3])-w);
  return d;
}
let laneDistance=Infinity;
for(const fp of [...entry.footprints,...m.plat.map(v=>({pts:v.pts.flatMap(([a,b])=>[a+x,b+z])}))]) {
  const P=fp.pts;
  for(let i=0,j=P.length-2;i<P.length;j=i,i+=2) {
    const count=Math.ceil(Math.hypot(P[i]-P[j],P[i+1]-P[j+1])/.125);
    for(let k=0;k<count;k++) {
      const a=P[j]+k/count*(P[i]-P[j]),b=P[j+1]+k/count*(P[i+1]-P[j+1]);
      laneDistance=Math.min(laneDistance,laneGap(a,b));
    }
  }
}
assert.ok(laneDistance>.18,'motor edge distance '+laneDistance);

// Register the actual decoded triangles once by plan cell. The vertical
// check sees worn nosings, planted beds, the clear balustrade and lights.
const opaqueFaces=new Set(), bins=new Map(), down=new Vector3(0,-1,0),ray=new Ray(new Vector3(),down);
const key=(u,v)=>Math.floor(u)*256+Math.floor(v);
const offset=new Vector3(x,dem,z);
let geometryBytes=0;
for(const obj of mesh) {
  const {attributes,index}=obj.geometry,a=attributes.position;
  geometryBytes+=index.array.byteLength+Object.values(attributes).reduce((sum,t)=>sum+t.array.byteLength,0);
  const points=Array.from({length:a.count},(_,i)=>new Vector3().fromBufferAttribute(a,i).applyMatrix4(obj.matrixWorld).add(offset));
  for(let i=0;i<index.count;i+=3) {
    const tri=[points[index.getX(i)],points[index.getX(i+1)],points[index.getX(i+2)]];
    if(!obj.material.transparent)opaqueFaces.add(tri);
    const {min,max}=new Box3().setFromPoints(tri);
    for(let a=Math.floor(min.x);a<=max.x;a++)for(let b=Math.floor(min.z);b<=max.z;b++) {
      const k=key(a,b);
      if(!bins.has(k))bins.set(k,[]);
      bins.get(k).push(tri);
    }
  }
}
assert.ok(geometryBytes<520000);
function surface(u,v,eye=49) {
  ray.origin.set(u,eye,v);
  const hit=new Vector3();
  let best=-Infinity;
  for(const [a,b,c] of bins.get(key(u,v))??[])
    if(ray.intersectTriangle(a,b,c,true,hit))best=Math.max(best,hit.y);
  return best;
}
let samples=0,mismatch=0;
function contact(u,v) {
  const y=surface(u,v),foot=Math.max(lm.platformAt(u,v),coll.roofAt(u,v,Infinity));
  assert.ok(Math.abs(y-foot)<.028,'contact '+[u,v,foot,y]);
  samples++;mismatch=Math.max(mismatch,Math.abs(y-foot));
}
for(let u=-125.41;u<-100.61;u+=.888)for(let v=-66.17;v<-22.38;v+=.956) {
  if(u>-116.86&&u<-113.21&&v>-59.98&&v<-56.34)continue;
  contact(u,v);
}
for(let i=0;i<14;i++)for(const t of [.04,.19,.34])for(const v of [-56.01,-53.86,-51.64])
  contact(-131.4+i*.375+t,v);
for(const u of [-133.42,-132.7,-132.01])for(let v=-66.74;v<-51.25;v+=.134)contact(u,v);
for(const u of [-116.55,-115.43,-113.58])contact(u,-57.51);
for(const v of [-67.21,-66.8,-66.37])for(let u=-136.515;u<-134.04;u+=.117)contact(u,v);

// A low slab need not stop the player's feet to cut through their head.
// Check both shoulders under the west cantilever with the decoded model.
let headroom=Infinity;
const upRay=new Ray(new Vector3(),new Vector3(0,1,0)),hit=new Vector3();
for(let v=-46.76;v<-33.06;v+=.14)for(const u of [-126.105,-125.94,-125.82]) {
  const y=paving(u,v);
  upRay.origin.set(u,y+.1,v);
  for(const tri of bins.get(key(u,v))??[])if(upRay.intersectTriangle(...tri,false,hit))headroom=Math.min(headroom,hit.y-y);
}
assert.ok(headroom>2.06&&headroom<2.17,'west eave '+headroom);

// The relief renderer can add separate window sills after the landmark
// arrives. Sample the actual projected ledges, including the one crossing
// the main doors. A transparent sheet alone must not pass this check.
const relief=run(wallFaces(wall,det)),probe=new Ray();
let sills=0,sillCover=Infinity;
for(let i=0;i<relief.length;i+=FACE) {
  const [a,b,c,d]=relief.subarray(i,i+4);
  if(!p.some(([u,v])=>u===a&&v===b)||!p.some(([u,v])=>u===c&&v===d))continue;
  for(let u=Math.floor(Math.min(a,c)/CELL);u<=Math.floor(Math.max(a,c)/CELL);u++)
    for(let v=Math.floor(Math.min(b,d)/CELL);v<=Math.floor(Math.max(b,d)/CELL);v++)
      faceWindows(relief,i,u*CELL,v*CELL,(x,z,dx,dz,y,...attrs)=>{
        const depth=attrs[10]; // iTint.w
        if(depth<=.03)return;
        sills++;
        probe.direction.set(-dz,0,dx).normalize();
        for(const t of [.01,.23,.5,.77,.99]) {
          probe.origin.set(x+t*dx,y-.022,z+t*dz).addScaledVector(probe.direction,depth);
          const {x:X,z:Z}=probe.origin;
          let gap=Infinity;
          for(let a=Math.floor(X-.72);a<=X+.72;a++)for(let b=Math.floor(Z-.72);b<=Z+.72;b++)
            for(const tri of bins.get(key(a,b))??[])if(opaqueFaces.has(tri)&&probe.intersectTriangle(...tri,false,hit))
              gap=Math.min(gap,probe.origin.distanceTo(hit));
          assert.ok(gap>.004&&gap<.58,'generic relief on the hall '+[X,Z,gap]);
          sillCover=Math.min(sillCover,gap);
        }
      });
}
assert.ok(sills>=40,'review the underlying facade');

// Walk between the porch columns. Approach the centre of each glass door
// from the public sidewalk and verify the eye line and the headroom.
let doors=0;
for(const [u,v,a,b] of [[-91.25,-35.50,-101.71,-38.33],[-91.4,-59.43,-101.92,-59.96]]) {
  assert.equal(coll.kindAt(u,v),2);
  for(const side of [-.335,0,.335])for(let i=0;i<=24;i++) {
    const x=u+(a-u)*i/24,z=v+(b-v)*i/24+side,y=paving(x,z);
    const q=new Vector3(x,y,z);
    coll.push(q,.35,y+.5);
    assert.ok(q.distanceTo(new Vector3(x,y,z))<.001&&laneGap(x,z)>.6,'door '+[x,z]);
    const hit=surface(x,z,y+2.07);
    assert.ok(hit<y+.05,'obstruction '+[x,z,hit]);
    doors++;
  }
  const cast=new Raycaster(new Vector3(u-x,paving(u,v)+1.62-dem,v-z),
    new Vector3(a-u,0,b-v).normalize(),0,Math.hypot(a-u,b-v));
  assert.equal(cast.intersectObjects(mesh,false).length,0);
}

// Check the third-person boom against the compressed opaque geometry.
// Glass panels are intentionally visible through both sides.
let distance=0,frames=0,change=0,views=0,airGap=0,cycleDrop=0;
const sight=new Ray(),eye=new Vector3(),target=new Vector3();
function view(pos,yaw,dt,fit,check,d,pitch) {
  target.copy(pos);target.y+=1.6;
  eye.set(pos.x+d*Math.sin(yaw)*Math.cos(pitch),target.y+d*Math.sin(pitch),pos.z+d*Math.cos(yaw)*Math.cos(pitch));
  eye.y=Math.max(eye.y,floorAt(eye.x,eye.z,pos.y,1.5)+.8);
  fit(eye,target,dt);
  if(!check)return;
  views++;
  sight.origin.copy(target);sight.direction.copy(eye).sub(target);
  const reach=sight.direction.length();
  sight.direction.normalize();
  for(let i=Math.floor(Math.min(eye.x,target.x));i<=Math.max(eye.x,target.x);i++)
    for(let j=Math.floor(Math.min(eye.z,target.z));j<=Math.max(eye.z,target.z);j++)
      for(const tri of bins.get(key(i,j))??[])if(opaqueFaces.has(tri)&&sight.intersectTriangle(...tri,false,hit))
        assert.ok(target.distanceTo(hit)>reach-.012,'blocked walking view '+hit.toArray());
}
function walk(points,hz,run,watch=false) {
  const [u,v]=points[0],pos=new Vector3(u,paving(u,v),v);
  const state={pos,onGround:true,vy:0,yaw:0,walkPhase:0};
  const person=new Group();
  for(const limb of ['la','ra','ll','rl']) person.userData[limb]=new Group();
  let cycleTicks=0;
  const close=watch?createWalkCamera(coll):null, normal=watch?createWalkCamera(coll):null;
  const keys=new Set(['KeyW']);
  if(run)keys.add('ShiftLeft');
  const {updateWalk}=createWalking([coll,state,{},{},keys,new Vector3()],
    [heightAt,floorAt,noop,()=>person,noop,noop,noop],{t:[],lsK:[]});
  for(const [a,b,end] of [...points.slice(1),...points.slice(0,-1).reverse()]) {
    let n=0;
    const remaining=()=>Math.hypot(pos.x-a,pos.z-b);
    while(remaining()>.0001) {
      const {x,y,z}=pos;
      state.camYaw=Math.atan2(x-a,z-b);
      const dt=Math.min(1/hz,remaining()/(run?5:1.4));
      updateWalk(dt);
      if(watch) {
        const ground=floorAt(pos.x,pos.z,pos.y,.35), residual=pos.y-ground;
        // At the north door the existing cycleway ends 65 mm above bare
        // terrain. Descent from it takes a few ticks at 60 Hz. Separate
        // that road edge from contact with the hall and its stair.
        if(Math.abs(y-heightAt(x,z)-.065)<.002 && coll.kindAt(x,z,true,y)===1 &&
            ground===heightAt(pos.x,pos.z) && !coll.kindAt(pos.x,pos.z,true,pos.y))cycleTicks=4;
        if(cycleTicks>0 && residual>0 && ground===heightAt(pos.x,pos.z)) {
          cycleDrop=Math.max(cycleDrop,residual);
          cycleTicks--;
        } else {
          cycleTicks=0;
          airGap=Math.max(airGap,residual);
        }
        assert.ok(!coll.inTrafficLane(pos.x,pos.z,pos.y),'carriageway '+pos.toArray());
        view(pos,state.camYaw,dt,close,n%4===0,3.4,.053);
        view(pos,state.camYaw,dt,normal,n%4===0,7,.28);
      }
      const dh=Math.abs(pos.y-y);
      assert.ok(++n<hz*24&&dh<.19&&state.onGround,'walk '+[a,b,n,x,y,z,dh,state.onGround]);
      frames++;distance+=Math.hypot(pos.x-x,pos.z-z);change=Math.max(change,dh);
    }
    assert.ok(Math.abs(pos.y-(end??paving(a,b)))<.014,'landing '+[a,b,pos.y,end]);
  }
}
const steps=[[-132.7,-68.25],[-132.7,-53.86,42.15],[-123.6,-53.86,deck],[-103.7,-53.86,deck],
  [-103.7,-61.3,deck],[-119.14,-61.3,deck],[-119.14,-53.86,deck]];
for(const [hz,run] of [[60,false],[20,true]]) {
  assert.equal(coll.kindAt(...steps[0]),2);
  walk(steps,hz,run);
  for(const [lane,edge] of [[-133.31,-55.96],[-132.14,-51.81]]) {
    const start=-68.25+(lane+132.7)*.76;
    assert.equal(coll.kindAt(lane,start),2);
    walk([[lane,start],[lane,edge,42.15],[-123.37,edge,deck]],hz,run);
  }
  walk([[-91.25,-35.5],[-92.37,-36.64],[-101.71,-38.33]],hz,run);
  walk([[-91.4,-59.43],[-101.92,-59.96]],hz,run,!run);
}
// The existing carriageway runs close against the north wall. Reach
// the stairs around the south instead, passing between the west eave and
// the retained cafe. Turn into the side bevel and come back the same way.
walk([[-91.25,-35.5],[-92.37,-36.64],[-101.71,-38.33],[-98.02,-37.7],[-98.02,-20.48],
  [-126.1,-20.48],[-126.1,-48.8],[-136.88,-48.8],[-136.88,-66.8],[-132.7,-66.8],
  ...steps.slice(1,4)],20,false,true);
assert.ok(cycleDrop<=.065,'existing cycleway edge '+cycleDrop);
assert.ok(views>2650&&airGap<.03,'route contact '+airGap);
console.log('Seoul Maru', {distance,frames,change,geometryBytes,samples,mismatch,separation,laneDistance,clearance,doors,headroom,views,airGap,cycleDrop,sills,sillCover});
