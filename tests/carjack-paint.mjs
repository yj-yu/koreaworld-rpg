// Real traffic and fleet meshes, independent of the WebGL renderer.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { loadGlbGeometries } from '../src/glb-lite.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { createTrafficManager } from '../src/traffic/index.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { WORLD_STATIC } from '../scripts/lib/world-static.mjs';
import { setFleetSpecs } from '../src/fleet/specs.js';

const base = new URL('../public/', import.meta.url);
const read = name => fs.readFileSync(new URL(name,base));
globalThis.fetch = async url => {
  const path = String(url).replace('fleet-core','fleet-pack');
  if (!path.endsWith('.fmb') && !path.endsWith('models/seoul-bus.glb') && !/data\/(traffic-parts|fleet-meta)\.json$/.test(path)) return new Response(null,{ status:404 });
  return new Response(read(path));
};
const scene = new THREE.Scene(), person = new THREE.Group();
const st = { pos:new THREE.Vector3(), mode:'walk', vy:0, yaw:0, onGround:true, camYaw:0, camPitch:.3,
  car:{pos:new THREE.Vector3(100,0,100),yaw:0,speed:0} };
const opts = { scene, st, heightAt:()=>0, coverAt:()=>0, coll:{push:()=>null,roadAt:()=>0} };
setFleetSpecs(WORLD_STATIC.fleetSpecs);
(await import('../src/fleet/exterior.js')).setPlateFinish(JSON.parse(read('data/streamer-shaders.json')).plate);
setTrafficMeta(JSON.parse(read('data/traffic-meta.json')));
await loadTrafficPack('models/traffic-pack.fmb');
const busGeo=(await loadGlbGeometries('models/seoul-bus.glb')).bus;
const traffic = createTrafficManager({...opts, manifest: JSON.parse(read('chunks/manifest.json')), busLines: WORLD_STATIC.busLines });
const el=()=>({style:{},classList:{contains:()=>false},append(){},appendChild(){},blur(){},
  getContext:()=>new Proxy({getTransform:()=>({e:0})},{get:(o,k)=>o[k]||(()=>{})})});
globalThis.document={createElement:el,body:el(),head:el(),getElementById:()=>null,baseURI:base.href};
globalThis.localStorage={getItem:()=>null,setItem(){}};
globalThis.addEventListener=()=>{};
globalThis.dispatchEvent=()=>{};
const {createFleetManager,loadFleetPack}=await import('../src/fleet/index.js');
await loadFleetPack('models/fleet-pack.fmb');
const fleet=createFleetManager({...opts,onToast(){},clampWorld(){}});
const agents=[];
globalThis.window={ __game: {traffic:{agents}, fleet,scene} };
const {createCarjack}=await import('../public/carjack/carjack.js');
const keys = new Set();
const cj=createCarjack({...opts,THREE,keys,camera:new THREE.PerspectiveCamera(),velVec:new THREE.Vector3(),toast(){},
  getPerson:()=>person,setMode:m=>{st.mode=m;},surfaceAt:()=>0});
for(let i=0;i<20;i++) await new Promise(r=>setTimeout(r,10)); // parts.js and its data load in the background
const step=()=>cj.update(.05);
const exterior=()=>fleet.root.children.find(o=>o.isInstancedMesh);
function take(ag) {
  st.seat=null;
  st.mode='walk';
  st.pos.set(1.65,0,.25);
  st.car.pos.set(100,0,100);
  agents[0]=ag;
  ag.active=true; ag.respawn=0;
  ag.edge={id:7};
  ag.motion.fill(0);
  ag.wp=.375; ag.im.sigA[ag.slot]=4.375;
  assert.ok(cj.f());
  for(let i=0;i<160 && !ag.respawn;i++) step(); // round the bumper to a bus's front door takes longer
  assert.ok(ag.respawn);
  const m=exterior();
  assert.ok(m,ag.kind+' lost its traffic exterior');
  return m;
}
// Cutting the windscreen can finish long after the driver has taken the wheel.
const {createPanes}=await import('../public/carjack/occupants.js');
{
  const source=traffic.agents.find(a=>a.kind==='swat').im.rIM;
  const shell=new THREE.InstancedMesh(source.geometry.clone(),source.material,1);
  const original=shell.geometry;
  const live=new THREE.InstancedBufferAttribute(new Float32Array([8]),1);
  original.setAttribute('aSig',live);
  const panes=createPanes(THREE,Infinity);
  assert.ok(panes.show(shell,'swat'));
  assert.ok(shell.geometry.attributes.position.count>original.attributes.position.count,'new vertices around the windows');
  assert.ok(shell.geometry.attributes.aSig===live,'the cut body keeps the live per-instance signal');
  live.setX(0,16);
  assert.equal(shell.geometry.attributes.aSig.getX(0),16);
  panes.hide();
  assert.ok(shell.geometry===original && original.attributes.aSig===live);
  shell.dispose(); original.dispose();
}
const sedan=traffic.agents.find(a=>a.kind==='sedan' && a.slot===1);
const car=take(sedan);
const color=(m,slot=0)=>{const c=new THREE.Color();m.getColorAt(slot,c);return c.toArray();};
const sig=m=>m.geometry.attributes.aSig.array[0];
const EMPTY=32*2048; // while nobody of mine drives it, the row says that the painted driver is gone (traffic-ext/car-door.js)
const model=()=>fleet.root.children.find(o=>o.userData.fleetId===fleet.currentId);
function verify(ag,m,source=ag.im.rIM,row=ag.slot) {
  if (ag.kind === 'sedan') assert.ok(source.geometry.attributes.aCoat.array.includes(-7));
  assert.equal(fleet.currentId, ag.kind==='ambulance' ? 'ambulance' : ag.model);
  assert.equal(model().visible,false);
  assert.ok(m.visible && m.count===1 && m.rotation.y===Math.PI);
  assert.equal(m.material,source.material,'keep the live wheel and lamp shader');
  assert.equal(sig(m)%EMPTY,32*row+4.375,'copy wheel phase, brake light and row');
  assert.deepEqual(color(m),color(ag.im,ag.slot),'exact linear RGB or packed livery');
  for(const k of ['position','color','aCoat']) if(source.geometry.attributes[k])
    assert.deepEqual(m.geometry.attributes[k].array,source.geometry.attributes[k].array);
  assert.notEqual(m.geometry.attributes.aSig,source.geometry.attributes.aSig);
}
function drive() {
  for(let i=0;i<160 && cj.busy;i++) step();
  assert.equal(st.mode,'drive');
  step();
  assert.ok(sig(exterior())<EMPTY,'the seat is taken while I drive');
}
verify(sedan,car);
const original=color(car), old=model();
assert.notEqual(new THREE.Color().fromArray(original).getHex(),0xffffff);
sedan.im.setColorAt(sedan.slot,new THREE.Color(0xff3300));
sedan.im.sigA[sedan.slot]=0;
sedan.wp=0;
step();
assert.deepEqual(color(car),original);
assert.equal(sig(car),EMPTY+32*sedan.slot+4.375,'no painted driver behind the open door');
// the driver door opens on the traffic look itself: the stolen car keeps its street geometry and colour, and only the
// door triangles (found from the fleet model's door-0 part) swing out on their own draw that shares the vertex data
const idx0=sedan.im.geometry.index.count;
let leaf=null;
for(let i=0;i<40 && !(leaf && leaf.matrix.elements[0]<.999);i++){ step(); leaf=car.getObjectByName('carjack-door'); }
assert.ok(leaf && car.visible && !old.visible,'street look with its own door while it opens');
assert.equal(leaf.material,car.material,'door keeps the street shader');
assert.equal(leaf.geometry.attributes.position,car.geometry.attributes.position,'door shares the street vertices');
assert.deepEqual(color(leaf),original,'door keeps the car colour');
assert.ok(leaf.geometry.index.count>=60 && leaf.geometry.index.count+car.geometry.index.count===idx0,'door triangles move from the body to the door');
assert.ok(leaf.matrix.elements[0]<.999,'driver door swings out');
drive();
await import('../public/carjack/driver-cabins.js'); step(); await new Promise(r => setTimeout(r, 20)); // 실내는 차를 몰 때 받는다
cj.setFp(true); step();
assert.ok(!car.visible && !model().visible);
fleet.selectVehicle(sedan.model,true); step();
assert.ok(old.visible && !model().visible && !car.visible,'repair or async fleet replacement');
cj.setFp(false); step();
assert.equal(exterior(),car);
assert.deepEqual(color(car),original);
assert.ok(car.visible && !model().visible);
const signal=sig(car);
keys.add('KeyS'); st.car.speed=4; st.car.pos.z+=.6; step();
assert.equal(Math.floor(sig(car))%32,4,'braking');
assert.notEqual(sig(car)%1,signal%1,'wheels rotate');
keys.clear(); st.car.speed=0;
const shared=car.material, donor=color(sedan.im,sedan.slot);
cj.repaint(); step();
assert.notDeepEqual(color(car),original);
assert.deepEqual(color(sedan.im,sedan.slot),donor);
assert.equal(car.material,shared);
let disposed=0;
car.geometry.addEventListener('dispose',()=>disposed++);
fleet.selectVehicle('suv_c',true); step();
assert.equal(disposed,1);
assert.ok(!exterior() && model().visible);
const kinds=new Set();
for(const ag of traffic.agents) {
  if(kinds.has(ag.kind)) continue;
  kinds.add(ag.kind);
  const m=take(ag);
  verify(ag,m);
  drive();
  if(ag.police) {
    if (!fleet.sirenOn) fleet.toggleSiren();
    const phases=new Set();
    for(let i=0;i<10;i++) { step(); phases.add(Math.floor(sig(m))%32); }
    assert.deepEqual(phases,new Set([8,16]));
    fleet.toggleSiren();
  }
  assert.equal(fleet.root.children.filter(o=>o.isInstancedMesh).length,1);
}
assert.ok(kinds.has('greenBus') && kinds.has('taxi') && kinds.has('enforce') && kinds.has('ambulance'));
// On low-end devices both bus lines share two detailed slots. Only
// vehicles present in that compacted list should use the GLB source.
const bus=traffic.agents.find(a=>a.kind==='greenBus' && a.slot===1);
const r=bus.im.rIM;
busGeo.busRows=[0,12];
const slots=new Float32Array([0,32*bus.bi]);
busGeo.setAttribute('aSig',new THREE.InstancedBufferAttribute(slots,1));
const hi=bus.im.hiIM=new THREE.InstancedMesh(busGeo,r.material,2);
hi.sigA=slots;
verify(bus,take(bus),hi,bus.bi);
drive();
hi.count=1;
verify(bus,take(bus),r,bus.slot);
drive();
fleet.selectVehicle('sedan_l',true);
step();
assert.ok(!exterior() && model().visible);
st.mode='walk';
console.log('[PASS] Carjack exterior and independent paint',kinds.size,'traffic models');
