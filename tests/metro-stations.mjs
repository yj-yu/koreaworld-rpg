import { entryLine, entrySlope } from '../public/metro/metro-concourse.js';
import { openPlatforms } from '../public/metro/metro-surface-data.js';
import { capitalNetwork } from '../public/metro/capital-network.js';
import { platformFinishes } from '../public/metro/platform-finishes.js';
import { architectureFor } from '../public/metro/metro-architecture.js';
import * as entrances from '../public/metro/metro-entrance.js';
import { readerTypes, pitch } from '../public/metro/metro-readers.js';
import { WALL } from '../public/metro/metro-path.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { pointInPoly as pip, quadsOf, fmt, segProj, getSh, colGeo, n3 } from '../src/streamer.js';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';
import { createTunnels, doorReach, doorway } from '../public/metro/metro-tunnel.js';
import { measure, trackBetween, ACCEL, DECK, platformTrain, trainRoom } from '../public/metro/metro-rail.js';
import { createMetroWalk } from '../public/metro/metro-walk.js';
import { setImmediate as tick } from 'node:timers/promises';
import make from '../public/app-ext/subway.js';
import { aimSeat, createCrowd, places } from '../public/metro/metro-passengers.js';

// The pitch is symmetric. Looking only at which openings are occupied
// misses two people swapping doors at opposite ends of the train.
for(const intercity of [false,true]) for(const from of [false,true]) for(const to of [false,true]) {
  const train=new THREE.Group(), platform=new THREE.Group(), edge=27;
  const c=createCrowd(train,platform,edge,0), riders=[];
  const run={id:'local',order:['a','b','c','d'].map(id=>({id,intercity})),
    platforms:[from,to,to,to].map(island=>({island}))};
  train.position.set(4,3,-2);
  train.rotation.y=.77;
  function frame(i,t) {
    platform.rotation.y=train.rotation.y+(run.platforms[i].island?Math.PI:0);
    platform.position.copy(train.position);
    platform.translateZ(-edge-1.7);
    c.update(13,t,false,run,i);
    riders.length=0;
    c.collect(riders,train.position);
  }
  const previous=new Map();
  let crossings=0;
  function check(t) {
    for(const q of riders) {
      if(q.mode==='sit' || q.id.includes('/wait/')) continue;
      const p=previous.get(q);
      if(p) {
        const d=Math.hypot(q.x-p.x,q.z-p.z),turn=q.yaw-p.yaw;
        assert.ok(d<=2.2/60 && Math.cos(turn)>.997,'continuous position and heading');
        if(p.platform!==q.platform) {
          const at=platform.worldToLocal(new THREE.Vector3(q.x,q.y,q.z));
          assert.ok(t>=.8 && t<9 && Math.abs(at.z-edge-.14)<.04,'through the open sill');
          crossings++;
        }
      }
      previous.set(q,{x:q.x,z:q.z,yaw:q.yaw,platform:q.platform});
    }
  }
  frame(0,9);
  const aboard=riders.filter(q=>q.id.includes('/a/in/'));
  assert.equal(aboard.length,3);
  for(const q of aboard) previous.set(q,{x:q.x,z:q.z,yaw:q.yaw,platform:q.platform});
  for(let f=-30;f<=540;f++) {
    frame(1,f/60);
    assert.ok(aboard.every(q=>riders.includes(q)));
    check(f/60);
  }
  assert.equal(crossings,6);
  assert.ok(aboard.every(q=>q.platform && q.mode==='stand'));
  // A blocked boarding lane must not create a second passenger on
  // top of the one on the floor when the next station comes into view.
  const stay=riders.find(q=>q.id.endsWith('/b/in/0'));
  stay.held=true;
  frame(2,9);
  assert.ok(riders.includes(stay) && !stay.platform && !riders.some(q=>q.id.endsWith('/c/in/0')));
  frame(3,-1);
  assert.ok(riders.includes(stay) && !riders.some(q=>q.id.endsWith('/c/in/0')));
}

// Neither end of a clear gallery may vanish at a fixed walking distance.
const corridor=measure([0,8,24,80].map(z=>({x:0,y:0,z,yaw:0})));
for(const reverse of [false,true]) assert.equal(doorReach(corridor,reverse),80);
const folded=measure([[0,0,0],[0,8,0],[0,16,0],[4,20,90],[8,16,180],[8,8,180],[8,0,180]]
  .map(([x,z,a])=>({x,y:0,z,yaw:a*Math.PI/180})));
for(const reverse of [false,true]) {
  const preview=doorway(folded,reverse);
  assert.ok(preview.length>=16 && preview.length<folded.length);
  const tip=preview.at(reverse?preview.length:0);
  assert.equal(tip.x,reverse?8:0);
  assert.equal(tip.z,0);
}

// A long run must retain a continuous railhead in both directions,
// including after a clock jump. Check the actual uploaded coordinates.
{
  const scene=new THREE.Scene(), tunnels=createTunnels(THREE,scene,{});
  const a={x:0,y:-9,z:0,yaw:0},b={...a,x:22000};
  const track=trackBetween(a,b,()=>0);
  const run={tracks:[track],metres:[0,track.length],platforms:[a,b]};
  const meshes=()=>scene.children.filter(m=>m.name==='metro-track');
  tunnels.follow(run,0,0,0);
  let freed=0;
  const start=meshes();
  for(const m of start) m.geometry.addEventListener('dispose',()=>freed++);
  for(const d of [11000,11080,11450,16000]) {
    tunnels.follow(run,0,d,d<track.length/2?0:1);
    const spans=meshes().map(m=>{
      const {section}=m.geometry.attributes;
      let low=Infinity,high=-Infinity;
      for(let j=0;j<section.count;j++) if(Math.abs(section.getZ(j)+.97)<.001) {
        low=Math.min(low,section.getX(j));
        high=Math.max(high,section.getX(j));
      }
      return [low,high];
    }).sort((a,b)=>a[0]-b[0]);
    assert.ok(spans[0][0]<d-1000 && spans.at(-1)[1]>d+1000);
    assert.ok(spans.at(-1)[1]-spans[0][0]<5000);
    for(let j=1;j<spans.length;j++) assert.equal(spans[j-1][1],spans[j][0]);
  }
  assert.equal(freed,start.length);
  assert.equal(tunnels.follow(run,0,track.length-1100,0)[0].deck,b);
  tunnels.dispose();
  assert.equal(scene.children.length,0);
}

const json = file => JSON.parse(fs.readFileSync('public/' + file));
const { origin, mapRoads, mapW } = json('chunks/manifest.json');
const stationsRaw = json('data/subway-stations.json');
const M = json('data/subway-meta.json');

// Run the game controller against every real entrance. Elide GPU uploads,
// text rendering and chunk IO while keeping the station and fare logic.
const mkCv = () => [{},new Proxy({measureText:()=>({width:80})},{get:(o,k)=>o[k] ?? (()=>{})})];
const controls=[];
// Track just the map's inputs and rows. SVG drawing and layout stay stubbed.
const mapParts = new Map();
function mkEl(tag, props, parent) {
  const el = {style:{},blur(){},appendChild(){},append(){},remove(){},children:[],dataset:{},
    set innerHTML(value) { this.children.length=0; },
    querySelector(selector) {
      if (selector==='[data-stn].chosen') return null;
      const child=mkEl();
      child.parentElement=this;
      if (selector==='#sm-list' || selector==='#sm-lines') mapParts.set(selector,child);
      return child;
    },
    querySelectorAll:()=>[],nextElementSibling:{},setAttribute(){},getBoundingClientRect:()=>({top:0}),
    getContext:()=>mkCv()[1],classList:{contains:()=>false,add(){},remove(){}}};
  Object.assign(el,props);
  if (tag==='input' && props?.className==='sm-search') mapParts.set('search',el);
  parent?.children?.push(el);
  return el;
}
globalThis.document={body:mkEl(),createElement:name=>{
  const el=mkEl();
  if (name==='canvas') {
    const ctx=mkCv()[1];
    el.words=[];
    ctx.clearRect=()=>{el.words.length=0;};
    ctx.fillText=(value,x,y,...stretch)=>{
      assert.equal(stretch.length,0);
      el.words.push(String(value));
    };
    el.getContext=()=>ctx;
  }
  if (name==='button') controls.push(el);
  return el;
}};
let realBoxes=true;
const metro=make({capitalNetwork,entrances,THREE,mergeGeometries,SEOUL_ORIGIN:origin,pip,quadsOf,fmt,segProj,getSh,colGeo,mkCv,mkEl,n3,
  matchKorean:(text,query)=>text.includes(query),
  createMetroWalk:deps=>createMetroWalk({...deps,boxes:specs=>{
    if (realBoxes) return deps.boxes(specs);
    const stub=new THREE.BufferGeometry();
    stub.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(specs.length*2),2));
    return stub;
  }}),
  J:{'data/subway-meta.json':async()=>({ok:true,json:async()=>M})}});
await metro.loadSubwayMeta();
const scene=new THREE.Scene(), person=new THREE.Group(), velVec=new THREE.Vector3();
scene.add(person);
for (const limb of ['la','ra','ll','rl']) person.userData[limb]=new THREE.Group();
const st={mode:'walk',onGround:true,pos:new THREE.Vector3(),camDist:7,walkPhase:0};
let now=20000,entries=0,settled=[],closed=false;
const guestGroup=new THREE.Group();
let guests, guestFrame, passes;
const citizens={
  metroGuests(dt,records) {
    assert.ok(dt>0);
    guests=records.slice();
    return guestGroup;
  },
  endMetro() { guests=null; }
};
let priced,told; // what the exit reader and the boarding notice of a train get to price
const walk={st,citizens:()=>citizens,keys:new Set(),velVec,camera:new THREE.PerspectiveCamera(),renderer:{
    autoClear:true,clearDepth(){passes?.push('depth');},getRenderTarget:()=>null,setRenderTarget(){},
    render(s){guestFrame=guestGroup.parent===s;passes?.push(s);}
  },
  riding:()=>false,getPerson:()=>person,surfaceAt:()=>0,interact:()=>({
    metroQuote:()=>({sf:1550,closed}),metroEnter:async()=>({id:++entries}),metroExit:async(ticket,dest,active)=>{
      assert.equal(ticket.id,entries);
      settled.push(dest.name); priced=ticket.rides;
      return active();
    },
    railTell:(line,stops,names)=>{ told=[line,stops,names]; }
  })};
const metroOpening=new Float32Array(8);
const system=metro.createSubwaySystem({streamer:{metroOpening},scene,stationsRaw,origin,mapRoads,mapW,walk,heightAt:()=>0,
  onTeleport:()=>assert.fail("Subway must never teleport"),onToast(){}});
const {stations}=system;
const exits=scene.userData.mxSeoul();
const entrance=(name,ref)=>{
  const s=stations.find(s=>s.name===name);
  return entrances.exitProfile(s,s.exits.find(e=>e[3]===ref));
};
assert.equal(entrance('서울역','3').type,0);
assert.equal(entrance('서울역','1').type,7,'ambiguous duplicate');
assert.equal(entrance('종각','3-1').type,0);
assert.equal(entrance('서울대입구','5').type,1);
assert.equal(entrance('서울대입구','7').type,3);
assert.ok(entrance('서울대입구','7').width<1);
assert.equal(readerTypes({name:'강변'},'2')[2],'tripod');
assert.equal(readerTypes({name:'서울대입구'},'2')[2],'flap');
assert.equal(readerTypes({name:'건대입구'},'7')[2],'open');
assert.equal(readerTypes({name:'건대입구'},'2')[2],'tripod');
// The source catalogue is review material only. The browser loads the
// compact finish map and never needs the photo URLs.
const catalog=fs.readFileSync('docs/metro-platforms/sources.tsv','utf8').trim().split(/\r?\n/).slice(1);
const photoKeys=new Set();
for(const row of catalog) {
  const [key,name,profile,,url,extra,layout,naver]=row.split('\t');
  assert.equal(photoKeys.has(key),false,key);
  photoKeys.add(key);
  assert.ok(name && url.startsWith('https://'),key);
  for(const link of [extra,layout,naver]) if(link) assert.equal(new URL(link).protocol,'https:',key);
  if(profile.startsWith('N')) assert.ok(layout,key);
  assert.equal(platformFinishes[key],profile,key);
  assert.match(profile,/^[A-U-][a-lnr-y-][0-9-][dphs-][A-MOP-T]?$/,key);
}
const combinations=stationsRaw.stations.flatMap(s=>s.lines.map(id=>{
  const {key,observed,wall,column,roof,light}=architectureFor(s,{id},false);
  assert.equal(observed,platformFinishes[s.id+'/'+id]);
  assert.ok(![wall,column,roof,light].includes('-'),key);
  return key;
}));
assert.deepEqual(new Set(combinations),photoKeys);
assert.deepEqual(new Set(Object.keys(platformFinishes)),photoKeys);
assert.notEqual(architectureFor({id:'seoul-stn'},{id:'1'}).roof,
  architectureFor({id:'seoul-stn'},{id:'4'}).roof);
assert.equal(architectureFor({id:'regional'},{id:'other'}).observed,'----');

function checkWayfinding(t) {
  const group=t.view.platformRoom, signs=[];
  group.traverse(o=>{if(o.visible && o.name.startsWith('metro-sign-')) signs.push(o);});
  const count=kind=>signs.filter(m=>m.name==='metro-sign-'+kind).length;
  assert.equal(count('station'),1,t.station.name);
  assert.equal(count('boarding'),t.line.brand?5:7);
  const half=t.station.name==='강변' && t.line.id==='2';
  assert.equal(count('neighbours'),half?0:1);
  const screen=group.getObjectByName(half?'metro-half-height':'metro-full-height');
  assert.ok(screen,t.station.name);
  const leaves=screen.children.filter(o=>o.name==='metro-screen-leaf');
  assert.equal(leaves.length,2);
  for(const leaf of leaves) {
    assert.ok(leaf.children.some(o=>o.material.transparent));
    assert.equal(leaf.getObjectByName('metro-sign-caution').count,7);
  }
  assert.equal(count('exit'),1);
  assert.equal(count('passage'),t.doors.length+(t.opposite?2:0));
  const plate=group.getObjectByName('metro-sign-station');
  const stop=t.run.order[t.shown];
  const shell=group.getObjectByName('metro-architecture');
  assert.equal(shell.userData.profile.key,stop.id+'/'+t.line.id);
  assert.equal(t.view.architecture.pierWidth===0,shell.userData.profile.column==='x');
  for(const part of shell.children) {
    if(!part.geometry.attributes.position) continue; // UV-only box stub
    part.geometry.computeBoundingBox();
    assert.ok(Number.isFinite(part.geometry.boundingBox.min.y),stop.name);
  }
  assert.ok(plate.material.map.image.words.includes(stop.codes[t.line.id]),stop.name);
  // Both possible mounting bays must clear the nearest column centre.
  assert.ok(Math.abs((plate.position.x+plate.parent.position.x)%4.8)<.001);
  assert.ok(plate.geometry.parameters.width/2<2.4-.24);
}
assert.deepEqual(stations.find(s=>s.name==='서울역').codes,
  {1:'133',4:'426',공항:'A01',경의중앙:'P313','GTX-A':'X106'});
assert.equal(stations.find(s=>s.name==='강변').codes['2'],'214');
assert.equal(stations.find(s=>s.name==='도림천').codes['2'],'234-1');
assert.equal(stations.find(s=>s.name==='신내').codes['6'],'648');
for (const s of stations) for (const line of s.lines) assert.ok(s.codes[line],s.name+' '+line);
const owners=stations.concat(stations.flatMap(s=>s.exits.slice(1).filter(e=>e[4]!==0).map(()=>s)));
assert.equal(exits.length,owners.length);
// A distant staircase must stay visible without opening the pavement
// under the player or stealing the walk trigger from a nearer exit.
{
  const s=stations.find(s=>s.name==='건대입구');
  const exit=s._xe.find(a=>a.e[3]==='3');
  const {x,z,yw}=exit;
  const camera=walk.camera;
  function look(distance,zoom) {
    const dx=Math.sin(yw),dz=Math.cos(yw);
    st.pos.set(x-(distance+2.6)*dx,0,z-(distance+2.6)*dz);
    camera.position.set(st.pos.x-zoom*dx,zoom*.5+1.4,st.pos.z-zoom*dz);
    camera.lookAt(x,0,z);
    system.refreshHeights(st.pos);
    system.update(.05,st.pos);
    return scene.children.find(o=>o.visible && o.material?.uniforms?.crop &&
      Math.hypot(o.position.x-x,o.position.z-z)<.1);
  }
  const distant=look(22,7);
  assert.ok(distant,'exit 3 visible beyond the walking radius');
  assert.equal(metroOpening[4],0);
  assert.ok(!st.metro);
  const near=look(.4,22);
  assert.ok(near && !distant.visible);
  // crop leads from the mouth to the picture: take the way to the screen out, and the enlargement is left.
  const toScreen=near.matrixWorld.clone().premultiply(camera.matrixWorldInverse).premultiply(camera.projectionMatrix);
  assert.ok(near.material.uniforms.crop.value.clone().multiply(toScreen.invert()).elements[0]>2,'zoomed aperture uses a cropped view');
  assert.ok(metroOpening[4]>0);
  assert.ok(!st.metro);
  st.bike=true;
  assert.ok(look(.4,7),'street preview while riding');
  assert.equal(metroOpening[4],0);
  assert.ok(!st.metro);
  st.bike=false;
  assert.ok(!look(75,7),'distant preview released');
}
function enter(i) {
  const {mx,mz,yaw}=exits[i];
  st.pos.set(mx+.12*Math.sin(yaw),0,mz+.12*Math.cos(yaw));
  velVec.set(2*Math.sin(yaw),0,2*Math.cos(yaw));
  system.refreshHeights(st.pos);
  system.update(.05,st.pos);
  if(!st.metro?.room.up) assert.ok(metroOpening[4]>0 && metroOpening[5]>0,'pavement aperture '+i);
  assert.equal(st.metro?.station.name,owners[i].name,'entrance '+i+' '+owners[i].name);
  st.metro.draw();
  assert.ok(metroOpening.every(Number.isFinite),'street projection at entrance '+i);
  if(!st.metro.room.up) assert.ok(Math.abs(metroOpening[6]-st.metro.path.mouth.lip.y)<.001);
}
function forward(n) {
  for(let i=0;i<n && st.metro;i++) st.metro.step(.05,[1,0,true]);
}
function approachGate() {
  const t=st.metro;
  const limit=Math.ceil((t.path.gate-t.path.lip+t.room.half+2)*4);
  for(let i=0;i<limit && !t.barrier.pending;i++) forward(1);
  assert.ok(t.barrier.pending,t.station.name+' reaches a reader from '+t.exit.number+' at '+t.x+'/'+t.z);
}
function sideways(t,door,back=false) {
  const from=st.pos.clone();
  st.camYaw=t.yaw;
  if (t.doors.filter(d=>d.side===door.side).length>1) {
    // Pick the nearer or farther of two doors on the same end wall.
    const delta=t.z-(t.path.edge-door.inset);
    for (let n=0;n<Math.round(Math.abs(delta)*4);n++) t.step(.05,[Math.sign(delta),0,true]);
  }
  for(let n=0;n<130 && !t.cross;n++) t.step(.05,[0,door.side,true]);
  assert.equal(t.cross?.p.platform,door.platform,t.station.name+' '+door.id+' '+t.z+' '+t.x);
  const {link,mesh}=t.cross;
  if(t.station.name==='공덕' && t.line.id==='공항' && door.id==='경의중앙') {
    assert.ok(mesh.children.length>=2,'repeat signs on long transfers');
    for(const box of mesh.children) {
      const labels=box.children.filter(m=>m.name==='metro-sign-change');
      assert.deepEqual(labels.map(m=>m.material.map.image.words[1]),['경의중앙선','공항철도']);
    }
  }
  assert.ok(link.length>10 && link.points.some(p=>p.step));
  if (back) {
    forward(1);
    const stride=person.userData.ll.rotation.x;
    forward(19);
    assert.notEqual(person.userData.ll.rotation.x,stride);
    for (let i=0;i<30 && t.cross;i++) t.step(.05,[-1,0,true]);
    assert.ok(!t.cross);
    assert.ok(Math.abs(st.pos.y-from.y)<.01);
    return;
  }
  const expected=t.cross.to.run.platforms[t.cross.to.dock];
  const before=t.run.platforms[t.dock];
  const steps=Math.ceil(link.length*4)+1;
  for(let i=0;i<steps && t.cross;i++) {
    const last=st.pos.clone();
    forward(1);
    assert.ok(last.distanceTo(st.pos)<.6,'discontinuity '+t.station.name);
    if(t.cross && Math.min(t.cross.d,link.length-t.cross.d)>10) {
      assert.equal(mesh.parent,t.cross.scene);
      assert.notEqual(t.cross.scene,t.cross.view.scene);
      assert.ok(!t.cross.scene.getObjectByName('metro-station-rails'),'platform intruding into transfer');
    }
  }
  assert.ok(!t.cross && !t.ride);
  assert.equal(t.line.id,door.id);
  assert.ok(walk.camera.getWorldDirection(new THREE.Vector3()).y>-.65,
    t.station.name+' face the platform on leaving the stairs');
  assert.ok(Math.abs(st.pos.y-expected.y)<.01);
  if (expected.y!==before.y) assert.ok(Math.abs(st.pos.y-before.y)>=DECK-.01);
  for(let i=0;i<70 && Math.abs(t.x)>.22;i++) forward(1);
  assert.ok(Math.abs(t.x)<.23,'centre '+t.station.name);
  st.camYaw=t.yaw+Math.PI;
}
async function board() {
  const t=st.metro;
  const first=t.runs[0],start=first.start;
  const arrival=(500*first.headway+first.times[start])*1000;
  now=arrival-3000;
  if (!t.transfer && !t.barrier.ticket) approachGate();
  await tick();
  forward(Math.ceil(t.path.edge*4)+10);
  assert.ok(Math.abs(t.z-t.path.edge+.49)<.001,t.station.name+' '+t.z+'/'+t.path.edge);
  now=arrival+400;
  forward(5);
  assert.ok(!t.ride);
  now+=600;
  forward(5);
  assert.ok(t.ride,t.station.name);
  assert.equal(t.run.id,first.id);
  assert.equal(t.ride.cycle,500);
  const island=t.run.platforms[t.dock].island;
  const near=t.view.train.getObjectByName('metro-train-leaf');
  const far=t.view.train.getObjectByName('metro-train-far-leaf');
  assert.ok(Math.abs((island?far:near).position.x)>.9,'doors open onto the platform');
  assert.equal(Math.abs((island?near:far).position.x),0,'opposite doors stay shut');
  assert.equal(t.view.train.name,'metro-carriage');
  assert.ok(t.view.scene.getObjectByName('metro-track'));
  assert.ok(t.view.scene.getObjectByName('metro-concourse'));
  now+=900;
  t.step(.05,[0,1,false]);
  assert.ok(Math.abs(t.x)>.05);
  return t;
}
function travel(t,n=1) {
  const r=t.run;
  const arrival=i=>(t.ride.cycle*r.headway+r.times[i])*1000;
  for (let i=r.start;i<r.start+n;i++) {
    const last=st.pos.clone();
    now=arrival(i)+10000+r.tracks[i].duration*500;
    t.step(.05,[0,0,false]);
    assert.ok(t.ride.speed>0 && t.ride.speed<=(t.line.maxKmh ?? 300)/3.6);
    if(r.tracks[i].length<2500) {
      const ahead=t.view.scene.getObjectByName('metro-approaches');
      assert.ok(ahead.visible && ahead.children.length,'adjacent platform already visible');
      const rails=t.view.platformRoom.getObjectByName('metro-station-rails');
      assert.ok(ahead.children.some(pair=>pair.children[0].children.some(m=>m.geometry===rails.geometry)));
    }
    if(t.line.brand) {
      t.ride.cab=true;
      t.step(.05,[0,0,false]);
      const speed=t.view.train.getObjectByName('metro-sign-speed');
      assert.ok(speed.material.map.image.words.includes(String(Math.round(t.ride.speed*3.6))));
      t.ride.cab=false;
    }
    assert.ok(t.view.train.position.distanceTo(st.pos)<1);
    assert.ok(last.distanceTo(st.pos)>20);
    assert.equal(t.ride.doors,0);
    now=arrival(i+1)+1300;
    t.step(.05,[0,0,false]);
    assert.equal(st.metro,t);
    assert.equal(t.ride.speed,0);
    assert.equal(t.ride.doors,1);
    assert.equal(t.ride.index,i+1);
  }
}
function walkOff(t) {
  const stop=t.run.order[t.ride.index];
  st.camYaw=t.yaw;
  for(let n=0;n<10 && st.metro===t;n++) forward(1);
  assert.equal(st.metro.station,stop);
  now+=1400;
  st.metro.step(.05,[0,0,false]);
  assert.ok(st.metro.transfer && !st.metro.alighting);
}
async function exitStation() {
  const t=st.metro, before=settled.length;
  const steps=Math.ceil(t.path.edge*4)+10;
  forward(steps);
  assert.ok(t.settle.pending);
  await tick();
  forward(steps+Math.ceil((t.room.half-t.path.lip)*4));
  assert.ok(!st.metro);
  assert.equal(settled.length,before+1);
  assert.equal(settled.at(-1),t.station.name);
}
async function visit() {
  const t=await board();
  travel(t);
  walkOff(t);
  await exitStation();
}
const clock=Date.now, previousGame=globalThis.__game;
try {
  Date.now=()=>now;
  const railKm=[];
  globalThis.__game={...previousGame,st,cities:{recordRailRide(km) { railKm.push(km); }}};
  const sample=['pr','nightly'].includes(process.env.KOOP_TEST_SCOPE);
  let tested=0,rides=0,secondary=0;
  const gates=new Map(), surfaceStations=new Set();
  let surfaceExits=0;
  for (let i=0;i<exits.length;i++) {
    if (sample && i!==stations.length && i!==exits.length-1 &&
        !['종각','서울대입구','건대입구','당산','노원','대림','동작','신도림','강변','용산'].includes(owners[i].name) &&
        (i>=stations.length || !['시청','경의선신촌','신림','이수','구산','인천시청','판교','동탄','김포공항'].includes(owners[i].name))) continue;
    tested++;
    now=20000;
    enter(i);
    if (realBoxes) {
      realBoxes=false;
      const {scene,train}=st.metro.view;
      const track=scene.getObjectByName('metro-track');
      const path=scene.getObjectByName('metro-concourse');
      for (const mesh of [track,path]) {
        const {section,position}=mesh.geometry.attributes;
        assert.equal(section.count,position.count);
        assert.ok(section.array.every(Number.isFinite),'continuous tunnel coordinates');
      }
      const finishes=new Set();
      train.traverse(m=>{
        if (m.material?.isMeshStandardMaterial) {
          const uv=m.geometry.attributes.uv;
          for (let j=0;j<uv.count;j++) finishes.add(uv.getX(j));
        }
      });
      for (const id of [3,4,5,8,9]) assert.ok(finishes.has(id),'train finish '+id);
      // Look at the top and bottom of each readout from the actual seat
      // and driver positions. A ceiling lip or console must not mask text.
      train.updateMatrixWorld();
      const visible=(panel,eye,y,copy)=>{
        train.localToWorld(eye);
        const target=new THREE.Vector3(0,y,0);
        if(copy) target.applyMatrix4(copy);
        panel.localToWorld(target);
        const ray=new THREE.Raycaster(eye,target.sub(eye).normalize(),.04);
        assert.equal(ray.intersectObject(train)[0]?.object.name,panel.name);
      };
      const cabin=train.getObjectByName('metro-coach-profiles').parent;
      // The door displays share one canvas and one draw.
      const led=cabin.children.find(o=>o.name==='metro-sign-led'), copy=new THREE.Matrix4(), at=new THREE.Vector3();
      for(let i=0;i<led.count;i++) {
        led.getMatrixAt(i,copy);
        at.setFromMatrixPosition(copy);
        if(!at.x && at.z<1.7) break;
      }
      assert.ok(!at.x && at.z<1.7,'a door display on the near side');
      for(const y of [-.09,.09]) {
        visible(led,new THREE.Vector3(-.62,1.61,.42),y,copy);
        for(const name of ['speed','cabRoute'])
          visible(train.getObjectByName('metro-sign-'+name),new THREE.Vector3(16.45,1.58,.338),y);
      }
      const leaves=cabin.children.filter(m=>m.name==='metro-train-leaf');
      assert.equal(leaves.length,2);
      for(const leaf of leaves) {
        assert.ok(leaf.children.some(m=>m.material.transparent));
        assert.ok(leaf.getObjectByName('metro-door-seals'));
      }
    }
    const t=st.metro, gate=t.path.frame(t.path.gate);
    if(['종각','서울대입구'].includes(t.station.name)) {
      // The old first-exit alignment added 75 m and 106 m after the
      // lower landing. Allow room for one turn, the final flight and the
      // 10 m that Jonggak's hall stands across from its platform stairs.
      assert.ok(t.path.link.length<40,t.station.name+' short platform approach '+t.path.link.length);
      assert.ok(t.path.edge-t.path.gate<85,t.station.name+' paid walking distance');
      assert.ok(t.view.root.getObjectByName('metro-sign-route'));
      assert.ok(t.view.root.getObjectByName('metro-sign-office'));
    }
    const slope=entrySlope(t.exit);
    assert.equal(t.room.up,slope>=0,t.station.name);
    if(t.room.up) {
      const shell=scene.getObjectByName('metro-exterior-'+t.station.id);
      assert.ok(shell?.getObjectByName('metro-gallery-glass') && shell.getObjectByName('metro-station-fascia'),t.station.name+' exterior before entry');
      const end=t.path.route.points.at(-1);
      const entrance=t.path.mouth;
      const floor=t.path.frame(t.path.hall);
      const door=new THREE.Vector3(entrance.x,0,entrance.z-t.path.hall)
        .applyAxisAngle(new THREE.Vector3(0,1,0),floor.yaw).add(floor);
      assert.ok(door.distanceTo(end)<.001,t.station.name+' gallery reaches the hall');
      assert.ok(shell.children.every(m=>!m.isMesh || Number.isFinite(m.geometry.boundingSphere.radius)));
      surfaceStations.add(t.station.id);
      surfaceExits++;
    }
    if(slope) assert.ok((gate.y-t.path.mouth.lip.y)*slope>0,t.station.name+' signed approach');
    else assert.ok(!t.path.route.points.some(p=>p.step),t.station.name+' level threshold');
    if(t.station.id==='ov-028' && t.exit.number==='7') {
      assert.ok(t.path.levelGate && !t.path.link.points.some(p=>p.step));
      assert.ok(Math.abs(gate.y-t.path.frame(t.path.platform).y)<.01);
      assert.equal(t.platform.next.name,'영등포');
    }
    const bank=t.station.id+'/'+t.line.id+(t.path.levelGate?'/level':'');
    if(gates.has(bank)) assert.deepEqual(gate,gates.get(bank),t.station.name+' shared gate');
    else gates.set(bank,gate);
    if (i<stations.length) {
      checkWayfinding(t);
      await visit();
      rides++;
    } else {
      const before=entries;
      approachGate();
      await tick();
      assert.ok(t.barrier.ticket);
      forward(Math.ceil((t.path.platform-t.z)*4)+7);
      assert.ok(t.z>=t.path.platform,t.station.name+' exit '+t.exit.number+' reaches platform');
      assert.equal(entries,before+1);
      secondary++;
      t.cancel();
    }
    assert.equal(metroOpening[4],0,'closed pavement aperture');
  }
  // Walk from a secondary street entrance into the public hall, then
  // out of a different stair without tapping in or rebuilding the bank.
  const jonggak=stations.find(s=>s.name==='종각');
  enter(jonggak._i);
  const main=st.metro,gatePosition=main.path.frame(main.path.gate);
  assert.ok(main.view.other && !main.opposite);
  assert.ok(main.doors.some(d=>d.platform.next?.name==='시청' && d.rise>0),
    'Jonggak keeps the stairs over the tracks to the opposite platform');
  assert.ok(main.view.other.platformRoom.getObjectByName('metro-station-rails'));
  const farExit=main.view.scene.getObjectByName('metro-opposite-exit');
  assert.ok(farExit && !farExit.visible);
  const {path,view}=main;
  const links=view.scene.children.filter(m=>m.name==='metro-stair-link');
  for(const z of [path.hall-9,path.gate-.01,path.gate,path.landing+.15]) {
    view.layers(path,z,false);
    assert.ok(view.root.visible);
    assert.equal(links.filter(m=>m.visible).length,main.room.mouths.filter(m=>m.side!==2 || z<path.landing).length+Number(z<path.hall));
  }
  view.layers(path,path.edge,false);
  assert.ok(farExit.visible && farExit.geometry.attributes.position.count);
  main.cancel();
  const third=jonggak._xe.find(a=>a.e[3]==='3');
  const alt=exits.findIndex(e=>Math.hypot(e.x-third.x,e.z-third.z)<.1);
  enter(alt);
  const publicHall=st.metro, bank=publicHall.view.readers;
  assert.deepEqual(publicHall.path.frame(publicHall.path.gate),gatePosition);
  assert.ok(publicHall.path.route && publicHall.path.mouth.x);
  assert.ok(!publicHall.view.root.visible,'distant hall walls must not cut through the approach');
  const beforeFares=entries;
  for(let j=0;j<5000 && publicHall.z<publicHall.path.hall+1;j++) {
    const last=st.pos.clone();
    forward(1);
    assert.ok(st.pos.distanceTo(last)<.6,'stair to common hall');
  }
  assert.ok(publicHall.z>=publicHall.path.hall && publicHall.z<publicHall.path.gate);
  assert.ok(publicHall.view.root.visible,'the stair opens into the common hall');
  assert.equal(publicHall.path.mouth.side,2,'exit 3 is behind the hall');
  const target=publicHall.room.mouths.find(m=>m.side===0);
  assert.ok(target,'an exit in front of the hall');
  // The walker enters away from the gates, then turns towards them in the room.
  const back=publicHall.path.gate-1.3;
  forward(6);
  assert.ok(publicHall.z<back-1.2 && Math.abs(publicHall.x-publicHall.path.mouth.x)<.1);
  forward(18);
  assert.ok(publicHall.z<publicHall.path.gate-2.5 && Math.abs(publicHall.x)<Math.abs(publicHall.path.mouth.x)-1,'guided towards the gates');
  st.camYaw=publicHall.yaw+Math.PI;
  for(let j=0;j<500 && Math.abs(publicHall.x-target.x)>.14;j++)
    publicHall.step(.05,[0,Math.sign(publicHall.x-target.x),true]);
  assert.ok(Math.abs(publicHall.x-target.x)<.15);
  st.camYaw=publicHall.yaw;
  for(let j=0;j<120 && publicHall.path.mouth!==target;j++) forward(1);
  assert.equal(publicHall.path.mouth,target);
  assert.equal(publicHall.view.readers,bank);
  forward(Math.ceil(publicHall.path.route.length*4)+10);
  assert.ok(!st.metro && st.pos.distanceTo(target.lip)<1.3);
  assert.equal(entries,beforeFares);
  // Let go of the key anywhere in the hall and walk on. The walker reaches the
  // gates and is not sent up another stair on the way.
  const priorEntries=entries;
  for(const name of ['강남','상수','방학','양원']) {
    const s=stations.find(s=>s.name===name);
    for(const pause of [4,10,20,30]) {
      enter(s._i);
      const t=st.metro;
      for(let j=0;j<3000 && st.metro===t && !t.barrier.pending;j++) t.step(.05,[j%pause?1:0,0,true]);
      assert.ok(st.metro===t && t.barrier.pending,name+' reaches the gates after a pause every '+pause);
      await tick();
      t.cancel();
    }
  }
  entries=priorEntries;
  // Pushing into a front corner of the hall must not leave it.
  enter(stations.findIndex(s=>s.name==='관악'));
  const cornered=st.metro;
  for(let j=0;j<3000 && cornered.z<cornered.path.hall+1;j++) forward(1);
  for(const side of [-1,1]) {
    cornered.x=side*(cornered.room.half-1.5);
    cornered.z=cornered.path.hall+1;
    st.camYaw=cornered.yaw;
    for(let j=0;j<40;j++) {
      const last=st.pos.clone();
      cornered.step(.05,[1,side,true]);
      assert.ok(cornered.z>=cornered.path.hall && (!j || st.pos.distanceTo(last)<.6),'held in the corner');
    }
  }
  cornered.cancel();
  // Sadang: 8 is north of the hall. In by 8 and out by 7, both on the wall
  // beside the gates, without ever looping past the far side of the hall.
  const sadang=stations.find(s=>s.id==='sadang');
  const pin=n=>sadang._xe.find(a=>a.e[3]===n);
  enter(exits.findIndex(e=>Math.hypot(e.x-pin('8').x,e.z-pin('8').z)<.1));
  const north=st.metro, wall=north.path.gate-1.3;
  assert.equal(north.path.mouth.side,2);
  assert.ok(north.path.route.length<75);
  for(let j=0;j<600 && north.z<north.path.hall;j++) {
    const last=st.pos.clone();
    forward(1);
    assert.ok(st.pos.distanceTo(last)<.6,'level step through the rear door');
  }
  forward(24);
  const seven=north.room.mouths.find(m=>m.exit.number==='7');
  assert.equal(seven.side,2);
  north.step(.05,[0,0,false]);
  for(let j=0;j<500 && Math.abs(north.x-seven.x)>.14;j++) north.step(.05,[0,Math.sign(north.x-seven.x),true]);
  assert.ok(Math.abs(north.x-seven.x)<.15 && north.z<wall);
  st.camYaw=north.yaw+Math.PI;
  for(let j=0;j<120 && north.path.mouth!==seven;j++) forward(1);
  assert.equal(north.path.mouth,seven,'walk straight through a door beside the gates');
  // The same key keeps climbing towards the street.
  forward(Math.ceil(north.path.route.length*4)+10);
  assert.ok(!st.metro && st.pos.distanceTo(seven.lip)<1.4);
  // Coming up from the platform side, the chosen exit is found on that wall
  // too. The view may turn quickly, but never jumps at the threshold.
  enter(exits.findIndex(e=>Math.hypot(e.x-pin('8').x,e.z-pin('8').z)<.1));
  const out=st.metro, eight=out.path.mouth;
  Object.assign(out,{x:0,z:out.path.gate-1.2,turn:null,guide:eight});
  st.camYaw=out.yaw;
  out.step(.05,[0,0,false]);
  const looking=()=>walk.camera.getWorldDirection(new THREE.Vector3());
  let gaze=looking(), swing=0;
  for(let j=0;j<450 && out.path.hall+3<out.z;j++) {
    out.step(.05,[1,0,false]);
    swing=Math.max(swing,gaze.angleTo(gaze=looking()));
  }
  assert.equal(out.path.mouth,eight);
  assert.ok(out.z<out.path.hall,'guided out through the rear door');
  assert.ok(swing<.9,'no sudden half turn '+swing);
  forward(Math.ceil(out.path.route.length*4)+10);
  assert.ok(!st.metro && st.pos.distanceTo(eight.lip)<1.4);
  assert.equal(entries,beforeFares);
  {
    // Stand still on the escalators: in on one belt, out on the other.
    enter(exits.findIndex(e=>Math.hypot(e.x-pin('8').x,e.z-pin('8').z)<.1));
    const belted=st.metro, still=()=>belted.step(.05,[0,0,false]);
    const [streetBelt,hallBelt]=belted.path.route.belts;
    for(let j=0;j<200 && belted.z-belted.path.lip<streetBelt.to;j++) still();
    assert.ok(Math.abs(belted.z-belted.path.lip-streetBelt.to)<.05,'carried off the first belt');
    belted.z=belted.path.lip+hallBelt.from+.1;
    still();
    for(let j=0;j<20;j++) still();
    assert.ok(belted.x<-.7,'the belt into the station runs on the right');
    for(let j=0;j<200;j++) still();
    assert.ok(Math.abs(belted.z-belted.path.lip-hallBelt.to)<.05);
    st.camYaw=belted.yaw;
    for(let j=0;j<40 && belted.z-belted.path.lip>hallBelt.to-4;j++) belted.step(.05,[1,0,false]);
    assert.ok(belted.x>0,'the way out uses the other belt');
    for(let j=0;j<200;j++) still();
    assert.ok(Math.abs(belted.z-belted.path.lip-hallBelt.from)<.05);
    st.camYaw=belted.yaw;
    for(let j=0;j<80 && belted.z-belted.path.lip>streetBelt.to-.5;j++) belted.step(.05,[1,0,false]);
    for(let j=0;j<200 && st.metro;j++) still();
    assert.ok(!st.metro,'carried out to the pavement');
  }
  if(!sample) assert.deepEqual(surfaceStations,new Set(Object.keys(openPlatforms).map(k=>k.split('/')[0])));
  console.log('[PASS] surface exteriors',surfaceStations.size,'stations,',surfaceExits,'approaches');
  console.log('[PASS] two street stairs, one public concourse, no charge');
  assert.equal(entries,rides+secondary);
  assert.equal(settled.length,rides);
  enter(stations.findIndex(s=>s.name==='종각'));
  const trip=await board();
  travel(trip,3);
  checkWayfinding(trip);
  walkOff(trip);
  assert.equal(st.metro.station.name,'동대문');
  assert.equal(settled.length,rides);
  sideways(st.metro,st.metro.doors.find(p=>p.id==='4'));
  const second=await board();
  travel(second);
  walkOff(second);
  await exitStation();
  assert.equal(entries,rides+secondary+1);
  assert.equal(settled.length,rides+1);
  enter(stations.findIndex(s=>s.name==='을지로입구'));
  const ring=await board();
  assert.ok(ring.run.lap);
  // Ride from the underground line to the low barrier and back. The same
  // station scene must remove the old signs, panes and moving leaf groups.
  const low=ring.run.order.findIndex((s,i)=>i>ring.dock && s.name==='강변');
  assert.ok(low>ring.dock);
  const high=ring.run.platforms.findIndex((p,i)=>i>low && !p.elevated);
  assert.ok(high>low);
  for(const index of [low,high]) {
    now=(500*ring.run.headway+ring.run.times[index]+2)*1000;
    ring.step(.05,[0,0,false]);
    const screen=ring.view.platformRoom;
    assert.equal(!!screen.getObjectByName('metro-half-height'),index===low);
    assert.equal(!!screen.getObjectByName('metro-full-height'),index===high);
    const label=screen.getObjectByName('metro-sign-neighbours');
    assert.equal(!!label,index===high);
    if(label) assert.ok(label.material.map.image.words.includes(ring.run.order[index].labelName));
    assert.equal(Math.abs(screen.getObjectByName('metro-screen-leaf').position.x),1.04);
    now+=8450;
    ring.step(.05,[0,0,false]);
    assert.ok(screen.getObjectByName('metro-screen-leaf').position.x===0);
  }
  const mid=ring.run.tracks[ring.dock].duration/2;
  const begin=(500*ring.run.headway+ring.run.times[ring.dock]+10+mid)*1000;
  for(const lap of [0,1,2,30]) {
    now=begin+lap*ring.run.lap*1000;
    ring.step(.05,[0,0,false]);
    assert.ok(ring.ride.speed>0);
    assert.equal(ring.run.order[ring.ride.index],ring.station);
    const train=platformTrain(ring.run,now-(mid+7)*1000);
    assert.equal(ring.ride.room,trainRoom(ring.run,train.cycle,ring.dock));
  }
  ring.cancel();
  enter(stations.findIndex(s=>s.name==='연신내'));
  const end=await board();
  const tm=end.run;
  now=(end.ride.cycle*tm.headway+tm.times.at(-1)+7.3)*1000;
  end.step(.05,[0,0,false]);
  assert.equal(st.metro.station,tm.order.at(-1));
  assert.ok(st.metro.alighting);
  st.metro.cancel();
  for (const [junction,next] of [['신도림','도림천'],['성수','용답']]) {
    now=20000;
    enter(stations.findIndex(s=>s.name===junction));
    const t=st.metro;
    approachGate();
    await tick();
    while(t.z<t.path.edge-3.55) forward(1);
    if(t.line.id!=='2') sideways(t,t.doors.find(p=>p.id==='2'));
    const before=st.pos.y;
    sideways(t,t.doors.find(p=>p.id==='2' && p.platform.next?.name===next));
    assert.ok(st.pos.y<=before-DECK+.01);
    const branch=await board();
    travel(branch);
    walkOff(branch);
    assert.equal(st.metro.station.name,next);
    await exitStation();
  }
  // The first and the last door of the train open onto the platform too.
  for(const end of [-1,1]) {
    enter(stations.findIndex(s=>s.name==='종각'));
    const t=await board();
    travel(t);
    st.camYaw=t.yaw;
    for(let j=0;j<120;j++) t.step(.05,[t.z<t.path.edge+1.6?-1:0,end,true]);
    assert.ok(Math.abs(t.x-end*15.85)<.01,'the aisle runs to the cab partition '+t.x);
    st.camYaw=t.yaw;
    const side=Math.sign(t.x);
    for(let j=0;j<40 && Math.abs(t.x)>14.45;j++) t.step(.05,[0,-side,false]);
    walkOff(t);
    const out=st.metro;
    assert.ok(Math.abs(Math.abs(out.x)-14.4)<.05,'left by the end door '+out.x);
    assert.ok(Math.abs(out.x)<WALL && out.z<out.path.edge-1,'standing on the platform');
    // Wait there for the next train and board it through the same door.
    const next=(Math.ceil(now/1000/out.run.headway)+2)*out.run.headway+out.run.times[out.dock]%out.run.headway;
    now=next*1000+3000;
    st.camYaw=out.yaw+Math.PI;
    for(let j=0;j<40 && !out.ride;j++) out.step(.05,[1,0,false]);
    assert.ok(out.ride,'boarded by the end door');
    assert.ok(Math.abs(Math.abs(out.x)-14.4)<.7);
    now+=900;
    out.step(.05,[0,0,false]);
    walkOff(out);
    // Walk the length of the platform back to the stairs.
    const last=st.metro;
    st.camYaw=last.yaw;
    for(let j=0;j<80 && Math.abs(last.x)>.3;j++) last.step(.05,[0,-Math.sign(last.x),true]);
    assert.ok(Math.abs(last.x)<.31,'the platform is clear from end to end');
    await exitStation();
  }
  // Re-enter from just outside the reader, without going to street level.
  enter(stations.findIndex(s=>s.name==='종각'));
  const initial=await board(), initialEntries=entries;
  // Every free seat of the coach can be taken with F, from either face.
  initial.ride.manual=true;
  const car=initial.view.train, centre=initial.path.edge+1.7;
  const face=initial.run.platforms[initial.shown].island?-1:1;
  const free=places(false).filter(q=>!initial.view.crowd.taken(q));
  assert.equal(places(false).length,40);
  assert.ok(free.length>=30 && free.length<40);
  for(const q of free) {
    initial.x=Math.max(-12.7,Math.min(12.7,face*q.x)); initial.z=centre;
    st.camYaw=initial.yaw+Math.atan2(initial.x-face*q.x,-face*q.z); st.camPitch=.12;
    initial.step(.05,[0,0,false]);
    assert.ok(car.getObjectByName('metro-seat-mark').visible,'the seat is shown before sitting');
    initial.action();
    assert.equal(initial.ride.seated,q);
    initial.step(.05,[0,0,false]);
    car.updateWorldMatrix(true,false);
    const p=car.worldToLocal(st.pos.clone());
    assert.ok(Math.hypot(p.x-q.x,p.z-q.z)<.01,'sits on that seat');
    assert.ok(!car.getObjectByName('metro-seat-mark').visible);
    initial.draw();
    for(const g of guests) if(g.mode==='sit') {
      const a=car.worldToLocal(new THREE.Vector3(g.x,g.y,g.z));
      assert.ok(Math.hypot(a.x-q.x,a.z-q.z)>.4,'nobody shares the seat');
    }
    initial.action();
    assert.ok(!initial.ride.seated);
  }
  // An occupied seat gives its place to a free one beside it.
  const busy=places(false).find(q=>initial.view.crowd.taken(q));
  initial.x=face*busy.x; initial.z=centre;
  st.camYaw=initial.yaw+(face*busy.z>0?Math.PI:0);
  controls[1].onclick();
  assert.ok(initial.ride.seated && initial.ride.seated!==busy && !initial.view.crowd.taken(initial.ride.seated));
  controls[1].onclick();
  // Level looks reach the window seat of an express, a look down the aisle seat.
  for(const q of places(true)) {
    const s=Math.sign(q.z), window=Math.abs(q.z)>1;
    assert.equal(aimSeat(true,q.x,0,0,s,window?.1:.4,()=>false),q);
    assert.notEqual(aimSeat(true,q.x,0,0,s,.1,p=>p===q),q);
  }
  initial.front(); assert.ok(initial.ride.cab);
  initial.action(); assert.ok(!initial.ride.cab,'F leaves the cab');
  // The view key: third person in the coach, seated or standing, and out of the cab.
  {
    const away=()=>{ initial.step(.001,[0,0,false]); return Math.hypot(walk.camera.position.x-st.pos.x,walk.camera.position.z-st.pos.z); };
    initial.x=0; initial.z=centre; st.camYaw=initial.yaw+Math.PI/2;
    assert.ok(away()<.01 && initial.hideSelf,'a coach starts in first person');
    assert.ok(initial.swapView() && away()>2 && !initial.hideSelf,'third person along the aisle');
    for(let i=0;i<24;i++) {
      st.camYaw=initial.yaw+i*Math.PI/12;
      away();
      const f=initial.run.platforms[initial.shown], at=walk.camera.position;
      const across=(at.x-initial.ride.pose.x)*Math.sin(initial.yaw)+(at.z-initial.ride.pose.z)*Math.cos(initial.yaw);
      assert.ok(f && Math.abs(across)<1.2,'the camera stays between the coach walls');
    }
    initial.front(); assert.ok(initial.swapView() && !initial.ride.cab,'the view key leaves the cab');
    assert.ok(initial.swapView() && away()<.01 && initial.hideSelf,'and back to first person');
  }
  initial.x=2.4; initial.z=centre;
  // Cross the aisle from the seat, then walk along it to the centre door.
  st.camYaw=initial.yaw;
  forward(5);
  assert.ok(initial.z>=initial.path.edge+1.17,'opposite seats block passage');
  for(let j=0;j<12;j++) initial.step(.05,[0,-Math.sign(initial.x),true]);
  assert.ok(Math.abs(initial.x)<.1);
  // The shared citizen meshes are only loaned to the station during draw.
  // Track one rider through the door, past the track midpoint and back out.
  const passengers=()=>{
    initial.draw();
    assert.ok(guestFrame);
    assert.equal(guestGroup.parent,null);
    return guests;
  };
  const {run,dock,ride}=initial;
  const neighbours=initial.view.platformRoom.getObjectByName('metro-sign-neighbours');
  const words=neighbours.material.map.image.words;
  for(const i of [dock-1,dock,dock+1]) assert.ok(words.includes(run.order[i].labelName));
  assert.ok(words.includes('131'));
  const start=(ride.cycle*run.headway+run.times[dock])*1000;
  const id='metro/'+run.id+'/'+run.order[dock].id+'/in/0';
  const rider=()=>passengers().find(q=>q.id===id);
  const seat=passengers().find(q=>q.mode==='sit');
  const local=q=>initial.view.train.worldToLocal(new THREE.Vector3(q.x,q.y,q.z));
  const rest=local(seat);
  const waiting=rider();
  assert.equal(waiting.mode,'stand');
  now=start+5500;
  initial.step(.05,[0,0,false]);
  assert.equal(rider().mode,'walk');
  now=start+10000+run.tracks[dock].duration*750;
  initial.step(.05,[0,0,false]);
  assert.equal(initial.shown,dock+1);
  assert.ok(initial.view.train.getObjectByName('metro-sign-route').material.map.image.words.includes(initial.run.order[dock+1].labelName));
  initial.ride.cab=true;
  initial.step(.05,[0,0,false]);
  const speed=initial.view.train.getObjectByName('metro-sign-speed');
  assert.ok(speed.material.map.image.words.includes(String(Math.round(initial.ride.speed*3.6))));
  initial.ride.cab=false;
  const onboard=rider();
  assert.ok(onboard===waiting && guests.includes(seat));
  assert.equal(onboard.mode,'stand');
  assert.ok(Math.abs(local(onboard).z+.8)<1e-6);
  assert.ok(local(guests.find(q=>q.id===seat.id)).distanceTo(rest)<1e-6);
  // Continue forward to the same arrival used by travel().
  now=(ride.cycle*run.headway+run.times[dock+1])*1000+1300;
  initial.step(.05,[0,0,false]);
  assert.equal(rider().mode,'walk');
  walkOff(initial);
  const paid=st.metro;
  assert.ok(Math.abs(paid.transfer.metres-initial.run.tracks[initial.dock].length)<1e-6);
  const position=st.pos.clone(), first=paid.exit.number;
  controls[1].onclick();
  assert.notEqual(paid.exit.number,first);
  assert.ok(paid.view.platformRoom.getObjectByName('metro-sign-exit').material.map.image.words.includes(String(paid.exit.number)));
  assert.ok(st.pos.distanceTo(position)<1e-5,'exit change must preserve the platform position');
  forward(Math.ceil(paid.path.edge*4)); await tick();
  forward(12);
  assert.ok(!paid.transfer && !paid.barrier.ticket && paid.z<paid.path.gate);
  st.camYaw=paid.yaw+Math.PI;
  forward(22); await tick();
  assert.equal(entries,initialEntries+1);
  forward(9);
  assert.ok(paid.canLift);
  controls[1].onclick();
  assert.ok(paid.lift);
  for(let j=0;j<900 && paid.lift;j++) paid.step(.05,[0,0,false]);
  assert.equal(paid.z,paid.path.stairEnd);
  paid.cancel();
  assert.equal(guests,null);
  // The island centre connects the two running directions without a new ticket.
  for(const [name,lane] of [['서울대입구',4.8],['독립문',-4.8],['창신',5.93]]) {
    enter(stations.findIndex(s=>s.name===name));
    approachGate(); await tick();
    const island=st.metro;
    while(island.z<island.path.edge-3.55) forward(1);
    const opposite=island.opposite;
    assert.ok(opposite);
    assert.ok(!island.doors.some(d=>d.platform===opposite),name+' duplicate stairs');
    assert.ok(!island.view.scene.getObjectByName('metro-opposite-exit'));
    if(name==='서울대입구') {
      assert.equal(opposite.next.name,'봉천');
      assert.equal(island.doors.length,0);
      assert.ok(!island.view.scene.getObjectByName('metro-transfer'));
    }
    const height=st.pos.y,paidBefore=entries;
    island.x=9.6; st.camYaw=island.yaw;
    forward(25);
    assert.equal(island.z,island.path.platform+1.09,'bench blocks walking into its seat pan');
    island.x=lane;
    for (let j=0;j<45 && island.platform!==opposite;j++) {
      const last=st.pos.clone();
      forward(1);
      if(j) assert.ok(st.pos.distanceTo(last)<.4);
      assert.ok(Math.abs(st.pos.y-height)<1e-6 && !island.cross,name+' level crossing');
    }
    assert.equal(island.platform,opposite);
    const eye=walk.camera.position;
    assert.ok(Math.hypot(eye.x-st.pos.x,eye.z-st.pos.z)>3,name+' camera stays across aisle');
    assert.equal(entries,paidBefore);
    assert.ok(!island.doors.some(d=>d.platform===island.opposite),name+' duplicate return stairs');
    closed='closed'; now+=1000;
    island.step(.05,[0,0,false]);
    assert.equal(island.view.train.visible,false);
    assert.deepEqual(system.departures(island.station,island.line.id),[]);
    closed=false; island.cancel();
  }
  // A successful read moves only that lane. No lateral shortcut through
  // a cabinet, no extra fare and no propulsion on a stationary passage.
  enter(stations.findIndex(s=>s.name==='서울대입구'));
  const gate=st.metro, n=entries;
  st.camYaw=gate.path.frame(gate.path.gate).yaw+Math.PI;
  gate.yaw=gate.path.frame(gate.path.gate).yaw;
  gate.z=gate.path.gate-1.53; gate.x=-pitch;
  forward(10); await tick();
  assert.equal(entries,n+1);
  assert.equal(gate.gateLane,-1);
  for(let j=0;j<6;j++) gate.step(.05,[0,1,true]);
  assert.ok(Math.abs(gate.x+pitch)<.24);
  // Two flaps to a lane, all in one instanced mesh.
  const leaves=gate.view.root.getObjectByName('metro-reader-flaps'), leaf=new THREE.Matrix4();
  assert.equal(leaves.count,10);
  for(let i=0;i<10;i++) {
    leaves.getMatrixAt(i,leaf);
    assert.equal(new THREE.Vector3().setFromMatrixColumn(leaf,0).length()<.05,i>>1===1);
  }
  forward(10);
  assert.equal(entries,n+1);
  assert.ok(gate.canLift);
  controls[1].onclick();
  for(const down of [true,false]) {
    let vertical=0;
    for(let j=0;j<900 && gate.lift;j++) {
      const prev=st.pos.clone();
      gate.step(.05,[0,0,false]);
      if(Math.abs(prev.y-st.pos.y)>.001) {
        assert.ok(Math.hypot(prev.x-st.pos.x,prev.z-st.pos.z)<.001,'lift must move vertically');
        vertical++;
      }
    }
    assert.ok(vertical>15 && !gate.lift);
    assert.equal(gate.z,down?gate.path.stairEnd:gate.path.landing-1.35);
    if(down) controls[1].onclick();
  }
  assert.equal(entries,n+1);
  gate.z=gate.path.platform-5;
  st.camYaw=gate.path.frame(gate.z).yaw+Math.PI;
  gate.yaw=gate.path.frame(gate.z).yaw;
  forward(1);
  const resting=gate.z;
  for(let j=0;j<20;j++) gate.step(.05,[0,0,false]);
  assert.equal(gate.z,resting);
  gate.cancel();
  console.log('[PASS] exit profiles, individual gate lanes, vertical lift round trip and stationary passage');
  console.log('[PASS] exit choice, fresh admission, paid lift, seat, island continuity and night service');
  // Line 2 has a second-floor public hall. Line 7 is beneath the
  // intersection. Neither route requires boarding the other line first.
  const konkuk=stations.find(s=>s.id==='konkuk');
  function konkukEntry(number) {
    const pin=konkuk._xe.find(a=>a.e[3]===number);
    enter(exits.findIndex(e=>Math.hypot(e.x-pin.x,e.z-pin.z)<.1));
    return st.metro;
  }
  for(const number of ['6','3']) {
    const before=entries,t=konkukEntry(number),q=t.path;
    const direction=number==='6'?1:-1;
    assert.equal(t.line.id,direction>0?'2':'7');
    const y=q.frame(q.hall).y;
    assert.ok((y-q.mouth.lip.y)*direction>3);
    assert.ok((q.frame(q.platform).y-y)*direction>3);
    assert.ok(q.route.length<55 && q.link.length<35);
    assert.ok(q.route.points.every((p,i,a)=>!i || (p.y-a[i-1].y)*direction>=-.001));
    if(direction>0) {
      const sides=t.room.mouths.map(m=>[m.exit.number,m.side]);
      assert.deepEqual(sides,[['1',0],['2',1],['5',1],['6',2]]);
      assert.equal(metroOpening[4],0);
    }
    approachGate();
    await tick();
    forward(Math.round((q.branches[0].z-t.z)*4));
    const ticket=t.barrier.ticket;
    // At high refresh rates a walking stride is shorter than 3 cm.
    for(let i=0;i<420 && !t.cross;i++) t.step(1/120,[0,-q.branches[0].side,false]);
    assert.ok(t.cross && t.cross.link.length<250);
    assert.ok((t.cross.link.points.at(-1).y-y)*direction<0);
    forward(Math.ceil(t.cross.link.length*4)+2);
    assert.equal(t.line.id,direction>0?'7':'2');
    assert.equal(t.barrier.ticket,ticket);
    assert.equal(entries,before+1);
    t.cancel();
  }
  // A forward step at the end wall must not send the walker back
  // into exit 2 when the camera faces the gate up to rounding error.
  {
    const t=konkukEntry('2');
    for(let i=0;i<1400 && t.z<t.path.hall;i++) t.step(1/60,[1,0,true]);
    assert.ok(t.z>=t.path.hall);
    assert.ok(!t.hideSelf,'camera can trail the passenger into a side door');
    assert.ok(walk.camera.getWorldDirection(new THREE.Vector3()).y>-.7,'look ahead into the concourse');
    // First person: the eye is the passenger's own, and the body is not drawn.
    globalThis.__game={...globalThis.__game,cj:{fp:true}};
    t.step(.001,[0,0,false]);
    assert.ok(!t.swapView() && t.hideSelf && Math.abs(walk.camera.position.distanceTo(st.pos)-1.62)<1e-6,'first person in the hall');
    globalThis.__game.cj.fp=false;
    t.step(.001,[0,0,false]);
    assert.ok(!t.hideSelf && walk.camera.position.distanceTo(st.pos)>1.7,'third person again');
    st.camYaw=t.yaw+Math.PI;
    const x=t.x;
    for(let i=0;i<8;i++) t.step(1/60,[1,0,true]);
    assert.ok(t.z>=t.path.hall && t.x<x-.5);
    t.cancel();
  }
  // Cross the whole public room by foot and use a different end wall.
  {
    const before=entries, t=konkukEntry('6');
    forward(Math.ceil(t.path.route.length*4)+24);
    const target=t.room.mouths.find(m=>m.exit.number==='5');
    st.camYaw=t.yaw+Math.PI;
    for(let i=0;i<600 && t.path.mouth!==target;i++) t.step(.05,[0,-1,true]);
    assert.equal(t.path.mouth,target);
    st.camYaw=t.yaw;
    forward(Math.ceil(t.path.route.length*4)+10);
    assert.ok(!st.metro && st.pos.distanceTo(target.lip)<1.4);
    assert.equal(entries,before);
  }
  console.log('[PASS] Konkuk upper and lower halls, both paid branches and free walk from 6 to 5');
  // Check the entire menu of physical paths, including both ranks of
  // openings at four and five-line interchanges. Each walk starts outside.
  let choices=0;
  for(const station of stations) {
    if(station.lines.length<2 || sample && !['김포공항','공덕','신도림','금정','왕십리'].includes(station.name)) continue;
    const seen=new Set();
    for(let i=0;i<owners.length;i++) {
      if(owners[i]!==station) continue;
      const pin=i<stations.length ? station.exits[0] : station._xe.find(a=>Math.hypot(a.x-exits[i].x,a.z-exits[i].z)<.1)?.e;
      const from=entryLine(station,pin?.[3],pin);
      const bank=station.id==='ov-028' && pin?.[3]==='7'?'level':from;
      if(seen.has(bank)) continue;
      seen.add(bank);
      for(const id of station.lines) {
        if(id===from) continue;
        const label=station.name+' '+from+' to '+id;
        now=20000;
        enter(i);
        const t=st.metro, path=t.path;
        assert.equal(t.line.id,from,label);
        assert.equal(path.branches.length,station.lines.length-1,label);
        const b=path.branches.find(d=>d.id===id);
        assert.ok(b && b.z+1.15<path.landing,label);
        approachGate();
        await tick();
        const before=entries,ticket=t.barrier.ticket;
        forward(Math.round((b.z-t.z)*4));
        for(let j=0;j<36 && !t.cross;j++) t.step(.05,[0,-b.side,true]);
        assert.ok(t.cross?.p===b,label);
        const link=t.cross.link;
        const first=link.points.find(p=>p.step);
        assert.equal(Math.sign(first.y-b.a.y),Math.sign(b.rise),label);
        const limit=Math.ceil(link.length*4)+1;
        for(let j=0;j<limit && t.cross;j++) {
          const prev=st.pos.clone();
          forward(1);
          assert.ok(prev.distanceTo(st.pos)<.65,label);
        }
        assert.equal(t.line.id,id,label);
        assert.equal(t.barrier.ticket,ticket,label);
        assert.equal(entries,before,label);
        choices++;
        t.cancel();
      }
    }
  }
  console.log('[PASS] gate to connecting platform without an intermediate stop',choices);
  let sites=0;
  for (const s of stations) {
    if (s.lines.length<2 || sample && !['공덕','시청','서울역','왕십리','수서','김포공항','대곡','부평','기흥'].includes(s.name)) continue;
    now=20000;
    enter(s._i);
    const t=st.metro;
    approachGate();
    await tick();
    const before=entries;
    assert.ok(t.barrier.ticket);
    while(t.z<t.path.edge-3.55) forward(1);
    assert.equal(t.doors.length>0,true,s.name);
    const door=t.doors[0],original=t.line.id;
    if (!sites) sideways(t,door,true);
    for (const entry of t.doors) {
      sideways(t,entry);
      sideways(t,t.doors.find(p=>p.id===original));
    }
    assert.equal(entries,before);
    assert.ok(t.barrier.ticket && !t.transfer);
    sites++;
    t.cancel();
  }
  console.log('[PASS] walk between platforms and return with one ticket',sites);
  // Load outside-capital entrances through the same lazy path as the game.
  scene.userData.metroData=json('props-ext/regional-metro.json');
  velVec.set(0,0,0);
  system.update(.05,st.pos);
  for(let i=0;i<100 && !system.rail.stations[9].connection;i++) await tick();
  const hubs=system.rail.stations.filter(s=>s.hub.metroId);
  function walkToConnection(t) {
    const p=t.room.connection;
    assert.ok(p,t.station.name+' has a transfer door');
    const preview=t.view.scene.getObjectByName('metro-hub-approach');
    assert.ok(preview?.visible,t.station.name+' has a passage before crossing');
    const floor=preview.geometry.attributes.position;
    assert.ok(floor.count && floor.array.every(Number.isFinite));
    st.camYaw=t.yaw+Math.PI;
    const goal=p.side?p.z:t.path.hall+1;
    for(let n=0;n<150 && Math.abs(goal-t.z)>.13;n++) t.step(.05,[Math.sign(goal-t.z),0,true]);
    for(let n=0;n<200 && !t.cross && Math.abs(p.x-t.x)>.13;n++) t.step(.05,[0,Math.sign(t.x-p.x),true]);
    if(!p.side) for(let n=0;n<20 && !t.cross;n++) t.step(.05,[-1,0,true]);
    assert.ok(t.cross?.public,t.station.name+' transfer at '+t.x+','+t.z+' to '+p.x+','+p.z);
    assert.ok(!preview.visible,'no duplicate passage under the active mesh');
    passes=[];
    t.draw();
    assert.deepEqual(passes,[t.view.scene,t.cross.scene],'respect the door frame until the camera enters');
    assert.ok(walk.renderer.autoClear && person.parent===scene);
    passes=null;
    return t.cross.link;
  }
  let passages=0;
  for(const s of hubs) {
    assert.equal(s.connection?.id,s.hub.metroId,s.name);
    assert.equal(s.connection.connection.id,s.id);
    if(sample && !['서울','수서','부산'].includes(s.name)) continue;
    const {exitX:x,exitZ:z,exitYaw:a}=s;
    st.pos.set(x-2.48*Math.sin(a),0,z-2.48*Math.cos(a));
    velVec.set(2*Math.sin(a),0,2*Math.cos(a));
    system.refreshHeights(st.pos);
    system.update(.05,st.pos);
    const start=st.metro,count=entries;
    forward(Math.ceil((start.path.hall+.7-start.z)*4));
    walkToConnection(start);
    forward(5);
    for(let i=0;i<8 && start.cross;i++) start.step(.05,[-1,0,true]);
    assert.ok(!start.cross && st.metro===start);
    for(const target of [s.connection,s]) {
      const link=walkToConnection(st.metro);
      const steps=Math.ceil(link.length*4);
      forward(steps-12);
      const trip=st.metro, far=walk.camera.far;
      assert.ok(trip.cross.to.view.root.visible,'arrival hall visible through the transfer door');
      assert.ok(trip.cross.far<far);
      passes=[];
      trip.draw();
      assert.deepEqual(passes,[trip.cross.to.view.scene,'depth',trip.cross.scene]);
      passes=null;
      assert.equal(walk.camera.far,far,'restore the street camera after the foreground pass');
      forward(12);
      assert.equal(st.metro?.station.id,target.id,s.name);
      assert.equal(entries,count);
      assert.ok(!st.metro.barrier.ticket);
      forward(7);
    }
    st.camYaw=st.metro.yaw+Math.PI;
    approachGate();
    await tick();
    assert.equal(entries,count+1);
    st.metro.cancel();
    passages++;
  }
  console.log('[PASS] public concourse round trips and admission',passages);

  const seoul=system.rail.stations[0];
  const beforeDoors=entries;
  for(const offset of [-20,-10,0,10,20]) {
    st.pos.set(seoul.exitX+2.48,0,seoul.exitZ+offset);
    velVec.set(-2,0,0);
    system.refreshHeights(st.pos);
    system.update(.05,st.pos);
    const t=st.metro;
    assert.equal(t?.path.mouth.x,offset);
    assert.equal(t.room.mouths.length,5);
    assert.ok(t.view.root.getObjectByName('seoul-east-concourse'));
    forward(Math.ceil((t.path.hall+.2-t.z)*4));
    assert.ok(Math.abs(t.x-offset)<.5 && t.z>=t.path.hall);
    assert.ok(Math.abs(st.pos.y-t.path.mouth.lip.y-seoul.hub.rise)<.01);
    const rows=()=>mapParts.get('#sm-list').children;
    const lines=()=>mapParts.get('#sm-lines').children;
    const search=mapParts.get('search');
    if (!offset) {
      system.toggleModal(true);
      assert.equal(rows().length,system.rail.stations.length);
      lines().find(b=>b.textContent==='KTX 경부선').onclick();
      search.value='광명';
      search.oninput();
      assert.equal(rows().length,1);
      system.toggleModal(false);
    }
    st.camYaw=t.yaw;
    forward(190);
    assert.ok(!st.metro && Math.abs(st.pos.z-seoul.exitZ-offset)<.55);
    if (!offset) {
      system.toggleModal(true);
      assert.equal(rows().length,stations.length,'Leave the station with the entire surface directory');
      assert.equal(search.value,'');
      lines()[1].onclick();
      search.value='서울';
      search.oninput();
      const filtered=rows().map(row=>row.dataset.station);
      assert.ok(filtered.length && filtered.length<stations.length);
      system.toggleModal(false);
      system.toggleModal(true);
      assert.equal(search.value,'서울');
      assert.equal(lines()[1].className,'sm-pill on');
      assert.deepEqual(rows().map(row=>row.dataset.station),filtered);
      system.toggleModal(false);
    }
    assert.equal(entries,beforeDoors);
  }
  console.log('[PASS] five glazed Seoul Station doors share one unpaid hall');

  // Walk a side bay in each orientation, including a descending SRT hall.
  for(const s of system.rail.stations.filter(s=>['부산','광명','수서','경주'].includes(s.name))) {
    const {exitX:x,exitZ:z,exitYaw:a,hub:{plan}}=s;
    const sin=Math.sin(a),cos=Math.cos(a);
    // Check the far side next to Busan's southern stair as well.
    for(const offset of s.name==='부산'?plan.doors:plan.doors.slice(-1)) {
      st.pos.set(x-2.48*sin+offset*cos,0,z-2.48*cos-offset*sin);
      velVec.set(2*sin,0,2*cos);
      system.refreshHeights(st.pos);
      system.update(.05,st.pos);
      const t=st.metro;
      assert.equal(t?.path.mouth.x,offset,s.name);
      forward(Math.ceil((t.path.hall+.12-t.z)*4));
      assert.ok(t.z>=t.path.hall && Math.abs(t.x-offset)<.55,s.name);
      assert.ok(Math.abs(st.pos.y-t.path.mouth.lip.y-s.hub.rise)<.01,s.name);
      st.camYaw=t.yaw;
      forward(180);
      assert.ok(!st.metro,s.name);
      assert.ok(Math.abs((st.pos.x-x)*cos-(st.pos.z-z)*sin-offset)<.55,s.name);
      assert.equal(entries,beforeDoors);
    }
  }
  console.log('[PASS] raised, level and underground mainline side doors');
  assert.deepEqual(railKm,[],'urban journeys do not enter the express log');
  let intercityTrips=0;
  assert.equal(system.rail.stations.length,63);
  for(const s of system.rail.stations) {
    if(s.name!=='서울') {
      const plan=s.hub.plan;
      assert.ok(plan && plan.width>=plan.front && plan.height>=4,s.name);
      assert.equal(plan.doors[0],0,s.name);
      for(const x of plan.doors) {
        assert.ok(Math.abs(x)+3.2<plan.front/2,s.name);
        assert.equal(plan.doors.filter(u=>Math.abs(x-u)<6.2).length,1,s.name);
      }
    }
    if(sample && !['서울','수서','영등포','천안아산','부산'].includes(s.name)) continue;
    now=20000;
    const {exitX:x,exitZ:z,exitYaw:a}=s;
    st.pos.set(x-2.48*Math.sin(a),0,z-2.48*Math.cos(a));
    velVec.set(2*Math.sin(a),0,2*Math.cos(a));
    const previousBoxes=realBoxes;
    if(s.name==='부산') realBoxes=true;
    system.refreshHeights(st.pos);
    system.update(.05,st.pos);
    realBoxes=previousBoxes;
    assert.equal(st.metro?.station.id,s.id,s.name);
    const t=st.metro;
    const doors=scene.getObjectByName('rail-entrance').getObjectsByProperty('name','rail-sliding-door');
    const inside=t.view.root.getObjectsByProperty('name','rail-sliding-door');
    assert.equal(doors.length,t.room.mouths.length*2,s.name);
    assert.equal(inside.length,doors.length,s.name);
    if(s.name==='부산') {
      const hall=scene.getObjectByName('rail-entrance').getObjectByName('rail-hall-'+s.id);
      assert.equal(doors.length,10);
      assert.equal(hall.getObjectsByProperty('name','metro-sign-rail-entry').length,5);
      assert.equal(hall.getObjectByName('metro-sign-rail-name'),undefined,'name already on the glass hall');
      assert.ok(t.view.root.getObjectByName('metro-sign-rail-name'),'keep the view back out of the hall');
      const span=new THREE.Box3().setFromObject(hall.clone());
      assert.ok(span.min.x> -17.25 && span.max.x<17.25,'both plaza stairs clear of wing walls');
      assert.ok(span.max.y<4.5,'no extra upper floor below the landmark');
    }
    if(s.hub.plan) {
      assert.deepEqual(t.room.mouths.map(m=>m.x),s.hub.plan.doors,s.name);
      assert.ok(t.view.root.getObjectByName('rail-hall-'+s.id),s.name);
    }
    for(const door of doors) {
      const {material}=door.children[0];
      assert.ok(material.transparent && !material.depthWrite && material.opacity<.4,s.name);
    }
    assert.equal(t.path.branches.length,s.lines.length-1,s.name);
    const count=entries;
    if(s.name==='서울') {
      const branch=t.path.branches.find(p=>p.id==='M1');
      approachGate();
      await tick();
      forward(Math.round((branch.z-t.z)*4));
      for(let j=0;j<36 && !t.cross;j++) t.step(.05,[0,-branch.side,true]);
      assert.equal(t.cross?.p,branch);
      forward(Math.ceil(t.cross.link.length*4)+1);
      assert.equal(t.line.id,'M1');
      // Walk from the side entrance onto the centre door axis.
      st.camYaw=t.yaw+Math.PI;
      for(let j=0;j<70 && Math.abs(t.x)>.13;j++) t.step(.05,[0,Math.sign(t.x),true]);
    }
    await board();
    assert.ok(t.run.id.startsWith('ic'));
    assert.equal(t.run.platforms[t.dock].openAir,!s.underground);
    const track=t.run.tracks[t.dock];
    const limit={ktx:1225,srt:1225,mugunghwa:600}[t.line.brand]/3.6;
    assert.ok(Math.abs(track.sample(track.duration/2).speed-Math.min(limit,Math.sqrt(ACCEL*track.length)))<1e-8);
    // The review records straight-line kilometres once per express boarding, at walk-off.
    const dest=t.run.order[t.dock+1], route=t.line.id+' '+s.name+' → '+dest.name;
    const express=t.line.brand==='ktx' || t.line.brand==='srt';
    const metres=Math.hypot(dest.x-s.x,dest.z-s.z);
    travel(t);
    assert.equal(t.ride.index,t.dock+1);
    assert.equal(railKm.length,0,route+' still on board with doors open');
    walkOff(t);
    assert.equal(railKm.length,express?1:0,route+' walk-off count');
    if(express) assert.ok(Math.abs(railKm[0]*1000-metres)<.001,route+' station-to-station km');
    if(s.name==='서울') {
      const arrival=st.metro, before=settled.length;
      assert.equal(arrival.station.name,'영등포');
      forward(Math.ceil(arrival.path.edge*4));
      assert.ok(arrival.settle.pending);
      await tick();
      forward(10);
      assert.equal(settled.length,before+1);
      assert.ok(!arrival.transfer);
      forward(10);
      const link=walkToConnection(arrival);
      forward(Math.ceil(link.length*4)+7);
      assert.equal(st.metro.station.id,'ov-030');
      assert.equal(entries,count+1);
      st.camYaw=st.metro.yaw+Math.PI;
      const metroRide=await board();
      assert.equal(entries,count+2);
      assert.ok(!metroRide.station.intercity);
      metroRide.cancel();
    } else {
      await exitStation();
      assert.equal(entries,count+1);
    }
    assert.equal(railKm.length,express?1:0,route+' no extra entry on exit or metro transfer');
    railKm.length=0;
    // The fare goes by the places of both stations in the stopping order of the line.
    const stop=k=>system.rail.lines[t.line.id].indices.indexOf(k._i-2000),[from,to]=[s,t.run.order[t.dock+1]].map(stop);
    assert.deepEqual(priced,[[t.line.id,from,to]],s.name);
    assert.ok(from>=0 && Math.abs(from-to)===1,s.name);
    assert.deepEqual([told[0],...told[1].slice(0,2)],[t.line.id,from,to],s.name);
    assert.deepEqual([told[1].length,told[2][0]],[t.run.order.length-t.dock,s.name],s.name);
    intercityTrips++;
  }
  console.log('[PASS] intercity entrance, platform, boarding, ride and exit',intercityTrips);
  console.log('[PASS]',tested,'stairs,',rides,'station trips, walk-off, exit fare, transfer, terminal and 30 laps');
} finally {
  Date.now=clock;
  if(previousGame===undefined) delete globalThis.__game;
  else globalThis.__game=previousGame;
  system.dispose();
}
