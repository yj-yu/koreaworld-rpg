// Two small height windows decoded at the station, 106130..106180 east,
// 161160..161220 south at 10 m intervals. Keep the same datum on each
// side of tile arrival. The controller always starts on the public side.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { Group, Scene, Vector3 } from 'three';
import { railEntrances } from '../public/metro/rail-entry.js';
import '../scripts/lib/world-static.mjs';
import { ChunkCollider, sampleTri } from '../src/streamer.js';
import { terracePads } from '../src/korea-stream.js';
import { createWalking } from '../src/walking.js';
import { railNetwork } from '../public/metro/intercity.js';
import { railDoors } from '../public/metro/rail-hubs.js';
import { shift } from '../public/metro/metro-rail.js';
import { entrancePoint } from '../public/metro/metro-path.js';

const read = p => JSON.parse(readFileSync('public/' + p + '.json'));
const { origin } = read('chunks/manifest');
const { cfg:{pads} } = read('data/korea-atlas');
const id = 'station-ktx-gimcheon-gumi', catalog = read('data/landmarks-meta');
catalog.meta = catalog.meta.filter(e => e.id === id);
globalThis.fetch = async () => Response.json(catalog);
globalThis.document = {createElement:()=>({getContext:()=>({
  fillRect(){}, createLinearGradient:()=>({addColorStop(){}})
})})};
const { createLandmarkManager } = await import('../src/landmarks/index.js');
const rail = railNetwork(origin).stations.find(s => s.id === 'rail-5');
const doors = railDoors({s:rail, ...rail.hub.front, scale:1});
assert.equal(rail.name,'김천구미');
assert.deepEqual(doors.map(d => d.offset),[0,9]);
const lips = doors.map(e => shift(e,0,-2.6));
const fine = [
  67,66.9,66.9,67,67.3,67.8, 67.3,67,67.1,67.5,67.8,67.9,
  67.4,67,67.1,67.6,68,68, 67.3,67,67.1,67.6,68,67.9,
  67.2,67,67.1,67.6,68,67.9, 67,67,67.1,67.4,67.7,67.6,
  67,67,67,67.1,67.1,67.1,
];
const overview = [
  70.6,70.8,71,71.1,71.3,71.5, 70.7,70.8,71,71.2,71.3,71.5,
  70.7,70.9,71,71.2,71.4,71.5, 70.7,70.9,71.1,71.2,71.4,71.6,
  70.8,70.9,71.1,71.3,71.4,71.6, 70.8,70.9,71.1,71.3,71.5,71.6,
  70.8,71,71.1,71.3,71.5,71.6,
];
const N = 105, cover = new Uint8Array(N*N), mesh = new Float32Array(N*N);
const heightAt = (x,z) => sampleTri(mesh,N,N,105980,160980,10,x,z,cover);
const coll = new ChunkCollider();
const lm = createLandmarkManager({scene:new Scene(),origin,heightAt,coll,hasTerrainAt:()=>true});
const e = lm.get(id);
e.retryAt = Infinity;
const floor = (x,z,y,step) => Math.max(heightAt(x,z),lm.platformAt(x,z,y,step));
const noop = () => {};
let walks = 0, peak = 0;
for (const missing of [true,false]) {
  mesh.fill(missing ? 71.1 : 67.1);
  (missing ? overview : fine).forEach((h,i) => { mesh[(18 + Math.floor(i/6))*N + 15 + i%6] = h; });
  const centre = heightAt(e.x,e.z), original = mesh.slice();
  terracePads(106,161,mesh,cover,new Uint8Array(N*N).fill(+missing),pads);
  assert.equal(heightAt(e.x,e.z),centre,'station origin moved');
  e.demSynced = false;
  lm.update({x:e.x,z:e.z});
  const datum = heightAt(lips[0].x,lips[0].z);
  assert.ok(Math.abs(datum-centre)<.01);
  for (let i=0; i<mesh.length; i++) if (mesh[i]!==original[i]) {
    assert.ok(Math.abs(mesh[i]-original[i])<.71,'excessive cut or fill');
    for (const j of [i+1,i-1,i+N,i-N]) assert.ok(Math.abs(mesh[j]-mesh[i])<.71,'steep edge');
  }
  // The six canopy posts sit outside the building footprints. Test their
  // centres and the gap to both door lanes, including the outer row.
  const c=Math.cos(-.3571), s=Math.sin(-.3571);
  for (const x of [-20.6,-12.6,-4.6]) for (const z of [-37,-29]) {
    const p={x:e.x+4.8+c*x+s*z,z:e.z-.8-s*x+c*z};
    assert.ok(coll.hits(p,.01),'missing canopy post '+[x,z]);
    const ground=heightAt(p.x,p.z)-e.y;
    assert.ok(ground>-1 && ground<.96,'floating or buried post '+[x,z]);
    for(const sign of [-1,1]) {
      const q=shift({...p,yaw:-.3571},sign*.52,0);
      assert.ok(!coll.hits(q,.35),'wide canopy post '+[x,z]);
    }
  }
  // Beyond the six connector columns are two parallel walks, each with
  // seventeen 25 cm square posts. Both automatic doors face these rows.
  const place=(x,z)=>({x:e.x+4.8+c*x+s*z,z:e.z-.8-s*x+c*z});
  const local=p=>[c*(p.x-e.x-4.8)-s*(p.z-e.z+.8),s*(p.x-e.x-4.8)+c*(p.z-e.z+.8)];
  for (const z of [-52,-40.7]) for (let i=0;i<17;i++) {
    const x=-87+7.1*i;
    assert.ok(coll.hits(place(x,z),.01),'missing covered walk post '+[i,z]);
    for (const d of [-.52,.52]) assert.ok(!coll.hits(place(x+d,z),.35),'wide covered walk post');
  }
  // Three inclined supports lean away from the wall at pedestrian height.
  for (const x of [-23.85,-9.75,4.35]) {
    for (const z of [-25.4,-25.86]) assert.ok(coll.hits(place(x-.04,z),.02),'missing raked post');
    for (const d of [-.86,.86]) assert.ok(!coll.hits(place(x+d,-25.7),.35),'wide raked post');
  }
  // Sample both edges and the centre of the 15.8 m road at the front.
  const streetA=[106240.8984375,161173.703125], streetB=[106034.703125,161095.5];
  const dx=streetB[0]-streetA[0], dz=streetB[1]-streetA[1], roadLength=Math.hypot(dx,dz);
  for (let i=0;i<=220;i++) for (const w of [-7.9,0,7.9]) {
    const x=streetA[0]+dx*i/220-w*dz/roadLength,z=streetA[1]+dz*i/220+w*dx/roadLength;
    assert.ok(!coll.hits({x,z},1.18),'station reaches the carriageway');
  }
  // Walk in from the street, touch the post one metre left of the first
  // door, step back, walk around it and return along the centre line.
  for (const run of [false,true]) for (const [i,lip] of lips.entries()) {
    const [axis,to]=local(lip), start=place(axis,-64.3);
    const pos=new Vector3(start.x,heightAt(start.x,start.z),start.z);
    const st={pos,vy:0,yaw:0,walkPhase:0,onGround:true,mode:'walk',camYaw:0};
    const person=new Group(), keys=new Set(run ? ['KeyW','ShiftLeft'] : ['KeyW']);
    for (const joint of ['la','ra','ll','rl']) person.userData[joint]=new Group();
    const {updateWalk}=createWalking([coll,st,{},{},keys,new Vector3()],
      [heightAt,floor,noop,()=>person,noop,noop,noop], {t:[],lsK:[]});
    const dt=run ? .05 : 1/30, stride=(run?5:1.4)*dt;
    const go=(x,z,stop)=>{
      const target=place(x,z);
      const distance=()=>Math.hypot(pos.x-target.x,pos.z-target.z);
      for (let k=Math.ceil(distance()/stride)+3;k>0;k--) {
        const d=distance();
        if (d<stride*.55) break;
        st.camYaw=Math.atan2(pos.x-target.x,pos.z-target.z);
        updateWalk(dt);
        assert.ok(st.onGround,'left the walk surface');
        if (stop!=null && d-distance()<stride*.4) {
          const [u,v]=local(pos);
          assert.ok(Math.abs(u-x)<.04 && Math.abs(v-stop+.485)<.02,'post contact outside the mesh');
          return;
        }
      }
      assert.ok(stop==null && distance()<stride*.55,'missed post or blocked lane '+[x,z]);
    };
    go(axis,to+.21);
    go(axis,-64.3);
    if (i===0) for (const z of [-52,-40.7]) {
      go(axis,z-2);
      go(-16,z-2);
      go(-16,z+1,z);
      go(-16,z-1.6);
      go(axis,z-1.6);
      go(axis,to+.21);
      go(axis,-64.3);
    }
  }
  for(const lip of lips) {
    for(const z of [0,-1.4,-3.4,-5.4]) {
      assert.ok(!coll.hits(shift(lip,0,z),1.18),'relocated door');
    }
    for(const u of [-.75,0,.75]) for(let j=0;j<=120;j++) {
      assert.ok(!coll.hits(shift(lip,u,-j/10),.35),'blocked canopy lane');
    }
  }
  // The slab in rail-building.js is centred between the two doorways.
  for (let i=0; i<=60; i++) for (let j=0; j<=16; j++) {
    const p = shift(lips[0],-3.15+15.3*i/60,-1.76+4.1*j/16);
    assert.ok(Math.abs(heightAt(p.x,p.z)-datum)<.034,'lobby floor lost');
  }
  for (const [i,lip] of lips.entries()) {
    assert.ok(Math.abs(heightAt(lip.x,lip.z)-datum)<.001,'door levels differ');
    for (const u of [-.75,0,.75]) for (const running of [false,true]) {
      const start=shift(lip,u,-8), pos=new Vector3(start.x,heightAt(start.x,start.z),start.z);
      const yaw=lip.yaw-Math.PI, st={pos,vy:0,yaw,walkPhase:0,onGround:true,mode:'walk',camYaw:yaw};
      const person=new Group(), keys=new Set(['KeyW']);
      for (const joint of ['la','ra','ll','rl']) person.userData[joint]=new Group();
      if (running) keys.add('ShiftLeft');
      const {updateWalk}=createWalking([coll,st,{},{},keys,new Vector3()],
        [heightAt,floor,noop,()=>person,noop,noop,noop], {t:[],lsK:[]});
      for (const back of [false,true]) {
        st.camYaw=yaw+(back ? Math.PI : 0);
        for (let frame=0; frame<200; frame++) {
          const y=pos.y;
          updateWalk(1/30);
          peak=Math.max(peak,Math.abs(pos.y-y));
          assert.ok(st.onGround && Math.abs(pos.y-y)<.03,'unexpected step');
          const {z}=entrancePoint(doors[i],pos);
          if (back ? z<=-8 : z>=.05) break;
        }
        const {x,z}=entrancePoint(doors[i],pos);
        assert.ok(Math.abs(x-u)<.02 && (back ? z<=-8 : z>=0 && z<=.95),'blocked entrance');
        if (!back) assert.ok(Math.abs(pos.y-datum)<.01);
        walks++;
      }
    }
  }
}
lm.dispose();
console.log('Gimcheon (Gumi) traversals',walks,'peak step',peak);


// A late railway segment may displace an empty vestibule. It must not
// move a doorway a pedestrian already occupies, even just after returning.
globalThis.document.createElement = () => ({ getContext: () => new Proxy({
  measureText: s => ({width: s.length * 12}),
}, { get: (o,k) => o[k] ?? (()=>{}) }) });
function checkOccupied(name, offset, revisit) {
  const s = railNetwork(origin).stations.find(st => st.name === name);
  const front = {...s.hub.front, scale:1}, scene = new Scene();
  const local = p => entrancePoint(front,p);
  const rails = scene.userData.railNear = {
    version: 1,
    track(x,z,r) {
      if (this.version === 2 && Math.abs(local({x,z}).x - offset) < r) return [x,z,0];
    }
  };
  const collider = {hits: (p,r) => local(p).z >= 2.6 - r};
  const entry = railEntrances(THREE,scene,()=>new THREE.BufferGeometry(),[s],{collider},()=>0,[]);
  const door = () => railDoors({s, x:s.exitX, z:s.exitZ, y:s.y, yaw:s.exitYaw, scale:1}).find(e=>e.offset===offset);
  const approach = shift(front,offset,-2.55);
  try {
    entry.update(shift(front,0,-32));
    entry.update(approach);
    assert.ok(Math.abs(entrancePoint(door(),approach).z-.05)<1e-5);
    const old = door();
    if (revisit) entry.update(shift(front,0,-600));
    rails.version++;
    entry.update(approach);
    const moved = Math.hypot(door().x-old.x,door().z-old.z);
    entry.update(shift(front,0,-32));
    assert.equal(s.trackVersion,2);
    assert.ok(Math.hypot(door().x-old.x,door().z-old.z)>.1, 'empty entrance must be re-evaluated');
    return moved > 1e-5 ? [name, offset, revisit, moved.toFixed(2)] : null;
  } finally { entry.dispose(); }
}
const slips = [];
for (const [name,offsets] of [['부산',[-14,-7,0,7,14]],['김천구미',[0,9]]]) {
  for (const offset of offsets) for (const back of [false,true]) slips.push(checkOccupied(name,offset,back));
}
assert.deepEqual(slips.filter(Boolean), [], 'occupied railway doors moved');
console.log('Stationary door checks',slips.length);
