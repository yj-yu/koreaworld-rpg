// A mapped connector above a street must not seal it from the ground.
// Use the real near worker, sign planner, collision grid and player controls.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Group, Scene, Vector3 } from 'three';
import { decodeTerrainOverview, decodeTerrainTile, ROOF_PALETTE } from '../src/chunk-format.js';
import { ChunkCollider, pickY, pointInPoly, sampleTri, setStreamerShaders } from '../src/streamer.js';
import { planChunkSigns } from '../src/signs.js';
import { createWalking } from '../src/walking.js';
import { WORLD_STATIC } from '../scripts/lib/world-static.mjs';
import { WORKER_TABLES } from '../src/worker-tables.js';

const base = new URL('../public/', import.meta.url);
const read = path => readFileSync(new URL(path, base));
const json = name => JSON.parse(read(name + '.json'));
const chunk = key => Uint8Array.from(read('chunks/' + key + '.bin')).buffer;
const { grid } = json('chunks/manifest'), demBuf = chunk('height_0_0');
const { heights,n,x0,z0,cell,cover } = decodeTerrainTile(demBuf);
const heightAt = (x,z) => sampleTri(heights,n,n,x0,z0,cell,x,z,cover);
setStreamerShaders(json('data/streamer-shaders'));
let result;
globalThis.self = { postMessage: m => { result = m; } };
await import('../src/chunk-worker.js');
self.onmessage({data:{type:'init',grid,tables:WORKER_TABLES,roofPalette:ROOF_PALETTE,
  overview:decodeTerrainOverview(chunk('terrain_overview'))}});
self.onmessage({data:{type:'build',lod:'near',buffer:chunk('c_0_0'),demBuf}});
delete globalThis.self;
assert.equal(result.type, 'built', result.message);
const coll = new ChunkCollider();
coll.setRoad('0,0', result.road, result.roadSegs);
coll.setChunk('0,0', result.coll);
const surfaceAt = (x,z,y=Infinity,s=2.8) => {
  const h = heightAt(x,z);
  return Math.max(h,pickY(h,coll.roadAt(x,z,y+s,y),y));
};

// Check the whole former 14.12 m gap and both joins, including the outer
// tire paths and both edges needed by the NPC sidewalk probe (4.5 ± .22 m).
const length = Math.hypot(13.6,3.8), ux = 13.6/length, uz = 3.8/length;
const at = (d,l) => [322.7 + d*ux - l*uz, 303.3 + d*uz + l*ux];
for (let i=-90; i<=90; i++) {
  for (const l of [-4.72,-4.5,-4.28,-3.5,-1.8,0,1.8,3.5,4.28,4.5,4.72]) {
    const [x,z] = at(i/5,l), y = surfaceAt(x,z), walk = Math.abs(l)>3.6;
    assert.equal(coll.kindAt(x,z), walk ? 2 : 1, 'missing surface at ' + [x,z]);
    assert.equal(coll.inTrafficLane(x,z,y), !walk);
    if (walk) assert.ok(Number.isFinite(coll.sidewalkAt(x,z)));
    assert.ok(!coll.push({x,z}, walk ? .35 : .1, y+.5), 'obstruction at ' + [x,z]);
  }
}
const row = json('chunks/s_0_0').find(([x,z]) => x===307.1 && z===303.1);
assert.equal(row?.[4], '롯데영플라자');
const signs = planChunkSigns([row], {blds:result.coll,pip:pointInPoly,heightAt});
const owner = signs.find(s => s[8] === row[4])?.[0][11];
assert.ok(owner && pointInPoly(313,326,owner.pts), 'Young Plaza storefront changed owner');
assert.ok(result.coll.some(b => b.pts && pointInPoly(315,264,b.pts)), 'AVENUEL lost its shell');

// Follow one 36 m transect in each direction at 30 Hz. Fixed-input
// controls cannot hide a gap by steering around it or by teleporting.
globalThis.fetch = async path => new Response(read(path));
globalThis.document = {baseURI:base.href,getElementById:()=>null,createElement:()=>({
  getContext:()=>new Proxy({getTransform:()=>({e:0})},{get:(o,k)=>o[k]||(()=>{})})})};
const {createFleetManager,setFleetSpecs,loadFleetPack} = await import('../src/fleet/index.js');
setFleetSpecs(WORLD_STATIC.fleetSpecs);
await loadFleetPack('models/fleet-pack.fmb');
const noop = () => {};
for (const mode of ['walk','sedan_l','shuttle']) for (const dir of [-1,1]) {
  const walk = mode==='walk', [x,z] = at(-dir*18, dir*(walk ? 4.5 : 1.8));
  const yaw = Math.atan2(-dir*ux,-dir*uz), vel = new Vector3(), keys = new Set();
  const st = {pos:new Vector3(x,surfaceAt(x,z),z),mode:walk?'walk':'drive',
    vy:0,yaw,camYaw:yaw,walkPhase:0,onGround:true};
  let step, fleet, pos = st.pos;
  if (walk) {
    const person = new Group();
    for (const k of ['la','ra','ll','rl']) person.userData[k] = new Group();
    keys.add('KeyW');
    step = createWalking([coll,st,{},{},keys,vel],[heightAt,surfaceAt,noop,()=>person,noop,noop,noop],{}).updateWalk;
  } else {
    st.car = {pos:new Vector3()};
    fleet = createFleetManager({scene:new Scene(),st,coll,heightAt,surfaceAt,clampWorld:noop});
    fleet.selectVehicle(mode,true);
    pos = st.car.pos;
    pos.set(x,surfaceAt(x,z)+.09,z);
    Object.assign(st.car,{yaw,speed:20/3.6,steer:0,drift:0,vy:0});
    st.touchDrive = {gas:true,throttle:.1};
    step = dt => fleet.update(dt,keys,vel);
  }
  let progress = 0;
  for (let f=0; f<(walk?810:220) && progress<36; f++) {
    const last = pos.y;
    step(1/30);
    const d = dir*((pos.x-x)*ux+(pos.z-z)*uz);
    assert.ok(d>progress && d-progress<.5 && Math.abs(pos.y-last)<.04, mode+' stopped or jumped');
    assert.ok(st.onGround && Math.abs((pos.z-z)*ux-(pos.x-x)*uz)<.05);
    assert.equal(coll.kindAt(pos.x,pos.z), walk?2:1);
    progress = d;
  }
  assert.ok(progress>=36, mode+' stalled in direction '+dir);
  fleet?.dispose();
}
console.log('[PASS] Namdaemun-ro 7-gil • both sidewalks, 2 sedans and 2 shuttle passes');
