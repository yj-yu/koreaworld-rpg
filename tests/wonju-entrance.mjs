// Wonju: test the same public rail controller and packed station together.
// No browser, GPU, timetable edits, replacement trigger or network requests.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from 'three';
import { WORLD_STATIC } from '../scripts/lib/world-static.mjs';
import { ChunkCollider, sampleTri } from '../src/streamer.js';
import { createWalking } from '../src/walking.js';
import { createWalkCamera } from '../public/structs/walk-camera.js';
import { railNetwork } from '../public/metro/intercity.js';
import { railEntrances } from '../public/metro/rail-entry.js';
import { railDoors, railRoom } from '../public/metro/rail-hubs.js';
import { entrancePoint } from '../public/metro/metro-path.js';
import { shift } from '../public/metro/metro-rail.js';
import { readSurfaces } from './lib/packed-surfaces.mjs';

const id='station-city-wonju', read=p=>JSON.parse(readFileSync('public/'+p+'.json'));
const {origin}=read('chunks/manifest');
const hero=WORLD_STATIC.heroLandmarks.filter(h=>h.id===id);
assert.equal(hero.length,1);
assert.deepEqual([hero[0].lat,hero[0].lon],[37.315965,127.921932]);
assert.ok(!read("props-ext/station-halls").s.some(r=>r[0]==="원주"),"duplicate station");
const catalog=read('data/landmarks-meta');
catalog.meta=catalog.meta.filter(e=>e.id===id);
assert.equal(catalog.meta.length,1);
const m=catalog.meta[0], boxes=m.coll ?? read('data/lm-coll/'+id);
assert.ok(m.ry===0 && boxes.length>=77 && m.plat.length>=5);
delete m.coll;
m.collF=1;
globalThis.fetch=async url=>{
  if(url==='data/landmarks-meta.json')return Response.json(catalog);
  assert.equal(url,'data/lm-coll/'+id+'.json');
  return Response.json(boxes);
};
const noop=()=>{},words=[];
const ctx=new Proxy({
  fillText:s=>words.push(s), measureText:s=>({width:String(s).length*31}),
  createLinearGradient:()=>({addColorStop:noop}),
},{get:(v,p)=>v[p]??noop});
const element=()=>({getContext:()=>ctx,addEventListener:noop,append:noop,appendChild:noop,
  style:{},dataset:{},remove:noop,blur:noop,classList:{add:noop,remove:noop,contains:()=>false}});
globalThis.document={createElement:element,body:element()};
const {createLandmarkManager}=await import('../src/landmarks/index.js');

// Two independent slopes. Also accept local untracked game samples for QA.
// The no-tile datum and late detailed tile differ by more than 14 metres.
import fs from 'node:fs';
const x0=83230,z0=27740,nx=14,nz=15;
const [overview,detail]=[true,false].map((dry,i)=>{
  const data=process.argv[2+i];
  const rows=data && new Map(JSON.parse(fs.readFileSync(data)).points.map(([x,z,h])=>[x+','+z,h]));
  return Float32Array.from({length:nx*nz},(_,j)=>{
    const x=x0+j%nx*10,z=z0+Math.floor(j/nx)*10;
    if(rows)return rows.get(x+','+z);
    return dry?147.172+(x-83287.22718)*.010+(z-27813.25825)*.003
      :133.03744+(x-83287.22718)*.009+(z-27813.25825)*.013+Math.max(0,z-27830)*.049;
  });
});
let live=false, grid=overview;
const cover=new Uint8Array(detail.length);
const heightAt=(x,z)=>sampleTri(grid,nx,nz,x0,z0,10,x,z,cover);
const scene=new T.Scene(),coll=new ChunkCollider();
const lm=createLandmarkManager({scene,origin,heightAt,coll,hasTerrainAt:()=>live});
const e=lm.get(id),c=Math.cos(e.ry),s=Math.sin(e.ry);
const point=(u,v,y=0)=>new T.Vector3(e.x+c*u+s*v,e.y+y,e.z-s*u+c*v);
const toLocal=p=>[(p.x-e.x)*c-(p.z-e.z)*s,(p.x-e.x)*s+(p.z-e.z)*c];
const floor=(x,z,y,step)=>Math.max(heightAt(x,z),lm.platformAt(x,z,y,step));
const actor=new T.Group(),ray=await readSurfaces(id);
for(const joint of ['la','ra','ll','rl'])actor.userData[joint]=new T.Group();
e.nearPromise=Promise.resolve();
await lm.ensureNear(e,true);
assert.equal(e.collF,3);
assert.ok(m.viewColl.every(i=>coll.viewWalls.includes(e.footprints[i])));

const rail=railNetwork(origin), station=rail.stations.find(s=>s.name==='원주');
assert.equal(station.id,'rail-35');
assert.deepEqual(station.hub.plan.doors,[0,6.4]);
assert.equal(station.hub.plan.vestibule,20.6);
assert.deepEqual([station.hub.plan.width,station.hub.plan.depth],[38,19]);
const doors=()=>railDoors({s:station,x:station.exitX,z:station.exitZ,
  yaw:station.exitYaw,scale:1,y:station.y});
const groups=[];
const batch=rows=>{groups.push(rows);return new T.BufferGeometry();};
const portals=railEntrances(T,scene,batch,rail.stations,{collider:coll},floor,[]);
const objects=name=>{const a=[];scene.traverse(o=>{if(o.name===name)a.push(o);});return a;};
let walks=0,cameras=0,worst=0;
function walk(exit,offset,mode,fps){
  const start=shift(exit,offset,-14);
  const pos=new T.Vector3(start.x,floor(start.x,start.z),start.z);
  const st={pos,camYaw:exit.yaw+Math.PI,yaw:exit.yaw,walkPhase:0,onGround:true,
    vy:0,mode:'walk',bike:mode==='bike'};
  const keys=new Set(['KeyW']);
  if(mode!=='walk')keys.add('ShiftLeft');
  const {updateWalk}=createWalking([coll,st,{},{},keys,new T.Vector3()],
    [heightAt,floor,noop,()=>actor,noop,noop,noop],{t:[],lsK:[]});
  for(const back of [false,true]){
    st.camYaw=exit.yaw+(back?0:Math.PI);
    let crossed=false;
    for(let frame=0;frame<fps*9;frame++){
      const y=pos.y;
      updateWalk(1/fps);
      const p=entrancePoint(exit,pos);
      const delta=Math.abs(pos.y-y);
      worst=Math.max(worst,delta);
      assert.ok(st.onGround && delta<.181 && Math.abs(p.x-offset)<.02,
        JSON.stringify({mode,fps,back,p,delta,offset,bay:exit.number}));
      if(back?p.z<=-11:p.z>=0 && p.z<=.95 && Math.abs(p.x)<1.33){
        crossed=true;
        break;
      }
    }
    assert.ok(crossed,'automatic entrance '+[exit.number,mode,fps,offset,back]);
    walks++;
  }
}

function sight(u,v,y){
  for(const angle of [-.20,0,.20])for(const pitch of [.04,.24,.46,.71]){
    const a=Math.sin(angle),b=Math.cos(angle),x=u+1.5*a,z=v+1.5*b;
    const foot=point(x,z,y),head=foot.clone();
    head.y+=1.6;
    assert.ok(!coll.push(foot,.35,foot.y+.5),'blocked camera start');
    const d=7*Math.cos(pitch);
    const eye=point(x-d*a,z-d*b,y+1.6+7*Math.sin(pitch));
    createWalkCamera(coll)(eye,head,1/30);
    const r=eye.distanceTo(head);
    const vec=eye.clone().sub(head).normalize().applyAxisAngle(new T.Vector3(0,1,0),-e.ry);
    const gap=Math.min(...[false,true].map(low=>ray(x,y+1.6,z,vec.x,vec.y,vec.z,low)-r));
    assert.ok(r>.32 && r<2.7 && toLocal(eye)[1]>16.115 && gap>.09,
      'door glass '+[u,v,pitch,angle,r,toLocal(eye)[1],gap]);
    cameras++;
  }
}

let visit=0;
for(const coarse of [true,true,false,true,false]){
  grid=coarse?overview:detail;
  lm.update(e,null,0,true);
  live=true;
  assert.ok(Math.abs(e.y-(coarse?147.172:133.03744))<.003,'entrance datum '+e.y);
  const meet=point(-2.86,26.5);
  meet.y=floor(meet.x,meet.z);
  assert.ok(!coll.push(meet,.35,meet.y+.5));
  assert.equal(portals.update(meet),station);
  assert.equal(objects('rail-entrance').length,1);
  assert.equal(objects('metro-sign-rail-name').length,0,'second building or station name');
  assert.equal(objects('metro-sign-rail-entry').length,2);
  assert.ok(words.filter(w=>w==='타는 곳').length>=2);
  assert.equal(objects('rail-sliding-door').length,4);
  assert.ok(groups.flat().every(([w,h,d,x,y])=>y+h/2<4.31),'generic upper facade');
  visit++;
  // End-post bases belong to the rail renderer. The same collision
  // footprint must protect the sleeve and the frame on either side.
  const moor=point(-2.86,19.8);
  assert.ok(!coll.push(moor,.35,floor(moor.x,moor.z)+.5));
  for(const k of [-1,1]){
    const column=shift(doors()[0],k*(station.hub.plan.vestibule/2-.33),-3.96);
    assert.ok(coll.hits(column,.10),'floating vestibule post');
    const bypass=shift(doors()[0],k*(station.hub.plan.vestibule/2-.33),-5.05);
    assert.ok(!coll.hits(bypass,.35),'no route around vestibule');
  }
  // Use the fixed glass drawn by the rail renderer. The walk triggers
  // at either door must not leave a third way through a sidelight.
  const panes=groups.flat().filter(([w,h,d])=>h===3.04 && d===.046);
  for(const u of [-11.4,-6.06,0,3]){
    const glass=panes.find(([w,,,x])=>Math.abs(-2.86-u-x)<w/2+.001);
    assert.ok(glass,'missing sidelight at '+u);
    const v=16.4-glass[5],pos=point(u,19.5),keys=new Set(['KeyW']);
    pos.y=floor(pos.x,pos.z);
    const st={pos,camYaw:0,yaw:Math.PI,walkPhase:0,onGround:true,vy:0,mode:'walk'};
    const {updateWalk}=createWalking([coll,st,{},{},keys,new T.Vector3()],
      [heightAt,floor,noop,()=>actor,noop,noop,noop],{t:[],lsK:[]});
    for(let i=0;i<95;i++)updateWalk(.05);
    const [x,z]=toLocal(pos);
    assert.ok(Math.abs(x-u)<.02 && z>=v+.29 && z<v+.55,'fixed glass '+[u,v,z]);
  }
  const exits=doors(),room=railRoom(exits,{datum:station.y,hall:12,gate:30},floor);
  assert.deepEqual(room.mouths.map(m=>m.exit.number),[1,2]);
  for(const exit of exits){
    const p=shift(exit,0,-2.6);
    const [u,v]=toLocal(p);
    assert.ok(Math.abs(u+2.86+exit.offset)<.02 && Math.abs(v-16.4)<.02,'shifted vestibule '+[u,v]);
    assert.ok(Math.abs(station.y-floor(p.x,p.z)-.035)<.003);
    portals.update(p);
    const leaves=objects('rail-sliding-door').slice((exit.number-1)*2,exit.number*2);
    assert.ok(leaves.every(o=>Math.abs(o.position.x-exit.offset)>2.2),'opening');
    portals.update(meet);
    assert.ok(leaves.every(o=>Math.abs(o.position.x-exit.offset)<.8),'closing');
    for(const offset of [-.81,0,.81]){
      const lip=shift(p,offset,0);
      assert.ok(!coll.hits(lip,.35),'closed passage '+[offset,u,v]);
      for(const fps of [20,30,60])for(const mode of ['walk','run','bike'])walk(exit,offset,mode,fps);
    }
    for(const t of [0,1.5,2.7,3.6,4.35]){
      const pp=point(u,v+t), y=lm.platformAt(pp.x,pp.z)-e.y;
      for(const low of [false,true]){
        assert.ok(Math.abs(ray(u,y+.48,v+t,0,-1,0,low)-.48)<.02,'landing '+[u,v+t,y,low]);
      }
    }
    sight(u,v-.36,.123);
  }
  // A clear path under the forecourt canopies and past the ticket wall.
  for(let v=18.5;v<62;v+=.25){
    const q=point(-2.86,v);
    q.y=floor(q.x,q.z);
    assert.ok(!coll.push(q,.35,q.y+.5),'canopy '+v);
    for(const low of [false,true])assert.ok(ray(-2.86,q.y-e.y+1.58,v,0,1,0,low)>1.48);
  }
  for(const axis of [-2.86,-9.26])for(const du of [-.81,0,.81]){
    const u=axis+du;
    for(let v=18.5;v<60;v+=.25){
      const q=point(u,v);
      assert.ok(!coll.push(q,.35,floor(q.x,q.z)+.5),'side approach '+[u,v]);
    }
  }
  // The rear link ends well south of the closest track (local v=-32.36).
  for(let u=-7;u<7;u+=.35) {
    const p=point(u,-32.36);
    assert.ok(!coll.push(p,1.70,floor(p.x,p.z)+.6),'track obstruction');
    for(const low of [false,true])assert.ok(ray(u,1,-32.36,0,1,0,low)>9,'roof over rail');
  }
  const eye=point(-2.86,32,2.3),head=point(-2.86,25,2.3);
  createWalkCamera(coll)(eye,head,1/30);
  assert.ok(eye.distanceTo(head)>6.99);
  for(const b of boxes){
    if(!Array.isArray(b)||b[2]<5||b[1]-b[0]>.34)continue;
    const x=(b[0]+b[1])/2,z=(b[2]+b[3])/2;
    const p=point(x,z);
    assert.ok(coll.push(p,.35,floor(p.x,p.z)+.5),'missing post');
    for(const k of [-1,1]){
      const clear=point(x+.85*k,z);
      assert.ok(!coll.push(clear,.35,floor(clear.x,clear.z)+.5),'blocked bypass');
    }
  }
  portals.update(point(1900,1800));
  assert.equal(objects('rail-entrance').length,0);
}
portals.dispose();
// Before the landmark mesh and its footprints arrive, leave one set
// of automatic doors and both entry signs at the same x,z position.
const fallbackRail=railNetwork(origin);
const fallback=railEntrances(T,scene,batch,fallbackRail.stations,{},heightAt,[]);
const fallbackStop=fallback.update(point(-2.86,26.5));
assert.equal(fallbackStop.name,'원주');
assert.equal(objects('rail-sliding-door').length,4);
assert.equal(objects('metro-sign-rail-entry').length,2);
assert.equal(objects('metro-sign-rail-name').length,0);
assert.ok(Math.hypot(fallbackStop.exitX-station.exitX,fallbackStop.exitZ-station.exitZ)<.02);
fallback.dispose();
// Exercise the live indoor controller on each unpaid route, using the same
// compact box stub as metro-stations. A bicycle can approach but the rider
// must dismount before crossing. Walking back out never charges a fare.
const {createMetroWalk}=await import('../public/metro/metro-walk.js');
const st={mode:'walk',onGround:true,pos:new T.Vector3(),camDist:7,walkPhase:0},velVec=new T.Vector3();
const boxesForHall=rows=>{
  const geo=new T.BufferGeometry();
  geo.setAttribute('uv',new T.BufferAttribute(new Float32Array(rows.length*2),2));
  return geo;
};
let closed=false,fares=0,inOut=0;
const system=createMetroWalk({
  T,boxes:boxesForHall,scene,st,keys:new Set(),velVec,camera:new T.PerspectiveCamera(),
  renderer:{autoClear:true,clearDepth:noop,getRenderTarget:()=>null,setRenderTarget:noop,render:noop},
  getPerson:()=>actor,surfaceAt:floor,stations:[],services:[],lineInfo:noop,origin,streamer:{collider:coll},
  ground:()=>e.y,holes:new Float32Array(8),riding:()=>false,modal:()=>false,toast:noop,
  interact:()=>({metroQuote:()=>({closed,sf:1550}),metroEnter:async()=>({id:++fares})})
});
const stop=system.rail.stations.find(s=>s.id===station.id);
assert.equal(stop.name,'원주');
for(const line of stop.lines){
  const routes=system.departures(stop,line,20000);
  assert.ok(routes.length && routes.every(r=>r.next && Number.isFinite(r.seconds)));
  closed=true;
  assert.deepEqual(system.departures(stop,line,20000),[]);
  closed=false;
}
for(const mode of [overview,detail]){
  grid=mode;
  lm.update(e,null,0,true);
  const a=stop.exitYaw,si=Math.sin(a),co=Math.cos(a);
  for(const offset of stop.hub.plan.doors){
    const x=stop.exitX-2.48*si+offset*co,z=stop.exitZ-2.48*co-offset*si;
    st.pos.set(x,floor(x,z),z);
    velVec.set(2*si,0,2*co);
    st.bike=true;
    system.approach(st.pos,[],[]);
    assert.ok(!st.metro);
    st.bike=false;
    system.approach(st.pos,[],[]);
    const t=st.metro;
    assert.equal(t?.station.id,stop.id);
    assert.equal(t.path.mouth.x,offset);
    assert.equal(t.view.root.getObjectsByProperty('name','rail-sliding-door').length,4);
    const hall=t.view.root.getObjectByName('rail-hall-'+stop.id);
    assert.equal(hall.getObjectsByProperty('name','metro-sign-rail-name').length,1);
    assert.equal(objects('metro-sign-rail-name').length,0);
    for(let i=0;t.z<t.path.hall+.12 && i<100;i++)t.step(.05,[1,0,false]);
    assert.ok(t.z>=t.path.hall && Math.abs(t.x-offset)<.55);
    st.camYaw=t.yaw;
    for(let i=0;st.metro && i<180;i++)t.step(.05,[1,0,false]);
    assert.ok(!st.metro);
    const [u,v]=toLocal(st.pos);
    assert.ok(Math.abs(u-(-2.86-offset))<.55 && Math.abs(v-17.05)<.03,'outside '+[u,v]);
    assert.ok(!coll.push(st.pos,.35,st.pos.y+.5));
    assert.equal(fares,0);
    inOut++;
  }
}
system.dispose();
console.log('[PASS] Wonju',inOut,'unpaid entries and returns');
lm.dispose();
console.log('[PASS] Wonju',visit,'visits',walks,'walks',cameras,'cameras, peak step',worst.toFixed(4));
