// A real Seoul near tile, DEM, traffic, crossing lights and citizen manager.
// node tests/npc-seoul-crossing.mjs
// node tests/npc-seoul-crossing.mjs --commercial
// node tests/npc-seoul-crossing.mjs --park
// node tests/npc-seoul-crossing.mjs --park-scan
// node tests/npc-seoul-crossing.mjs --yongsan
// node tests/npc-seoul-crossing.mjs --kerb
// node tests/npc-seoul-crossing.mjs --alley
// node tests/npc-seoul-crossing.mjs --weather
// node tests/npc-seoul-crossing.mjs --plaza
// node tests/npc-seoul-crossing.mjs --hongdae
// node tests/npc-seoul-crossing.mjs --grid 37.5572 126.9245
// node tests/npc-seoul-crossing.mjs --alley-cross
// node tests/npc-seoul-crossing.mjs --survey 37.4813 126.9527
// Append --points to list the centre of each pavement or crossing gap.
// Other survey centres are Gangnam (37.49798 127.02761), Wangsimni
// (37.561 127.038), Sadang (37.4772 126.9815), Yongsan (37.5325 126.9602).
// Survey mode measures marked-as-crossing links over 4 m between ordinary
// pavement chains (class 1 to 4) in the surrounding 3x3. A gap is unmarked
// ground or roadway. The stopBar area includes the approach arrows.
// The 15 cm check separates bareRoad, bareGround and mixed gaps. Some
// such paths include a real zebra. Only the "NoZebra" subset lacks one.
// The survey can be copied to the previous revision for comparison.
import assert from 'node:assert/strict';
import { mock } from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import * as THREE from 'three';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ChunkCollider, segProj, mkEl, ldJ, svJ, n3, getSh, assetUrl } from '../src/streamer.js';
import { ROOF_PALETTE, CHUNK_SIZE } from '../src/chunk-format.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack, createTrafficManager, SIGNAL_FLAG, signalPhaseState, signalFlash } from '../src/traffic/index.js';
import { loadGlbGeometries } from '../src/glb-lite.js';
import { wanted, lifeText } from '../src/traffic/street-life.js';
import { FleetSpecs, setFleetSpecs } from '../src/fleet/specs.js';
import * as Dist from '../src/districts.js';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';

import { hdChunk } from '../public/traffic-ext/hd-roads.js';
import { decodeTerrainOverview } from '../src/chunk-format.js';
import { getWorkerBridges, setHanBridgePacked } from '../src/han-geo.js';
import { initTerrainOverview, sampleTri, chunkTerrainOffsets, heightAt as ovH, coverAt as ovC } from '../src/streamer.js';
import { decodeTerrainTile } from '../src/chunk-decode.js';

const PUB = path.resolve('public');
const manifest = JSON.parse(fs.readFileSync(path.join(PUB, 'chunks/manifest.json'), 'utf8')), O = manifest.origin;
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const park = process.argv[2] === '--park';
const commercial = process.argv[2] === '--commercial';
const createRooftopProps = (commercial || park || !process.argv[2]) && (await import('../src/props/rooftop-props.js')).createRooftopProps;
const gridOnly = process.argv[2] === '--grid';
const survey = process.argv[2] === '--survey', yongsan = process.argv[2] === '--yongsan', radius = survey || gridOnly ? 1 : 0;
const kerb = process.argv[2] === '--kerb';
const alley = process.argv[2] === '--alley', alleyCross = process.argv[2] === '--alley-cross';
const plaza = process.argv[2] === '--plaza';
const weatherRun = process.argv[2] === '--weather';
const hongdae = process.argv[2] === '--hongdae';
const lat = weatherRun || plaza ? 37.57154 : hongdae ? 37.5572 : alleyCross ? 37.49701195 : alley ? 37.48166573 : kerb ? 37.5359619 : yongsan ? 37.5358871 : +(process.argv[3] || 37.47856850);
const lon = weatherRun || plaza ? 126.97697 : hongdae ? 126.9245 : alleyCross ? 127.03195913 : alley ? 126.95398606 : kerb ? 126.9627956 : yongsan ? 126.9613155 : +(process.argv[4] || 126.95233061);
const X = commercial ? 348.854 : park ? 5290 : (lon - O.lon) * O.kx, Z = commercial ? 271.564 : park ? 2470 : (O.lat - lat) * O.kz;
const TX = Math.floor(X / CHUNK_SIZE), TZ = Math.floor(Z / CHUNK_SIZE);
// files from public/ for every fetch (relative, ./, or file:// under public)
globalThis.fetch = async url => {
  const s = String(url).split("?")[0].replace(/^file:\/\/.*?\/public\//, '').replace(/^\.?\//, ''), fp = path.join(PUB, s);
  if (s.includes('://') || !fs.existsSync(fp)) return { ok: false, status: 404, json: async () => { throw Error(s); }, arrayBuffer: async () => { throw Error(s); } };
  const b = fs.readFileSync(fp);
  return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => ab(b), text: async () => b.toString('utf8') };
};
let seed=12345;
Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const read=name=>fs.existsSync(path.join(PUB,name))?ab(fs.readFileSync(path.join(PUB,name))):null;
const json=name=>JSON.parse(fs.readFileSync(path.join(PUB,name)));
const river=json('data/han-river.json');
setHanBridgePacked(river.packed,river.rail);
initTerrainOverview(manifest.grid,read(manifest.terrain.overview));
const xws=new Map(),d=new DataView(read('data/seoul-crossings.bin'));
for (let i = 0, n = d.getUint32(6, true); i < n; i++) {
  const q = 10 + i * 14, x = d.getInt32(q, true) / 10, z = d.getInt32(q + 4, true) / 10, k = Math.floor(x / 500) + ',' + Math.floor(z / 500);
  const ux = d.getInt16(q + 8, true) / 1e4, uz = d.getInt16(q + 10, true) / 1e4;
  (xws.get(k) || xws.set(k, []).get(k)).push(x - ux * 1.8, z - uz * 1.8, ux, uz, d.getUint8(q + 12) / 10, d.getUint8(q + 13));
}
let msg,rs;
const ready=new Promise(r=>rs=r);
globalThis.self={postMessage:m=>{msg=m;if(m.type==='ready')rs()}};
globalThis.postMessage=globalThis.self.postMessage;
await import('../src/chunk-worker.js');
self.onmessage({data:{type:'init',grid:manifest.grid,tables:WORKER_TABLES,
  overview:decodeTerrainOverview(read(manifest.terrain.overview)),hanBridges:getWorkerBridges(),
  roofPalette:ROOF_PALETTE,structs:read('data/road-structures.bin'),sm:pathToFileURL(path.join(PUB,'structs/road-structs.js')).href}});
await ready;
const coll=new ChunkCollider(),ways=new Map(),built=[],dems=new Map();
const raw=(x,z)=>read('chunks/'+manifest.chunks[x+','+z]?.file);
const worker=self;
async function loadTile(tx,tz,isPark){
  const hd=await hdChunk({tx,tz}),nbBufs=[],k=tx+','+tz;
  if(!survey && !gridOnly && !isPark) assert.ok(hd?.crossings?.length, 'Seoul HD crossing tile');
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)if(i||j) {
    const b=raw(tx+i,tz+j);
    if(b)nbBufs.push(b);
  }
  const ds=chunkTerrainOffsets(tx,tz).map(([dx,dz])=>{
    const x=(tx>>1)+dx,z=(tz>>1)+dz,b=read('chunks/height_'+x+'_'+z+'.bin');
    if(b)dems.set(x+','+z,decodeTerrainTile(b,1));return b;
  });
  const xw=new Float32Array(xws.get(k)||[]);
  self.onmessage({data:{type:'build',lod:'near',buffer:raw(tx,tz),nbBufs,hd,xw,demBuf:ds[0],extraDemBufs:ds.slice(1)}});
  assert.equal(msg.type,'built',msg.message);
  coll.setChunk(k,msg.coll,msg.bounds);
  coll.setRoad(k,msg.road,msg.roadSegs);
  ways.set(k,msg.roadSegs);built.push(msg.road);
}
// Offline shortlist only. The path hashes must come from the game worker
// (smoothed centrelines), and the seat centres from the baked transforms.
// Check the full walk and its detours with --park before accepting a row.
if (process.argv[2]==='--park-scan') {
  const { localParks, parkIndex }=await import('../src/props/park-props-placement.js');
  const { hashString }=await import('../public/npc/core.js');
  const parks=localParks(json('data/seoul-park-boundaries.json').parks,O), inPark=parkIndex(parks,2);
  const { bn,sbR }=json('data/npc/places.json'), { files,ck }=json('data/rooftop-props-meta.json');
  const seats=new Map(bn.map(([name,dx,dz])=>[files.indexOf(name),[dx,dz]]));
  const groups=new Map();
  function add(px,pz) {
    const name=inPark(px,pz);
    if (!name) return;
    // A centreline can continue into the adjacent tile beside a seat.
    const edge=sbR+1.5, tile=v=>Math.floor(v/CHUNK_SIZE);
    for (let x=tile(px-edge);x<=tile(px+edge);x++) for (let z=tile(pz-edge);z<=tile(pz+edge);z++) {
      const k=x+','+z;
      if (!groups.has(k)) groups.set(k,[]);
      groups.get(k).push([name,px,pz]);
    }
  }
  // Both the explicit park placements and the district bake feed the
  // prop manager. The community slots have centred seating surfaces.
  for (const block of json('data/seoul-community-props.json')) {
    ck.forEach((key,i)=>{
      if (seats.has(i+43)) for (const [lat,lon] of block[key] || []) add((lon-O.lon)*O.kx,(O.lat-lat)*O.kz);
    });
  }
  for (const id of json('chunks/bake-tiles.json')) {
    const [x,z]=id.split('_').map(v=>v*1000);
    if (!parks.some(p=>p.x1>=x && p.x0<=x+1000 && p.z1>=z && p.z0<=z+1000)) continue;
    for (const [slot,u,,v,a,s=1,,r=1] of json('chunks/bake_'+id+'.json')) {
      if (!seats.has(slot)) continue;
      const [dx,dz]=seats.get(slot);
      const px=u+Math.cos(a)*dx*s+Math.sin(a)*dz*r,pz=v-Math.sin(a)*dx*s+Math.cos(a)*dz*r;
      add(px,pz);
    }
  }
  for (const [k,spots] of groups) {
    if (!manifest.chunks[k]) continue;
    const [tx,tz]=k.split(',').map(Number);
    await loadTile(tx,tz,true);
    for (const {c,w,bridge,ys,pts} of ways.get(k)) {
      if (c!==7 || bridge || ys || w<2.5) continue;
      let len=0,d=sbR+w/2-.29,near;
      for (let i=1;i<pts.length;i++) {
        const [a,b]=pts[i-1],[u,v]=pts[i];
        len+=Math.hypot(a-u,b-v);
        for (const [name,x,z] of spots) {
          const [,px,pz,r2]=segProj(x,z,a,b,u,v);
          if (r2<d*d && inPark(px,pz)===name) {
            d=Math.sqrt(r2); near=[name,Math.round(x),Math.round(z)];
          }
        }
      }
      if (len>=11 && near) console.log(...near,k,hashString(pts),Math.round(len)+'m',d.toFixed(2)+'m to seat');
    }
  }
  process.exit(0);
}
for(let tx=TX-radius;tx<=TX+radius;tx++)for(let tz=TZ-radius;tz<=TZ+radius;tz++) await loadTile(tx,tz,park);
if (plaza) await loadTile(TX,TZ-1,false);
delete globalThis.self;
const demAt=(x,z)=>dems.get(Math.floor(x/1000)+','+Math.floor(z/1000));
const hAt=(x,z)=>{const t=demAt(x,z);return t?sampleTri(t.heights,t.n,t.n,t.x0,t.z0,t.cell,x,z,t.cover):ovH(x,z)};
const cAt=(x,z)=>{const t=demAt(x,z);return t?t.cover[Math.round((x-t.x0)/t.cell)+Math.round((z-t.z0)/t.cell)*t.n]:ovC(x,z)};
const streamer = {
  committedCount: 2,
  *roadWaysAround(x, z, r) { for (let tz = Math.floor((z - r) / CHUNK_SIZE); tz <= Math.floor((z + r) / CHUNK_SIZE); tz++) for (let tx = Math.floor((x - r) / CHUNK_SIZE); tx <= Math.floor((x + r) / CHUNK_SIZE); tx++) yield* ways.get(tx + ',' + tz) || []; },
  roadSegsAround: () => [], hasTerrainAt: () => true,
};
if (gridOnly || !process.argv[2]) {
  const {checkCrossingGrid}=await import('./helpers/crossing-grid.mjs');
  const g={streamer:{...streamer,collider:coll},heightAt:hAt,coverAt:cAt,manifest};
  const base=globalThis.document;
  try {
    globalThis.document={baseURI:pathToFileURL(PUB+'/').href};
    await checkCrossingGrid(g,built,Math.round(X),Math.round(Z),gridOnly?170:50);
  } finally {
    globalThis.document=base;
  }
  if (gridOnly) process.exit(0);
}

globalThis.__game = { hour: 10, weekday: 3, env: { tod: 'day' } };
// The street follows the real calendar (lib/kr-holidays.js: rest days, school breaks, holidays). Keep the walk on an ordinary
// Wednesday, as weekday 3 above says, so the counts do not change with the day the test runs (it failed on 25 December, a holiday).
{ const R = Date, off = R.parse('2026-12-23T01:00:00Z') - R.now();
  globalThis.Date = class extends R { constructor(...a) { if (a.length) super(...a); else super(R.now() + off); } static now() { return R.now() + off; } }; }
const st = { pos: new THREE.Vector3(X,hAt(X,Z),Z), mode: 'walk', yaw: 0, vy: 0, onGround: true, camYaw: 0 };
const scene = new THREE.Scene(), env = { tod: 'day' };
const props = createRooftopProps && createRooftopProps({scene,coll,manifest,heightAt:hAt,streamer,isLowSpec:()=>false});
if (props) await props.readyPromise;
// traffic first: with a document it would draw its sign atlas on a canvas
setTrafficMeta(json('data/traffic-meta.json'));
await loadTrafficPack('models/traffic-pack.fmb');
const ws = json('data/world-static.json');
setFleetSpecs(ws.fleetSpecs);
const T = createTrafficManager({ scene, manifest, heightAt: hAt, coverAt: cAt, coll, st, streamer, busLines: ws.busLines });
await T.readySignals;
T.onTeleport(st.pos);
// browser stubs for the citizen manager (as scripts/bench-npc-traffic.mjs) and its bundle library (src/lazy-entry.js extMod)
const startButton = new EventTarget();
const controls = new Map();
const control = selector => controls.get(selector) || controls.set(selector, element()).get(selector);
const element = () => ({ style: {}, classList: { toggle() {} }, appendChild() {}, append() {}, setAttribute(k,v) { this[k] = v; },
  querySelector: control, remove() {}, addEventListener() {}, blur() {} });
globalThis.document = { body: element(), createElement: element, getElementById: id => id === 'start' ? startButton : element(), baseURI: pathToFileURL(PUB).href + '/', activeElement: null };
const events = new EventTarget();
for (const k of ['addEventListener', 'removeEventListener', 'dispatchEvent']) globalThis[k] = events[k].bind(events);
globalThis.innerWidth = 1280; globalThis.innerHeight = 720;
for (const k of ['localStorage', 'sessionStorage']) Object.defineProperty(globalThis, k, { value: { getItem: () => null, setItem() {} }, configurable: true });
const { DataTexture, RGBAFormat, FloatType, NearestFilter, MeshDepthMaterial } = THREE;
const book = {};
let savedBook;
globalThis.__koopLib = { THREE, Dist, SEOUL_DONGS: Dist.SEOUL_DONGS, assetUrl, segProj, mkEl,
  ldJ:(key,fallback)=>key.endsWith('.mem')?book:ldJ(key,fallback),
  svJ:(key,value)=>{if(key.endsWith('.mem')) savedBook=JSON.parse(JSON.stringify(value)); else svJ(key,value);},
  n3, getSh, loadGlbGeometries, wanted, lifeText, FleetSpecs, T3: { DataTexture, RGBAFormat, FloatType, NearestFilter, MeshDepthMaterial } };
const { createNpcManager } = await import('../public/npc/npc.js');
const { farWalkers } = await import('./helpers/far-walkers.mjs');
// a camera for the citizens' out-of-view checks (borrowed people appear only where it does not look)
const camera = new THREE.PerspectiveCamera(70, 16 / 9, 0.3, 3000); camera.position.set(st.pos.x, st.pos.y+1.7, st.pos.z); camera.lookAt(st.pos.x, st.pos.y+1.7, st.pos.z - 10); camera.updateMatrixWorld();
const weather = weatherRun ? { mode: 'rain', liveData: {tempC:-6} } : { mode:'clear' };
let plazaLow = false;
// The first graph uses a frame budget. Give each setup slice the same
// amount of work so the social scan reaches the recorded walk at the
// same time on fast and slow machines. Use the real clock for the walk at Hongdae.
// The plain run keeps this clock to its end: on a busy machine other people came into view and the pavement check failed.
let setupMs = 0;
const setupClock = (hongdae || !process.argv[2]) && mock.method(performance, 'now', () => setupMs += .04);
const npc = createNpcManager(scene, camera, () => null, manifest, hAt, cAt, streamer, coll, st, env, weather, () => weatherRun || plazaLow, () => {}, farWalkers);
// Do not advance the frame between a confirmed crossing and these checks.
const destination = { x: 24000, z: -86000 };
function checkArrival() {
  streamer.korea = { north: { has: (x,z) => x === destination.x && z === destination.z } };
  npc.onTeleport(st.pos);
  assert.equal(npc.inNorth, false);
  const residents = npc.citizens;
  npc.onTeleport(destination);
  assert.equal(npc.inNorth, true);
  assert.equal(npc.active.length + npc.crowd.length, 0);
  assert.equal(npc.nearest, null);
  assert.equal(npc.openDrawer(), false);
  assert.equal(npc.interactNearest(), false);
  delete streamer.korea;
  npc.onTeleport(st.pos);
  assert.equal(npc.inNorth, false);
  assert.equal(npc.citizens, residents);
}
if (!process.argv[2]) checkArrival();
await npc.readyPromise;

globalThis.__game.traffic = T;
if (commercial) {
  // Start on the western side of Namdaemun-ro, facing the junction.
  // Use the real baked fixtures and traffic. Let the roster choose the walker.
  const game = globalThis.__game;
  game.hour = 21;
  game.weather = weather;
  camera.position.set(X,st.pos.y+1.62,Z);
  camera.lookAt(X+.2,st.pos.y+1.62,Z+1);
  camera.updateMatrixWorld();
  for (let i=0;i<40;i++) {
    props.update(.25,st.pos,'night');
    if (!props.busy && i>1) break;
    await new Promise(setImmediate);
  }
  assert.ok(coll.propObstacles?.length,'actual pavement furniture');
  const full=coll.hits.bind(coll);
  let checks=0, scanned=0;
  coll.hits=(p,r,subset)=>{
    const hit=full(p,r,subset);
    if (subset) {
      assert.equal(hit,full(p,r),'the local list covers the full detour');
      checks++; scanned+=subset.length;
    }
    return hit;
  };
  const tick = () => {
    npc.update(.05,st.pos,'night',weather.mode);
    T.update(.05,st.pos,null,npc);
  };
  for (let i=0;i<1600 && !npc.walkNets.length;i++) npc.update(.05,st.pos,'night','clear');
  assert.ok(npc.walkNets.length);
  tick();
  const a = npc.crowd.find(a=>a.x>347 && a.x<360 && a.z>274 && a.z<301 && a.ch?.c===2);
  assert.ok(a,'evening walker on the western commercial pavement');
  let moved=0, gap=Infinity;
  for (let i=0;i<360;i++) {
    if (i===65) weather.mode='rain';
    if (i===130) weather.mode='clear';
    if (i===210) game.hour=21.5;
    const x=a.x,z=a.z;
    tick();
    const stride=Math.hypot(a.x-x,a.z-z);
    moved+=stride;
    assert.ok(npc.crowd.includes(a) && stride<.24,'same visible actor through rain and roster change');
    assert.ok(coll.kindAt(a.x,a.z)===2 && !coll.inTrafficLane(a.x,a.z,a._gy),'stay on pavement');
    assert.ok(!coll.hits(a,.31),'pass street furniture without overlap');
    for (const v of T.agents) if (v.active) gap=Math.min(gap,bodyGap(a,v));
  }
  assert.ok(moved>12 && Number.isFinite(gap) && gap>.42,'keep moving clear of vehicle bodies');
  assert.ok(checks && scanned<checks*coll.propObstacles.length,'a smaller fixture search');
  game.hour=3;
  tick();
  assert.ok(!npc.crowd.includes(a),'a night skip releases the evening walker');
  console.log('[PASS] Evening commercial pavement, fixtures and traffic',{moved,gap,checks,scanned,all:checks*coll.propObstacles.length});
  npc.dispose();
  props.dispose();
  process.exit(0);
}
if (weatherRun) {
  // Actual Gwanghwamun tile. Do not pin any pedestrian, route or actor ID.
  globalThis.__game.hour = 13;
  globalThis.__game.weather = weather;
  const tick = () => npc.update(1/30,st.pos,env.tod,weather.mode);
  for(let i=0;i<900&&npc.walkNets.length<built.length;i++) tick();
  assert.equal(npc.walkNets.length,built.length);
  for(let i=0;i<64;i++) tick();
  const cast = () => [...npc.active,...npc.crowd];
  let same=0,core=0,extra=0,worst=0,retarget=0;
  for(const [mode,t] of [['snow',-6],['rain',-6],['snow',-6],['clear',6],['rain',12]]) {
    const old = new Map(cast().map(a=>[a.npc.uuid, {a,x:a.x,z:a.z,target:a.target,crowd:!!a.isCrowd}]));
    const before=npc.refreshCount;
    weather.mode=mode; weather.liveData.tempC=t;
    for(let i=0;i<5;i++)tick();
    assert.equal(npc.refreshCount,before+1,'only rebuild once per weather change');
    const next=cast();
    assert.ok(npc.active.length<=5&&npc.crowd.length<=7,'respect mobile limits');
    assert.equal(new Set(next.map(a=>a.npc.uuid)).size,next.length,'no duplicate actor');
    for(const a of next) {
      const p=old.get(a.npc.uuid);
      if(!p) continue;
      assert.equal(!!a.isCrowd,p.crowd,'do not recast a walker in the other pool on a weather refresh');
      const d=Math.hypot(a.x-p.x,a.z-p.z);
      assert.ok(d<1,a.npc.displayName+' moved '+d.toFixed(2)+' m in five frames');
      assert.ok(p.a===a,'keep the rig and gait state for the same person');
      worst=Math.max(worst,d); same++;
      if(a.isCrowd) extra++;
      else { core++; if(p.target?.label!==a.target?.label)retarget++; }
    }
  }
  assert.ok(core>0 && extra>0 && same>=10 && retarget>0,'same walkers, new destinations');
  // The emergency crew owns the same body while the street changes shifts.
  // It may be out of view, but a rebuilt roster must not drop its treatment.
  const a = npc.active.find(p => p.npc?.uuid && !p.ab && !p.kdT && !p.st && !p.sit);
  assert.ok(a, 'a named pedestrian is present');
  npc.scenes.install(({ o }) => { assert.ok(o.faint(a, '')); return {}; });
  const C = globalThis.__koopCasualties, patient = a.fell, id = patient.id;
  assert.ok(C.claim(id,'ambulance') && C.treat(id,'ambulance'));
  const bed = { x:a.x+.4, y:a.y+.85, z:a.z, yaw:a.yaw };
  assert.ok(C.place(id,'ambulance',bed));
  const before=npc.refreshCount;
  globalThis.__game.hour=19; tick();
  assert.ok(npc.refreshCount>before,'a new schedule still rebuilds');
  assert.ok(C.of(a.npc.uuid)===patient && patient.state==='treating','the same patient is still on the stretcher');
  assert.ok(npc.active.includes(a) && cast().filter(p=>p.npc.uuid===a.npc.uuid).length===1);
  assert.ok(npc.active.length<=5 && npc.crowd.length<=7);
  // The streamer unloads and rebuilds the roads after a lost GPU context.
  const tiles = npc.walkNets.map(n=>[n.tx+','+n.tz,n.pk]);
  assert.ok(tiles.length);
  for (const [key] of tiles) coll.setRoad(key,null);
  weather.mode='clear'; tick();
  assert.equal(npc.walkNets.length,0);
  assert.ok(npc.active.includes(a) && C.of(a.npc.uuid)===patient && patient.bed===bed);
  for (const [key,pk] of tiles) coll.setRoad(key,pk,ways.get(key));
  for (let i=0;i<900 && npc.walkNets.length<tiles.length;i++) tick();
  assert.equal(npc.walkNets.length,tiles.length);
  assert.ok(npc.active.includes(a) && C.of(a.npc.uuid)===patient && patient.bed===bed);
  assert.ok(C.finish(id,'ambulance',{away:true}));
  assert.ok(!a.fell && a.ab && !C.of(a.npc.uuid),'the crew can take the patient away once');
  console.log('Gwanghwamun', {same,core,extra,retarget,maxFiveFrames:worst.toFixed(3)});
  npc.dispose();
  process.exit(0);
}
globalThis.__game.hour = 18;
const step = () => { npc.update(1 / 30, st.pos, env.tod, 'clear'); T.update(1 / 30, st.pos, null, npc); };
// Controlled walkers on the real square tile. Keep the two levels of the
// western planter edges distinct from the approach and the alley paving.
if (plaza) {
  const { fetch, document } = globalThis;
  const catalog = json('data/landmarks-meta.json');
  catalog.meta = catalog.meta.filter(h=>h.plat || h.id==='gwanghwamun-statues');
  globalThis.fetch = async url=>String(url).endsWith('landmarks-meta.json') ? Response.json(catalog) : fetch(url);
  globalThis.document = { ...document, createElement:()=>({getContext:()=>({
    fillRect(){}, createLinearGradient:()=>({addColorStop(){}})
  })}) };
  const {createLandmarkManager} = await import('../src/landmarks/index.js');
  const lm = createLandmarkManager({heightAt:hAt,scene,coll});
  globalThis.__game.landmarks = lm;
  Object.assign(globalThis,{fetch,document});
  const {pickY} = await import('../src/streamer.js');
  coll.surfaceAt = (x,z,h=Infinity,s=1.6)=>pickY(hAt(x,z),coll.roadAt(x,z,h+s,h),h);
  for (let i=0;i<900 && npc.walkNets.length<built.length;i++) npc.update(1/30,st.pos,'day','rain');
  assert.equal(npc.walkNets.length,built.length);
  for (let i=0;i<6;i++) npc.update(1/30,st.pos,'day','rain');
  // Use generated chains, including both links to the real eastern
  // pavement. Walking continues through the square, never over the stream,
  // the two carriageways or the sides of the raised Woldae platform.
  const square = lm.entries.find(e=>e.id==='gwanghwamun-square');
  const paths = npc.walkNets.flatMap(n=>n.chs).filter(c=>c.trail?.plaza);
  const junctions = new Set(), tiles = new Set(), entries = new Set();
  const probe = (x,z) => {
    const ground = hAt(x,z);
    assert.ok(cAt(x,z)!==3 && coll.kindAt(x,z,true)!==1 && !coll.inTrafficLane(x,z,ground),'plaza road at '+[x,z]);
    assert.ok(!coll.hits({x,z},.35),'plaza wall at '+[x,z]);
    assert.ok(z<=-866 || Math.abs(x+117.6)>1.6,'waterway or timeline at '+[x,z]);
    assert.ok(square.treePts.every(([u,v])=>Math.hypot(x-square.x-u,z-square.z-v)>1),'tree at '+[x,z]);
    const y = lm.platformAt(x,z);
    assert.ok(Math.abs(y-ground-.13)<.002 || coll.sidewalkAt(x,z,1)>-1e8,'off paving at '+[x,z]);
    return ground;
  };
  function leg(x,z,a,b,margin) {
    const dx=a-x,dz=b-z,d=Math.hypot(dx,dz),n=Math.ceil(d/.15);
    if(!n)return;
    for(const side of margin ? [-1,0,1] : [0]) {
      let prev;
      for(let i=0;i<=n;i++){
        const h=probe(x+dx*i/n+side*dz/d,z+dz*i/n-side*dx/d);
        if(i) assert.ok(Math.abs(h-prev)<.05,'steep step at '+[x,z,a,b]);
        prev=h;
      }
    }
  }
  for (const c of paths) {
    const p=c.p;
    tiles.add(c.tz);
    assert.ok(c.c===7 && c.n0.length+c.n1.length>0,'connected pedestrian walk');
    assert.ok(!c.hp0 && !c.hp1,'no alley exit across a square');
    for(let k=0;k+3<p.length;k+=2)leg(p[k],p[k+1],p[k+2],p[k+3],true);
    for(const e of [0,1]) for(const [b,end,cross] of e?c.n1:c.n0) {
      const [x,z]=e?p.slice(-2):p,[a,w]=end?b.p.slice(-2):b.p;
      assert.ok(!cross && Math.hypot(a-x,w-z)<4.8,'no new crossing');
      if(b.c<=4) {
        junctions.add([a,w].join());
        entries.add(z);
      }
      leg(x,z,a,w,false);
    }
  }
  // A single entrance can link to both sides of a cut kerb. Walkers
  // should also be able to enter at the other end of the block.
  assert.ok(Math.max(...entries)-Math.min(...entries)>100,'separate north and south entrances');
  assert.equal(tiles.size,2,'Woldae flanks and the southern square');
  assert.ok(junctions.size>=2,'eastern pavement entrances');
  const views=[[-110,-783],[-99,-687],[-104,-981]], counts=[];
  for(const [x,z] of views){
    st.pos.set(x,hAt(x,z),z);
    // The camera stands with the player and looks south, as in play: the citizens' out-of-view moves
    // (a family member brought to walk alongside, npc-sim.js) happen only away from it
    camera.position.set(x,st.pos.y+1.7,z); camera.lookAt(x,st.pos.y+1.7,z-10); camera.updateMatrixWorld();
    let seen=0;
    for(const hour of [8.5,12.5,18.5]){
      globalThis.__game.hour=hour;
      for (plazaLow of [false,true]){
        for(let j=0;j<8;j++)npc.update(1/30,st.pos,'day','clear');
        assert.ok(npc.active.length<=(plazaLow?5:14) && npc.crowd.length<=(plazaLow?7:40));
        seen+= [...npc.active,...npc.crowd].filter(a=>a.ch?.trail?.plaza && a.z<z && Math.hypot(a.x-x,a.z-z)<80).length;
      }
    }
    assert.ok(seen>0,'naturally selected walkers ahead at '+[x,z]);
    counts.push(seen);
  }
  console.log('Plaza routes',paths.length,'entrances',junctions.size,'sightings',counts);
  plazaLow=false;
  globalThis.__game.hour=18;
  st.pos.set(X,hAt(X,Z),Z);
  camera.position.set(X,st.pos.y+1.7,Z); camera.lookAt(X,st.pos.y+1.7,Z-10); camera.updateMatrixWorld();
  for(let i=0;i<6;i++)npc.update(1/30,st.pos,'day','rain');
  const starts = [[-123.876,-566.033,.478],[-130.152,-568.271,.478],[-131.61,-566.08,.478],
    [-93.09,-545.87,.13],[-112.6,-559,.13],[-117,-1013,2.287],[-104.65,-1020,1.557],[-118.9,-572,.13]];
  const group = starts.map(([x,z],i)=>{
    const walk = i===starts.length-1;
    return {
      npc:{uuid:'plaza-'+i,age:38,displayName:'빈',districtShort:npc.activeGu}, isCrowd:true,
      arch:'kr-youth-m',x,z,vi:walk?1:0,d:1,pts:walk?[x,z,x-8,z]:[x,z],ch:{c:9},ln:0,wt:walk?0:240,
      activity:'walk',spd:.92,spd0:.92,hs:1,hs0:i+1,hM:1.7,yaw:-1.57,p:0,c:0x879cac,sw:.23
    };
  });
  const stop = {...group.at(-1)};
  npc.crowd.splice(0,npc.crowd.length,...group);
  npc.active.splice(0);
  for (let frame=0;frame<55;frame++) {
    npc.update(1/30,st.pos,'day','rain');
    if (frame!==2 && frame!==54) continue;
    for (const [i,a] of group.entries()) {
      assert.ok(npc.crowd.includes(a),a.npc.uuid+" missing at frame "+frame);
      const d = frame===54 && a===group.at(-1) ? .478 : starts[i][2];
      const expected = hAt(a.x,a.z)+d;
      assert.ok(Math.abs(lm.platformAt(a.x,a.z)-expected)<.003,a.npc.uuid+' platform '+lm.platformAt(a.x,a.z)+' vs '+expected);
      assert.ok(Math.abs(a._gy-expected)<.02,a.npc.uuid+' sole '+a._gy+' floor '+expected);
    }
  }
  assert.ok(group.at(-1).x<-120,'walker reached the planter');
  // Repeat the same walk, pausing just over the edge before the next
  // scheduled sample. Waiting must not leave a walker stuck in the ground.
  npc.crowd.splice(0,npc.crowd.length,stop);
  for (let i=0;i<80 && stop.x>=-120.015;i++) npc.update(1/30,st.pos,'day','rain');
  const stopped = stop.x, floor = lm.platformAt(stop.x,stop.z);
  assert.ok(stopped<-120 && floor-hAt(stop.x,stop.z)>.45);
  stop.wt = 6;
  for (let i=0;i<10;i++) npc.update(1/30,st.pos,'day','rain');
  assert.ok(npc.crowd.includes(stop) && stop.x===stopped && stop.wt>0);
  assert.ok(Math.abs(stop._gy-floor)<.02,'stopped sole '+stop._gy+' vs '+floor);
  // Start with the full 34.8 cm change between the two plaza surfaces.
  // This also covers a last footstep that falls between floor samples.
  for (const hz of [30,60,120]) {
    for (const sign of [1,-1]) {
      stop.y = floor + sign * (.478 - .13);
      stop._syX = stop.x; stop._syZ = stop.z; stop._syT = floor;
      stop.wt = 6;
      let gap = Math.abs(stop.y - floor);
      for (let i=0;i<hz/3;i++) {
        npc.update(1/hz,st.pos,'day','rain');
        const next = sign * (stop._gy - floor);
        assert.ok(next >= -1e-6 && next <= gap + 1e-6,'no bounce on the last step');
        assert.ok(gap-next <= 4.5/hz+1e-6,'no jump on the last step');
        gap = next;
      }
      assert.equal(stop.x,stopped);
      assert.ok(gap<.02,'stationary foot clearance at '+hz+' Hz: '+gap);
    }
  }
  npc.crowd.splice(0,npc.crowd.length,...group);
  // Floors above the plaza and below grade must not be pulled onto a planter.
  for (const offset of [4,.8,-.3]) {
    coll.sidewalkAt = (x,z)=>hAt(x,z)+offset;
    const probes = [group[0],group[5]];
    for (const a of probes) a.y = a._syT = null;
    npc.update(1/30,st.pos,'day','rain');
    for (const a of probes) assert.ok(Math.abs(a._gy-hAt(a.x,a.z)-offset)<.001,'kept separate sidewalk level');
  }
  delete coll.sidewalkAt; // restore the map after the controlled height checks
  plazaLow = true;
  // Use the game's tiled paths and landmark footprints. Distances are in
  // model metres, not a survey of either station.
  const { hashString } = await import('../public/npc/core.js');
  const { plazas, lowDeck } = json('data/npc/templates.json').sp;
  for (const [x,z,tiles,doors] of [
    [-1077,4151,[[-3,8],[-2,8]],[[-1131,4158,6],[-1095,4148,9],[-1081,4162,2]]],
    [-535,1245,[[-2,2],[-1,2]],[[-545,1178,8],[-588,1278,13],[-588,1298,13],[-588,1318,15]]],
  ]) {
    globalThis.self = worker;
    try {
      for (const [a,b] of tiles) await loadTile(a,b,true);
    } finally { delete globalThis.self; }
    const key=tiles[0].join(','), yong=key==='-3,8';
    // Build the first street graph before landmark streaming has finished.
    if (!yong) globalThis.__game.landmarks = {};
    st.pos.set(x,hAt(x,z),z);
    const loaded=()=>tiles.every(([a,b])=>npc.walkNets.some(n=>n.tx===a && n.tz===b));
    for (let i=0;i<900 && !loaded();i++) npc.update(1/30,st.pos,'day','clear');
    assert.ok(loaded(),'station tiles '+key);
    globalThis.__game.landmarks = lm;
    const all=npc.walkNets.flatMap(n=>n.chs), walks=all.filter(c=>c.trail?.plaza);
    assert.equal(walks.length,plazas[key].length,'split or omitted station approach '+key);
    const seen=new Set([walks[0]]), exits=new Set();
    for (const c of seen) for (const [next] of [...c.n0,...c.n1]) {
      if (next.trail?.plaza) seen.add(next);
      else exits.add(next);
    }
    assert.equal(seen.size,walks.length,'isolated plaza path '+key);
    assert.ok(exits.size>=2,'lost pavement connections '+key);
    const near=doors.map(()=>Infinity);
    let malliSamples=0;
    function check(p,plaza) {
      for (let k=0;k<p.length-2;k+=2) {
        const a=p[k],b=p[k+1],dx=p[k+2]-a,dz=p[k+3]-b,d=Math.hypot(dx,dz),n=Math.ceil(d/.25);
        if (!n) continue;
        for (let i=0;i<=n;i++) {
          const u=a+dx*i/n,v=b+dz*i/n;
          if (yong && Math.hypot(x-u,z-v)<222) {
            const h=hAt(u,v);
            assert.ok(coll.roadAt(u,v,h+3.7)<=h+.48,'under ramp at '+[u,v]);
          }
          // The steeper lower flight over Hoehyeon used to bisect one
          // street chain. Check the joins, not just the saved centreline.
          if (!yong && Math.hypot(u+274,v-1047)<10) {
            const h=hAt(u,v);
            assert.ok(lm.platformAt(u,v,h,2.85)<=h+.48,'under stairs at '+[u,v]);
          }
          if (!yong && Math.hypot(u+891,v-1238)<16) {
            malliSamples++;
            for (const side of [-.18,0,.18]) {
              const x=u+side*dz/d,z=v-side*dx/d;
              const h=Math.max(hAt(x,z),coll.sidewalkAt(x,z));
              assert.ok(coll.push({x,z},.35,h+.5)?.b?.low == null,'Malli rail at '+[x,z]);
            }
          }
          if (!plaza) continue;
          doors.forEach(([gx,gz],j)=>near[j]=Math.min(near[j],Math.hypot(gx-u,gz-v)));
          for (const side of [-.34,0,.34]) {
            const px=u+side*dz/d,pz=v-side*dx/d;
            assert.ok(!coll.hits({x:px,z:pz},.35) && cAt(px,pz)!==3 && !coll.inTrafficLane(px,pz,hAt(px,pz)),
              'station wall, water or lane at '+[px,pz]);
          }
        }
      }
    }
    for (const c of walks) check(c.p,true);
    doors.forEach(([a,b,r],i)=>assert.ok(near[i]<r,'missed entrance at '+[a,b]));
    for (const tile of yong ? tiles.map(t=>t.join(',')) : ['-1,2']) {
      for (const id of lowDeck[tile]) assert.ok(ways.get(tile).some(w=>hashString(w.pts)===id),'stale street '+id);
    }
    // A missing mask may leave a normal-looking pavement below a ramp.
    // Include generated joins, which used to bridge a trimmed gap.
    for (const c of all) {
      if (!c.trail?.plaza) check(c.p,false);
      for (const end of [0,1]) for (const [q,f,,via] of end?c.n1:c.n0)
        check([...(end?c.p.slice(-2):c.p.slice(0,2)),...(via||[]),...(f?q.p.slice(-2):q.p.slice(0,2))],false);
    }
    if (!yong) {
      assert.ok(malliSamples>80,'keep walking alongside the Malli ramp');
      assert.ok(all.some(c=>c.deck && c.tx===-1 && c.tz===2 && c.l>=25 &&
        Math.hypot(c.p[0]+279,c.p[1]-1049)<5),'retain the clear part of the Hoehyeon sidewalk');
      // A row of pots on the elevated path must not turn into new homes
      // below it. Rebuild this tile through the ordinary road reload path.
      const getNet=()=>npc.walkNets.find(n=>n.tx===-2 && n.tz===2);
      const snapshot=n=>n.chs.map(c=>[c.zn,c.v,c.l]);
      const old=getNet(), previous=snapshot(old);
      const pots=Array.from({length:9},(_,i)=>{
        const x=-525-3*i,z=1091,low=hAt(x,z)+14;
        return {x0:x-1,x1:x+1,z0:z-1,z1:z+1,low,top:low+.8,
          pts:[x-1,z-1,x+1,z-1,x+1,z+1,x-1,z+1]};
      });
      coll.addExtra(pots);
      const next={...old.pk};
      coll.setRoad(key,next,ways.get(key));
      for (let i=0;i<900 && getNet()?.pk!==next;i++) npc.update(1/30,st.pos,'day','clear');
      assert.equal(getNet()?.pk===next,true,'rebuilt Seoul Station paths');
      const current=snapshot(getNet());
      assert.deepEqual(current,previous,'raised fixtures changed street demand');
      coll.extra.splice(-pots.length);
    }
    console.log('Station plaza',key,walks.length,'walks',exits.size,'links',near.map(v=>v.toFixed(1)));
  }
  // Simulate completion of the two streamed GLBs without a GPU. Heights,
  // planting clearance, crowds and the positions of the two decks are real.
  const stroll=()=>npc.crowd.filter(a=>a.ch?.sky);
  for (const e of lm.entries) e.retryAt=Infinity;
  let rests=0,resumes=0;
  for (const [id,x,y,z,low,hour] of [
    ['seoullo-7017',-535,47,1090,true,14.25],
    ['mallidong-plaza',-824,41,1143,false,10],
  ]) {
    st.pos.set(x,y,z);
    camera.position.set(x,y+1.8,z);
    camera.lookAt(x-10,y+1,z+1); camera.updateMatrixWorld();
    plazaLow=low;
    globalThis.__game.hour=hour;
    lm.update(st.pos);
    for (let i=0;i<30;i++) npc.update(1/24,st.pos,'day','clear');
    assert.equal(stroll().length,0,'empty before the deck loads');
    const e=lm.get(id);
    // Sweep both outer limits used by the existing avoidance controller,
    // including the bend above the Malli ramp.
    for (const side of [-1,1]) {
      let prev;
      for (const index of e.stroll) {
        const [[a,b],[c,d]]=e.plat[index].pts;
        const k=.5+side/Math.hypot(c-a,d-b), u=e.x+a+(c-a)*k, v=e.z+b+(d-b)*k;
        if (prev) {
          const [x,z]=prev,n=Math.ceil(Math.hypot(u-x,v-z)/.45);
          for (let j=0;j<=n;j++) {
            const p={x:x+(u-x)*j/n,z:z+(v-z)*j/n}, y=lm.platformAt(p.x,p.z);
            assert.ok(Number.isFinite(y)&&!coll.push(p,.4,y+.45),'obstructed pass on '+id);
          }
        }
        prev=[u,v];
      }
    }
    e.nearLoaded=true;
    const seen=new Map(), directions=new Set(), rested=new Set();
    let gap=100, maxY=0;
    for (let i=0;i<880;i++) {
      npc.update(1/24,st.pos,'day','clear');
      const deck=stroll();
      assert.ok(npc.crowd.length<=(low?7:40) && deck.length<=(low?3:5),'crowd budget');
      for (const a of deck) {
        const last=seen.get(a), d=last&&Math.hypot(a.x-last.x,a.z-last.z);
        assert.ok(!last||d<.28,'walk jumped between floors');
        assert.ok(!a._rd && !a._rb && !a._cp,'joined a party or transit on the street');
        const dy=Math.abs(a.y-lm.platformAt(a.x,a.z,a.y,.45));
        maxY=Math.max(maxY,dy);
        if (i%4===0) assert.ok(!coll.push({x:a.x,z:a.z},.37,a.y+.5),'planter or railing');
        for(const b of deck) if (a!==b) gap=Math.min(gap,Math.hypot(a.x-b.x,a.z-b.z));
        const rest=a.restYaw!=null && a.wt>0;
        if (rest && !last?.rest) rests++;
        if (rest && !a.gaitSpeed && Math.cos(a.yaw-a.restYaw)>.98) rested.add(a);
        if (last && d>.013 && a.gaitMode===1) {
          directions.add(Math.sign(a.x-last.x));
          if (rested.delete(a)) resumes++;
        }
        seen.set(a,{x:a.x,z:a.z,rest});
      }
    }
    console.log('Garden',id,seen.size,'walkers, clearance',gap.toFixed(2),'height error',maxY.toFixed(3));
    assert.ok(gap>.5 && maxY<.08,'model gap or height drift');
    assert.ok(directions.has(-1) && directions.has(1),'missing opposing walkers');
  }
  assert.ok(rests && resumes,'rest then resume the park walk');
  lm.dispose(); npc.dispose(); T.dispose();
  console.log('Seoul plaza citizen contact and grade separation pass');
  process.exit(0);
}

// Same worker and collider as the crossing test. These are in-game seats,
// not surveyed facilities. Check the actual GLB transforms and path light.
async function checkParkWalks() {
  const { create } = await import('../public/npc/npc-places.js');
  const { hashString } = await import('../public/npc/core.js');
  const { localParks, parkIndex } = await import('../src/props/park-props-placement.js');
  const inPark = parkIndex(localParks(json('data/seoul-park-boundaries.json').parks,O),2);
  const { parkPaths } = json('data/npc/templates.json').sp;
  const sites = [[5290,2470],[5394,2817],[12533,4989],[12677,5104],
    [-4871,4499],[-4871,4500],[-5134,8077],[9157,2041]];
  const pl = await create({THREE,scene,ar:{},getJ:async f=>json(f),toX:lon=>(lon-O.lon)*O.kx,toZ:lat=>(O.lat-lat)*O.kz,ok:()=>true});
  __game.hour=15;
  for (const [x,z] of sites.slice(0,park ? sites.length : 1)) {
    const tx=Math.floor(x/CHUNK_SIZE), tz=Math.floor(z/CHUNK_SIZE), tile=tx+','+tz;
    // Two paths run to within a few metres of the tile edge.
    // Test the neighbouring obstacles and road surfaces there as well.
    for (const b of tile==='-10,8' ? [tz,tz+1] : tile==='18,4' ? [tz,tz-1] : [tz]) {
      if (ways.has(tx+','+b)) continue;
      globalThis.self=worker;
      try { await loadTile(tx,b,true); } finally { delete globalThis.self; }
    }
    st.pos.set(x,hAt(x,z),z);
    for(let i=0;i<12;i++) {
      props.update(.25,st.pos,'day');
      if (!props.busy) break;
      await new Promise(setImmediate);
    }
    assert.ok(coll.propObstacles?.length, 'loaded real park furniture');
    // parkPaths keys identify the worker's centreline, not a city-wide
    // c7 allowance. Anchor x/z are rounded game metres near a seat.
    // Optional segment,sample entries are signed lateral offsets in metres.
    assert.ok(parkPaths?.[tile],'missing park anchor at '+tile);
    const approved=ways.get(tile).filter(w=>w.c===7 && parkPaths[tile][hashString(w.pts)]);
    assert.equal(approved.length,1, 'verify park centreline before changing the path table at '+tile);
    assert.ok(!approved[0].bridge && !approved[0].ys && approved[0].w>=2.5);
    for(let i=0;i<900;i++) {
      npc.update(1/30,st.pos,'day','clear');
      if(npc.walkNets.some(n=>n.tx===tx && n.tz===tz)
          && (tile!=='-10,8' || npc.walkNets.some(n=>n.tx===tx && n.tz===tz+1))) break;
    }
    const trails=npc.walkNets.find(n=>n.tx===tx && n.tz===tz)?.chs.filter(c=>c.c===7);
    assert.ok(trails?.length, 'park chain exists at '+tile);
    // An averaged slope split a 4.57 m stretch at Olympic Park. A
    // generic end-to-end link would bypass the path and grade probes.
    if(tile==='25,9') assert.equal(trails.length,1,'split Olympic Park walk');
    if(tile==='-10,8') {
      // The Yeouido seat sits near a seam. Both directions must join
      // within the 34 cm waypoint tolerance, without a crossing wait.
      const north=trails[0], link=north.n0.find(([c,e,cross])=>c.c===7 && c.tz===9 && e && !cross);
      assert.ok(link && link[0].n1.some(([c,e,cross])=>c===north && !e && !cross));
      const p=link[0].p;
      assert.ok(Math.hypot(north.p[0]-p.at(-2),north.p[1]-p.at(-1))<=.34);
    }
    const safe=(x,z,h)=>cAt(x,z)!==3 && !coll.inTrafficLane(x,z,h)
      && !coll.hits({x,z},.29) && Math.abs(hAt(x,z)-h)<1.15;
    // The citizen keeps a floor sample for 30 cm of walking. A short
    // drop at the end of a way may vanish in the mean grade of its hop.
    const checkStep=(x,z,dx,dz,t)=>{
      const dt=Math.min(1,.30/Math.hypot(dx,dz));
      const y=hAt(x+dx*t,z+dz*t);
      for(const f of [Math.max(0,t-dt),Math.min(1,t+dt)])
        assert.ok(Math.abs(y-hAt(x+dx*f,z+dz*f))<.08, 'park step over 8 cm at '+[x,z]);
    };
    const {pts,w} = approved[0];
    const seats=new Set(); let pause=false;
    let samples=0;
    for(const {p,zn,n0,n1} of trails) {
      assert.equal(zn,'park');
      for(let i=0;i<p.length;i+=2) {
        const a=p[i], b=p[i+1];
        const seat=pl.seat({x:a,z:b,activity:'park_leisure'},safe);
        if(seat) {
          assert.ok(seat.trail?.length>=4 && Math.hypot(seat.x-a,seat.z-b)<7);
          // Include the bend around the armrest in the water, lamp and
          // grade probes. The return walk follows these same vertices.
          const q=seat.trail;
          for(let k=2;k<q.length;k+=2) {
            const u=q[k-2],v=q[k-1],dx=q[k]-u,dz=q[k+1]-v,n=Math.ceil(Math.hypot(dx,dz)/.14);
            for(let j=1;j<=n;j++) {
              const px=u+dx*j/n,pz=v+dz*j/n;
              checkStep(u,v,dx,dz,(j-1)/n);
              assert.ok(inPark(px,pz) && safe(px,pz,seat.y) && coll.roofAt(px,pz,Infinity)===-Infinity,
                'blocked bench approach at '+[px,pz]);
            }
          }
          if (i>0 && i+2<p.length || (i ? n1 : n0).some(([c,,cross])=>c.c===7 && !cross)) pause=true;
          seats.add(seat.k);
          pl.free(seat.k);
        }
        if(!i) continue;
        const u=p[i-2],v=p[i-1],d=Math.hypot(a-u,b-v),steps=Math.ceil(d/.14);
        assert.ok(Math.abs(hAt(a,b)-hAt(u,v)) <= .145*d);
        for(let j=0;j<=steps;j++) {
          const x=u+(a-u)*j/steps,z=v+(b-v)*j/steps;
          checkStep(u,v,a-u,b-v,j/steps);
          if(tile==='10,4' && j)
            assert.ok(Math.abs(hAt(x,z)-hAt(x-(a-u)/steps,z-(b-v)/steps))<=.145*d/steps,
              'short dip on Seoul Forest trail');
          assert.ok(inPark(x,z) && safe(x,z,hAt(x,z)) && coll.roofAt(x,z,Infinity)===-Infinity,'unsafe park walk at '+[x,z]);
          assert.ok(pts.some(([u,v],k)=>k>0 && segProj(x,z,...pts[k-1],u,v)[3]<=(w*.5-.29)**2),
            'body reaches the edge of the path at '+[x,z]);
          samples++;
        }
      }
    }
    assert.ok(seats.size,'reachable seat at '+tile);
    // Reversing at an isolated endpoint starts a wait before idle() can
    // look for a seat. A walk-by counts only at an interior or linked stop.
    assert.ok(pause, 'no usable resting point at '+tile);
    if (tile==='10,4') assert.ok([...seats].some(k=>k.endsWith(':529071:246131')), 'reach the slatted seat beyond both light and shelter');
    if (tile==='25,10' || tile==='-10,8') {
      // Olympic Park. Replay the last bend of a real visit after a bench
      // break. Three neighbours are chatting across the final waypoint.
      // Yeouido. A second recorded visit ended 52 m from the original
      // path's first vertex. A direct return crosses three separate obstacle spans.
      const isolated=tile==='-10,8';
      const path=isolated
        ? [-4865.87,4454.62,-4906,4465,-4910,4465,-4917,4470,-4920,4470,-4924,4471]
        : [12680,5118,12673.8,5071.2,12663.71,5059.97,12663.71,5057.97,12661.71,5057.97];
      const arch=npc.crowd[0]?.arch ?? npc.active[0]?.arch;
      const citizen=(i,x,z)=>({
        npc:{uuid:'park-visitor-'+i,age:i?38:91,displayName:'빈',districtShort:npc.activeGu},
        isCrowd:true,arch,x,z,y:hAt(x,z),vi:0,d:1,pts:[x,z],ch:{c:9},ln:0,wt:240,
        activity:'walk',spd:.59,spd0:.59,hs:1,hs0:i+1,hM:1.7,yaw:-1.7,p:0,c:0x879cac,sw:.23
      });
      const group=isolated ? [] : [citizen(1,12662.60,5057.63),citizen(2,12662.40,5056.26),citizen(3,12661.31,5057.12)];
      const start=isolated ? citizen(0,-4923.68,4470.92) : citizen(0,12663.71,5058.29);
      const visit={...start,pts:path,vi:path.length/2-1,wt:isolated?0:12,_np:{gates:[],ch:trails[0]}};
      // The offline DEM is loaded into this fixture, not Streamer's
      // live tile cache. Keep the same deck choice with its detail heights.
      const {pickY}=await import('../src/streamer.js'), surface=coll.surfaceAt;
      coll.surfaceAt=(x,z,h=Infinity,s=1.6)=>pickY(hAt(x,z),coll.roadAt(x,z,h+s,h),h);
      const previous=npc.crowd.splice(0,npc.crowd.length,visit,...group);
      const others=npc.active.splice(0);
      let turn=-1,joined=-1,floorGap=0;
      for(let i=0;i<2400;i++) {
        const {x,z}=visit;
        npc.update(1/15,st.pos,'day','clear');
        assert.ok(npc.crowd.includes(visit) && Math.hypot(visit.x-x,visit.z-z)<.08,'no disappearance or teleport');
        assert.ok(!visit.xg && !visit._crossWalk && !visit.st && safe(visit.x,visit.z,hAt(visit.x,visit.z)),
          'return without cutting over the armrest or sitting again');
        assert.ok(group.every(a=>Math.hypot(a.x-visit.x,a.z-visit.z)>.60),'do not pass through a conversation');
        if(visit._np?.back) {
          const pavement=coll.sidewalkAt(visit.x,visit.z,2);
          const floor=pavement>-1e8 ? pavement : coll.surfaceAt(visit.x,visit.z,visit.y,.9);
          floorGap=Math.max(floorGap,Math.abs(visit.y-floor));
        }
        if(visit.d<0 && turn<0) turn=i;
        if(visit.ch===trails[0] && joined<0) joined=i;
        if(joined>=0 && i>joined+45)break;
      }
      if(isolated) assert.ok(turn>=0 && turn<15,'isolated destination has no direct connection');
      else assert.ok(turn>=18*15 && turn<=30*15, 'honour the 12 s pause and wait for room before turning');
      assert.ok(joined>turn && Math.hypot(visit.x-path[0],visit.z-path[1])>1,'walk back onto the same path and continue');
      assert.ok(floorGap<.12,'float or sink on the slope: '+floorGap);
      if (isolated) {
        // Both directions at the tile join, then a point on a single
        // leg. Reaching the temporary point must not restart the detour.
        const north=trails[0], south=north.n0.find(([c])=>c.c===7 && c.tz===9)[0];
        const seam=[-4878.02,4497.17], mid=[-4877.81,4499.57];
        for(const [px,pz,rise=0] of [seam,mid,[...seam,4]]) for(const d of [1,-1]) {
          const ch=d===1?south:north, i=d===1?0:3;
          const a={...citizen(0,ch.p[2*i],ch.p[2*i+1]),pts:ch.p,ch,vi:i+d,d,wt:0,spd:1.15,spd0:1.15};
          npc.crowd.splice(0,npc.crowd.length);
          st.pos.set(px,hAt(px,pz)+rise,pz);
          npc.update(1/15,st.pos,'day','clear');
          npc.crowd.splice(0,npc.crowd.length,a);
          let gap=Infinity;
          for(let k=0;k<400 && d*(4497-a.z)<7;k++) {
            npc.update(1/15,st.pos,'day','clear');
            assert.ok(npc.crowd.includes(a) && safe(a.x,a.z,hAt(a.x,a.z)));
            gap=Math.min(gap,Math.hypot(px-a.x,pz-a.z));
          }
          assert.ok(d*(4497-a.z)>=7,'continue past the visitor');
          assert.ok(rise ? gap<.2 : gap>.6, 'respect shoulder room on the same level only');
        }
        st.pos.set(x,hAt(x,z),z);
      }
      npc.crowd.splice(0,npc.crowd.length,...previous);
      npc.active.splice(0,npc.active.length,...others);
      coll.surfaceAt=surface;
    }
    console.log('[PASS] Park path', {tile, samples, seats:seats.size});
  }
  props.dispose();
}
if (park) { await checkParkWalks(); process.exit(0); }

// Independent measurement. Interpolate the actual rendered V coordinate
// underfoot, including at clipped seams, rather than asking the link builder.
const uvs=new Map(built.map(p=>[p.pos,p.uv]));
const stripe=(x,z)=>{
 let cross=-Infinity, stop=-Infinity, sd=-Infinity;
 for(const {p,s,d} of coll._rc(x,z)){
  const uv=uvs.get(p);
  for(let i=0;i<s.length;i+=3){
   const a=s[i],b=s[i+1],c=s[i+2];
   if(d[a/3]!==2&&d[a/3]!==1)continue;
   const bx=p[b]-p[a],bz=p[b+2]-p[a+2],cx=p[c]-p[a],cz=p[c+2]-p[a+2],fx=x-p[a],fz=z-p[a+2],den=bx*cz-cx*bz;
   const q=(fx*cz-fz*cx)/den,r=(bx*fz-fx*bz)/den;
   if(!(q>=-1e-4&&r>=-1e-4&&q+r<=1.0001))continue;
   const y=p[a+1]*(1-q-r)+p[b+1]*q+p[c+1]*r;
   if(d[a/3]===1){sd=Math.max(sd,y);continue}
   const v=uv[a*2/3+1]*(1-q-r)+uv[b*2/3+1]*q+uv[c*2/3+1]*r;
   if(v>=0&&v<=3.601)cross=Math.max(cross,y);
   else stop=Math.max(stop,y);
  }
 }
 return isFinite(sd)?3:isFinite(cross)?2:isFinite(stop)?1:0;
};


// Wait for publication of the complete junction graph. Traffic advances
// a fixed number of frames independent of the time-sliced sidewalk build.
for (let i=0; i<900 && npc.walkNets.length<built.length; i++)
  npc.update(1/30,st.pos,env.tod,'clear');
assert.equal(npc.walkNets.length,built.length);

if(hongdae){
  // A public break at Hongdae Entrance. This crosses the census quarter
  // and the regular half-hour, so it works with or without a worker.
  const id='042ad273b6ee446287ad8ecc7cf8c267';
  const signals=[];
  globalThis.__game.nationsim={observe:(...args)=>signals.push(args)};
  setupClock.mock.restore();
  startButton.dispatchEvent(new Event('click'));
  await import('../public/npc/npc-ui.js'); // loaded asynchronously by the manager
  book[id]={a:.28,bond:{at:Date.now()-9e4,status:'close',trust:6,friends:true}};
  globalThis.__game.hour=19.99;
  step();
  const a=npc.active.find(actor=>actor.npc.uuid===id);
  const offer=npc.meetingSpot(id);
  assert.ok(a && offer && !(a.wt>0),'preview keeps the friend walking');
  const {x,z}=a, before=npc.refreshCount, visit=offer.wait();
  assert.ok(visit.here() && !visit.near() && !npc.meetingSpot(id));
  // A previous four-second walk offer is still visible when the player
  // accepts a different invitation. Put it first in the old cast so the
  // refresh has to distinguish the two, even on the same pavement.
  const prior=npc.active.find(p=>p!==a && p.npc.age>=19 && !p.cmp && !p._escort && !p.ab);
  assert.ok(prior);
  Object.assign(prior,{x:st.pos.x,z:st.pos.z-2,y:st.pos.y,afterMeet:{start:19.5,end:21,id:prior.npc.uuid,offered:true}});
  npc.active.unshift(npc.active.splice(npc.active.indexOf(prior),1)[0]);
  globalThis.__game.hour=20.001;
  for(let i=0;i<30;i++) step();
  assert.ok(npc.refreshCount>before && visit.here() && npc.active.includes(a),'same friend at the agreed stop');
  assert.equal(npc.active.filter(actor=>actor.npc.uuid===id).length,1);
  assert.ok(Math.hypot(x-a.x,z-a.z)<.1 && coll.kindAt(a.x,a.z)!==1);
  // The appointment takes precedence over the host's ordinary trip home.
  // Run the auto-life controller and real walker on the same recorded path.
  const { create } = await import('../public/npc/npc-life.js');
  const { walker } = await import('../public/nav/nav.js');
  const button=element(), noop=()=>{}, thought=element();
  thought.getBoundingClientRect=()=>({top:0});
  Object.assign(document,{ createElement:()=>({...element(),firstChild:button,lastChild:thought}),
    head:{append:noop}, addEventListener:noop, removeEventListener:noop });
  document.body.append=noop; document.body.classList.contains=()=>false;
  const g={st,keys:new Set(),streamer:{...streamer,collider:coll},heightAt:hAt,coverAt:cAt,manifest,traffic:T};
  const data=json('data/npc/life.json'), n=npc.citizens.find(c=>c.displayName==='신혜란' && c.districtShort==='마포구');
  const walk=walker(g,{pace:true}), ui=json('data/npc/templates.json').ui;
  const life=create({g,data,nav:{walker:()=>walk},coll,ui,active:()=>npc.active,find:npc.who});
  const h=globalThis.__game.hour, b=n.plan.find(r=>r[0]<=h && h<r[1]);
  assert.equal(b[2],'home_rest');
  const ctx={n,b,h,an:n.anchors.home,meeting:visit};
  button.onclick();
  life.step(1/30,ctx);
  assert.ok(walk.on && walk.job.x===x && walk.job.z===z && walk.job.r===2.6,'walk to the waiting friend');
  button.onclick();
  assert.ok(!walk.on && visit.here() && !g.keys.size,'manual takeover preserves the appointment');
  button.onclick();
  life.step(1/30,ctx);
  await new Promise(resolve=>setImmediate(resolve));
  assert.ok(walk.on,'completion of a cancelled walk cannot stop its replacement');
  // Walk the Hongdae pavement from behind. A correct drawer response
  // alone didn't prevent this friend from facing 174 degrees away.
  const from = st.pos.clone(), length = Math.hypot(x-from.x,z-from.z);
  let peak=0, wave=0, leads=false;
  for(let i=0;i<240;i++){
    const k=Math.min(1-2.5/length,1.45*i/30/length);
    st.pos.set(from.x+(x-from.x)*k,0,from.z+(z-from.z)*k);
    st.pos.y=hAt(st.pos.x,st.pos.z);
    camera.position.copy(st.pos); camera.position.y+=1.6;
    camera.lookAt(x,a.y+1.6,z); camera.updateMatrixWorld();
    const yaw=a.yaw, hand=a.wv>0;
    step();
    life.step(1/30,ctx);
    await new Promise(resolve=>setImmediate(resolve));
    peak=Math.max(peak,Math.abs(yaw-a.yaw));
    if(a.wv>0 && !hand) wave++;
    // A near half-turn can go either way. Look in its direction while
    // the feet are still planted, before the body catches up.
    const arc=a.meetTurn?.arc;
    if(Math.abs(a.hdY)>.3 && Math.abs(arc)>1 && a.hdY*arc>0 && Math.abs(a.yaw-yaw)<1e-6) leads=true;
    assert.ok(visit.here() && Math.hypot(x-a.x,z-a.z)<.1 && !a._crossWalk);
  }
  const gap=Math.atan2(st.pos.x-a.x,st.pos.z-a.z)-a.yaw;
  assert.ok(visit.near() && Math.cos(gap)>.99 && peak<.14 && leads && wave===1,
    JSON.stringify({gap,peak,leads,wave}));
  assert.ok(!walk.on && !g.keys.size && button.textContent===data.ap.btn[0] && !st.lifeChat && visit.here(),
    'stop at speaking distance and wait for the player to start talking');
  life.end();
  const floor=st.pos.y;
  st.pos.y+=5;
  assert.ok(!visit.near(),'a floor above is not a meeting');
  assert.equal(npc.interactNearest(),false,'recheck before acting on the old prompt');
  step();
  assert.notEqual(npc.nearest?.npc.uuid,id,'no prompt for a friend under a bridge');
  assert.equal(npc.interactNearest(),false,'no fallback to an unrelated contact');
  st.pos.y=floor;
  step();
  // A passer-by can walk closer than the person who just waved us over.
  const guest=npc.active.find(b=>b!==a && b.npc.age>=19 && !b.cmp && !b._escort && !b.ab);
  assert.ok(guest);
  const gx=st.pos.x+(a.x-st.pos.x)*.45, gz=st.pos.z+(a.z-st.pos.z)*.45;
  Object.assign(guest,{x:gx,z:gz,y:coll.sidewalkAt(gx,gz),wt:2,hl:0});
  step();
  assert.ok(visit.near() && npc.canMeet(guest));
  assert.equal(npc.nearest?.npc.uuid,id,'choose the meeting before a passing neighbour');
  visit.release();
  step();
  assert.equal(npc.nearest?.npc.uuid,guest.npc.uuid,'resume ordinary proximity after cancellation');
  for(let i=0;i<20;i++) step();
  assert.ok(!visit.here() && !a.meetUntil && !a.meetTurn,'release an unfinished meeting');
  assert.deepEqual(signals,[],'arrival and cancellation do not count as meeting or walking together');
  // The 3.2 s social scan occasionally lands exactly on this frame on
  // a fast device. It must not start a 5.4 s conversation during goodbye.
  assert.ok(a.chatGap > 0 && !(a.talkT > 0));
  assert.ok(!npc.stepSocialNow().some(e=>e.sp===a || e.li===a));
  // Same Hongdae stop. The drawer test exercises the two real replies.
  // Start here at its handoff, facing the same direction as the friend.
  const lead = 2.57, d = Math.hypot(a._tx-a.x,a._tz-a.z);
  const ux = (a._tx-a.x)/d, uz = (a._tz-a.z)/d;
  const origin = {x:a.x-lead*ux,z:a.z-lead*uz};
  st.pos.set(origin.x,hAt(origin.x,origin.z),origin.z);
  a.wt=.5;
  step();
  const who = book[id].bond;
  who.walked=who.greeted=true;
  a.afterMeet={id,place:offer.name,start:19.5,end:21,revision:who.revision};
  const s = () => savedBook?.[id]?.m?.filter(q=>q[5]?.[1]==='meetWalk').length || 0;
  let spacing=Infinity;
  for(let i=0;i<220 && !s();i++){
    if(i>42){
      st.pos.x+=ux*1.4/30; st.pos.z+=uz*1.4/30; st.pos.y=hAt(st.pos.x,st.pos.z);
    }
    camera.position.set(st.pos.x-4*ux,st.pos.y+2.5,st.pos.z-4*uz);
    camera.lookAt(st.pos.x,st.pos.y+1.55,st.pos.z);
    camera.updateMatrixWorld();
    if(i===67)globalThis.__game.hour=20.51;
    step();
    spacing=Math.min(spacing,Math.hypot(st.pos.x-a.x,st.pos.z-a.z));
    assert.ok(npc.active.includes(a),'same friend after the roster changes');
    assert.equal(coll.kindAt(a.x,a.z,true),2);
    if(i===42)assert.ok(a.bondRead && !s(),'reading the bubble is not walking');
  }
  assert.equal(s(),1,'walking side by side leaves exactly one memory');
  assert.ok(spacing>.62 && !a.bkT && !a.afterMeet,'make room without bumping the player');
  // Return to the end of the walk the next evening. The friend
  // recognises us on sight. We can also pass without talking.
  const clock=Date.now, end=st.pos.clone(), priorScore=book[id].a;
  const revisit=day=>{
    Date.now=()=>clock()+day*86400000;
    st.pos.copy(from); globalThis.__game.hour=18; step(); step();
    globalThis.__game.hour=19.625; step(); step();
    st.pos.copy(end);
    const next=npc.active.find(q=>q.npc.uuid===id);
    assert.ok(next);
    let seen=false,nod=0,blocked=5;
    const old=document.body.classList.contains;
    document.body.classList.contains=k=>k==='ui-modal' && blocked>0;
    for(let i=0;i<210;i++){
      const dx=next.x-st.pos.x,dz=next.z-st.pos.z,d=Math.hypot(dx,dz);
      if(d>2.48 && !seen){
        st.pos.x+=dx/d*1.4/30; st.pos.z+=dz/d*1.4/30;
        st.pos.y=hAt(st.pos.x,st.pos.z);
      }
      camera.position.set(st.pos.x-4*ux,st.pos.y+2.5,st.pos.z-4*uz);
      camera.lookAt(next.x,next.y+1.5,next.z); camera.updateMatrixWorld();
      step();
      if (blocked>0 && d<4.4) {
        assert.ok(!next.walkBack,'a phone overlay must not consume the greeting');
        blocked--;
      }
      seen ||= !!next.walkBack;
      nod=Math.max(nod,next.nodWeight || 0);
    }
    document.body.classList.contains=old;
    return {seen,nod,next};
  };
  const chance=revisit(1);
  assert.ok(chance.seen && chance.nod>.6 && !chance.next.meetTurn && !chance.next.meetUntil);
  const hello=book[id].walkHello;
  assert.ok(hello && !revisit(2).seen && book[id].walkHello===hello);
  assert.equal(s(),1);
  assert.equal(book[id].a,priorScore,'no passive credit for passing a familiar corner');
  assert.deepEqual(signals,[['walk']],'one completed walk, no repeat for a roster change or later greeting');
  Date.now=clock;
  // A day change within one simulation time slot updates the far crowd too.
  // The downtown night curve is higher on Friday than on Wednesday.
  const game=globalThis.__game;
  game.hour=23;
  const demand=day=>{
    game.weekday=day;
    npc.update(1/30,st.pos,'night','clear');
    // The near roster refresh defers the far crowd by one frame.
    const refresh=npc.refreshCount;
    npc.update(1/30,st.pos,'night','clear');
    assert.equal(npc.refreshCount,refresh,'a stable weekday keeps the near roster');
    return npc.ambient.stats().want;
  };
  const wed=demand(3), fri=demand(5);
  assert.ok(wed>0 && fri>wed,'Friday night brings more walkers to Hongdae');
  assert.equal(demand(3),wed,'return to the weekday population');
  console.log('[PASS] Hongdae appointment through a roster refresh and Friday night crowd');
  process.exit(0);
}

for (let i=0; i<100; i++) step();
const chains=npc.walkNets.flatMap(n=>n.chs);
const end=(c,e)=>e ? c.p.slice(-2) : c.p.slice(0,2);
const order=new Map(chains.map((c,i)=>[c,i]));
// Probe the actual alley paths, including all non-crossing links. The old
// 3.4 m alley continued another 3.4 m into the 18 m carriageway.
if (alley || survey) {
  let points=0,hits=0,walls=0,nearest=Infinity,length=0;
  const probe=(a,b)=>{
    const d=Math.hypot(a[0]-b[0],a[1]-b[1]), n=Math.max(1,Math.ceil(d/.4));
    for(let i=0;i<=n;i++){
      const s=i/n,x=a[0]+(b[0]-a[0])*s,z=a[1]+(b[1]-a[1])*s;
      points++;
      nearest=Math.min(nearest,Math.hypot(x-X,z-Z));
      if(coll.inTrafficLane(x,z,hAt(x,z)))hits++;
      if(coll.roofAt(x,z,Infinity)>-1e8){
        const y=coll.sidewalkAt(x,z,2);
        if(coll.push({x,z},0,y>-1e8?y:coll.surfaceAt(x,z,hAt(x,z),.9))) walls++;
      }
    }
  };
  for(const a of chains) {
    if(a.c>4) {
      length+=a.l;
      for(let k=2;k<a.p.length;k+=2) probe(a.p.slice(k-2,k),a.p.slice(k,k+2));
    }
    for (const e of [0,1]) for (const [b,f,cross] of (e?a.n1:a.n0))
      if (!cross && (a.c>4 || b.c>4) && order.get(a)<order.get(b)) probe(end(a,e),end(b,f));
  }
  // The broad-street test above only traverses endpoint links. Check
  // connections to interior pavement vertices independently as well.
  let exits=0;
  for (const a of chains) if (a.c>4 && manifest.chunks[a.tx+','+a.tz]) for (const e of [0,1]) {
    const hop=e?a.hp1:a.hp0;
    if (!hop) continue;
    const [b,v,cross]=hop, [x,z]=end(a,e);
    const dx=b.p[v*2]-x,dz=b.p[v*2+1]-z,d=Math.hypot(dx,dz);
    assert.ok(b.c<=4 && !cross && v>0 && v<b.p.length/2-1 && d>0 && d<=5 && (b.n0.length||b.n1.length));
    const tx=b.p[v*2],tz=b.p[v*2+1];
    assert.ok(coll.crossingPaved([x,z,coll.sidewalkAt(x,z)],[tx,tz,coll.sidewalkAt(tx,tz)],true),
      'the entire alley exit stays on the pavement between samples');
    for (let i=0,n=Math.ceil(d/.1),y0=coll.sidewalkAt(x,z);i<=n;i++) {
      const u=x+dx*i/n,w=z+dz*i/n,y=coll.sidewalkAt(u,w);
      assert.ok(Math.abs(y-y0)<.2 && cAt(u,w)!==3 && !coll.push({x:u,z:w},.4,y),'continuous pavement to the corner');
      for (const off of [0,-.4,.4]) {
        const px=u+off*dz/d,pz=w-off*dx/d;
        assert.ok(coll.roofAt(px,pz,Infinity)<-1e8 && !coll.inTrafficLane(px,pz,hAt(px,pz)),'avoid the lane and building');
      }
      y0=y;
    }
    exits++;
  }
  console.log({points,hits,walls,nearest,length,exits});
  if(alley){
    assert.ok(coll.inTrafficLane(X,Z,hAt(X,Z)));
    assert.ok(!coll.inTrafficLane(X,Z,hAt(X,Z)+5),'do not shadow a different deck');
    assert.ok(length>1200 && points>3000 && nearest>3 && nearest<18,'preserve the market alleys');
    assert.equal(hits,0,'shared lanes do not cross wide roads');

    // Seoul Natl Univ station market. Both ends of this street were
    // turning walkers back onto the parallel lane instead of the sidewalk.
    const lane=chains.find(a=>a.c>4 && Math.hypot(a.p.at(-2)+2107.9437,a.p.at(-1)-9400.7913)<.03);
    assert.ok(lane?.hp1 && lane.n1.length===1 && lane.n1[0][0].c>4,'pavement exit alongside the return path');
    const [path,vi]=lane.hp1, [ex,ez]=end(lane,1), tx=path.p[vi*2],tz=path.p[vi*2+1];
    const dx=ex-lane.p.at(-4), dz=ez-lane.p.at(-3), r=2/Math.hypot(dx,dz);
    const visitor={
      npc:{uuid:'market-visitor',age:28,displayName:'빈',districtShort:npc.activeGu},arch:npc.crowd[0].arch,
      isCrowd:true,x:ex-dx*r,z:ez-dz*r,y:hAt(ex-dx*r,ez-dz*r),vi:lane.p.length/2-1,d:1,pts:lane.p,ch:lane,ln:0,
      activity:'walk',spd:1.4,spd0:1.4,hs:1,hs0:2,hM:1.7,yaw:Math.atan2(dx,dz),p:0,c:0x879cac,sw:.23
    };
    const previous=npc.crowd.splice(0,npc.crowd.length,visitor);
    let reached=false;
    for (let i=0;i<190;i++) {
      const {x,z}=visitor;
      step();
      const {x:u,z:w,y}=visitor;
      assert.ok(npc.crowd.includes(visitor) && Math.hypot(u-x,w-z)<.08,'no replacement or jump');
      assert.ok(!visitor.xg && !visitor._crossWalk && !coll.inTrafficLane(u,w,hAt(u,w)) && !coll.push({x:u,z:w},.4,y));
      if (visitor.ch===path && Math.hypot(u-tx,w-tz)<.4) reached=true;
    }
    assert.ok(reached && visitor.ch===path && Math.hypot(visitor.x-tx,visitor.z-tz)>1,'continue along the pavement');
    assert.ok((visitor.x-tx)*(tx-ex)+(visitor.z-tz)*(tz-ez)>0,'do not double back on entry');
    npc.crowd.splice(0,npc.crowd.length,...previous);

    // Same pavement and separation as a mobile conversation interrupted
    // by the refresh. Force the half-hour key even without a census worker.
    const { beginTalk }=await import('../public/npc/npc-life.js');
    const px=-2129.240,pz=9320.965,x=-2129.486,z=9319.611;
    st.pos.set(px,coll.sidewalkAt(px,pz),pz);
    assert.equal(coll.kindAt(px,pz),2);
    assert.equal(coll.kindAt(x,z),2);
    globalThis.__game.hour=13.99;
    step();
    const adult=npc.citizens.find(n=>n.age>=20);
    // A new speaker must not inherit another pedestrian's greeting,
    // conversation or signal wait from the preceding street simulation.
    const speaker={arch:npc.crowd[0].arch,npc:adult,x,y:coll.sidewalkAt(x,z),z,
      vi:0,pts:[x,z],d:1,hs:1,hs0:7,spd:1.2,p:0,yaw:0,hM:1.68,hl:0,wt:0,_escort:false,cmp:null,activity:'park_leisure'};
    npc.active.length=0; npc.active.push(speaker);
    let credited=0;
    const chat=beginTalk(speaker,st.pos,28,'Hello',()=>credited++);
    assert.ok(chat?.present(npc.active));
    const before=npc.refreshCount;
    globalThis.__game.hour=14;
    for(let i=0;i<90;i++)step();
    assert.ok(npc.refreshCount>before && chat.present(npc.active));
    assert.equal([...npc.active,...npc.crowd].filter(a=>a.npc.uuid===adult.uuid).length,1);
    assert.ok(chat.finish(npc.active));
    assert.equal(credited,1);
    // 37.48295741,126.95174577. A straight segment between two clear
    // waypoints used to cut 30 cm into a building. Exercise steering too,
    // since a walker can advance to the next target before reaching a bend.
    const shop=chains.find(c=>c.c>4 && Math.hypot(c.p[0]+2301.41,c.p[1]-9274.66)<.04);
    assert.ok(shop?.l>120,'retain the entire lane past the building');
    st.pos.set(-2316,hAt(-2316,9263),9263);
    for(let i=0;i<60;i++) step();
    const guest={...visitor,npc:{...visitor.npc,uuid:'corner-visitor'},ch:shop,pts:shop.p,
      x:shop.p[4],z:shop.p[5],y:hAt(shop.p[4],shop.p[5]),vi:3,d:1,_tv:-1,_walk:null,
      yaw:Math.atan2(shop.p[6]-shop.p[4],shop.p[7]-shop.p[5])};
    npc.crowd.length=npc.active.length=0;
    npc.crowd.push(guest);
    let near=0;
    for(let i=0;i<230 && guest.x>-2321;i++) {
      const ax=guest.x,az=guest.z;
      npc.update(.05,st.pos,env.tod,'clear');
      const {x,z,y}=guest;
      assert.ok(npc.crowd.includes(guest) && Math.hypot(x-ax,z-az)<.1,'same walker, continuous stride');
      if(Math.abs(x+2316.60)<1.6) {
        near++;
        assert.ok(!coll.push({x,z},.4,y) && !coll.inTrafficLane(x,z,hAt(x,z)),'pass outside the wall');
      }
    }
    assert.ok(guest.x<=-2321 && near>25,'continue beyond the corner');
    assert.equal(walls,0,'no solid wall through the market lanes');
    console.log('[PASS] Clear shopfront, market exit and conversation across the schedule change');
    process.exit(0);
  }
}
const stats={lat,lon,total:0,painted:0,stopBar:0,gap:0,wide:0,deadEnds:0,kerbRoutes:0};
if (survey) Object.assign(stats,{levelGaps:0,nearSignals:0,mappedSignals:0,checkedSignals:0,bareRoad:0,bareGround:0,mixed:0,
  roadNoZebra:0,groundNoZebra:0});
// T.pedLight only sees lights within 650 m of the player. Include the
// corners of the 3x3 too, using the same reach as the traffic manager.
function mappedLight(x,z) {
  let best, dist=Infinity;
  for (const l of T.graph.lights) {
    const d=(l[0]-x)**2+(l[1]-z)**2;
    if (!(l.dup>=0) && d<((l[7]||12)+18)**2 && d<dist) { best=l; dist=d; }
  }
  return best;
}
function gapPoint(x,z,length,surface,zebra) {
  if (!process.argv.includes('--points')) return;
  console.log(JSON.stringify({lat:+(O.lat-z/O.kz).toFixed(7),lon:+(O.lon+x/O.kx).toFixed(7),
    linkMetres:+length.toFixed(2),surface,zebra,signalNearby:!!mappedLight(x,z)}));
}
// Older versions of the game only support the geometry comparison.
const check=survey && npc.walkNets.some(n=>n.bars) && (await import('../public/npc/crosswalk.js')).crossingClear;
function checkCycle(x,z,dx,dz,d) {
  const light=mappedLight(x,z);
  if (!light) return;
  const cycle=light[6]&SIGNAL_FLAG.DIAGONAL ? 55 : 42;
  const traffic={pedLight:()=>light}, walker={spd:1.2,_np:{}};
  let t, admitted=0;
  const go=(_,__,u,v,ahead)=>{
    const axis=Math.abs(u*light[2]+v*light[3])>=.65*Math.hypot(u,v) ? 0 : 1;
    return signalPhaseState(light,t-light[4]+ahead,axis).ped>.9 && !signalFlash();
  };
  for (let i=0;i<cycle*10;i++) {
    t=i/10;
    if (!go(x,z,dx,dz,0) || !go(x,z,dx,dz,.5) || !check(walker,traffic,go,x,z,dx,dz)) continue;
    assert.ok(t+d/walker._np.speed <= (t<21?21:t<42?42:55),'late start at '+x+','+z);
    admitted++;
  }
  assert.ok(admitted>0,'no opening in a full cycle at '+x+','+z);
  stats.checkedSignals++;
}
// The surveyed northwestern kerb at Yongsan is 35 cm beyond the
// end of the measured mesh. Keep it in the survey's bareRoad count.
function kerbStep(p,x,z) {
  if (!p?.site || stripe(x,z)!==0 || Math.abs(p.x+1341.6)>.02 || Math.abs(p.z-3388.2)>.02) return false;
  const s=(x-p.x)*p.ux+(z-p.z)*p.uz, u=(x-p.x)*p.uz-(z-p.z)*p.ux;
  const y=coll.roadAt(x,z);
  return s>=-9.9 && s<=-9.38 && Math.abs(u)<1.2 && coll.kindAt(x,z)>0 &&
    Math.abs(y-hAt(x,z))<.3 && !coll.push({x,z},.4,y);
}
const corners=[];
let target;
for (const a of chains) if (a.c<=4) for (const e of [0,1]) {
  const links=e?a.n1:a.n0;
  if (!links.length) stats.deadEnds++;
  for (const q of links) {
    const [b,eb,cross,via]=q;
    if (b.c>4 || order.get(a)>=order.get(b)) continue;
    const [ax,az,bx,bz]=via || [...end(a,e), ...end(b,eb)];
    const d=Math.hypot(ax-bx,az-bz), mx=(ax+bx)/2, mz=(az+bz)/2;
    if (d<=4) continue;
    if (yongsan && !via) corners.push({a,e,q,d,ax,az,bx,bz,mx,mz});
    if (!cross) {
      if (survey && d>5.2 && [1,2,3].some(i=>coll.kindAt(ax+(bx-ax)*i/4,az+(bz-az)*i/4)===0)) {
        stats.levelGaps++;
        if (T.pedLight(mx,mz)) stats.nearSignals++;
        if (mappedLight(mx,mz)) stats.mappedSignals++;
        gapPoint(mx,mz,d,'walkable',false);
      }
      continue;
    }
    stats.total++;
    if (check) checkCycle(mx,mz,bx-ax,bz-az,d);
    let surfaces=0;
    if (via) {
      stats.kerbRoutes++;
      // A 65 cm stride can miss an asphalt seam at the edge of the kerb.
      const fine=Math.ceil(d/.1);
      for (let i=0; i<=fine; i++) {
        const x=ax+(bx-ax)*i/fine, z=az+(bz-az)*i/fine;
        const material=stripe(x,z);
        surfaces |= 1 << material;
        assert.ok(material>=2 || kerbStep(q[6],x,z),'unpainted step at '+x+','+z);
      }
    }
    const n=Math.ceil(d/.65);
    for (let i=0; i<=n; i++) surfaces |= 1 << stripe(ax+(bx-ax)*i/n,az+(bz-az)*i/n);
    if (surfaces & 1) {
      stats.gap++;
      if (survey) {
        let road=false, ground=false, zebra=false;
        for (let i=0,count=Math.ceil(d/.15); i<=count; i++) {
          const x=ax+(bx-ax)*i/count, z=az+(bz-az)*i/count;
          const material=stripe(x,z);
          if (!material) {
            if (coll.kindAt(x,z)===1) road=true; else ground=true;
          } else if (material===2) zebra=true;
        }
        if (road && ground) stats.mixed++;
        else if (road) stats.bareRoad++;
        else if (ground) stats.bareGround++;
        if (!zebra && road) stats.roadNoZebra++;
        if (!zebra && !road && ground) stats.groundNoZebra++;
        gapPoint(mx,mz,d,road ? ground ? 'mixed' : 'road' : ground ? 'ground' : 'seam',zebra);
      }
    }
    if (surfaces & 2) stats.stopBar++;
    if (!(surfaces & 3) && surfaces & 4) {
      stats.painted++;
      if (d>18.5) stats.wide++;
    }
    if (via && (kerb ? q[6]?.site : d>28) && Math.hypot(mx-X,mz-Z)<3) target={a,e,q,d,ax,az,bx,bz,mx,mz};
  }
}
console.log(stats);
if (survey) process.exit(0);

const arch=npc.crowd[0]?.arch || npc.active[0].arch;
function atEnd(ch,side,link,uuid) {
  const [x,z]=end(ch,side), choices=side?ch.n1:ch.n0;
  const actor={
    npc:{uuid,age:28,displayName:'강',districtShort:npc.activeGu},
    arch, isCrowd:true,
    x,y:hAt(x,z),z,pts:ch.p,ch,vi:side?ch.p.length/2-1:0,d:side?1:-1,activity:'walk',ln:.15,
    spd:1.2,spd0:1.2,hs:1,hs0:choices.indexOf(link)+choices.length-1,hM:1.7,yaw:0,p:0,c:0x879cac,sw:.23
  };
  return {actor,x,z,red:0,entered:0,done:0,goal:link[0]};
}

// From a Gangnam side street to the opposite pavement. Only the citizen's
// starting pose is staged. The signal, paint and vehicle routes are live.
if (alleyCross) {
  const lane=chains.find(a=>a.c>4 && Math.hypot(a.p.at(-2)-X,a.p.at(-1)-Z)<.02);
  assert.ok(lane?.hp1,'the alley has an exit onto the sidewalk');
  const [path,v]=lane.hp1, zebra=path.n1.find(q=>q[3]);
  assert.ok(zebra,'a painted crossing at the end of that sidewalk');
  const [ax,az,bx,bz]=zebra[3], mx=(ax+bx)/2, mz=(az+bz)/2;
  assert.ok(T.pedLight(mx,mz));
  const {actor:w,x,z}=atEnd(lane,1,lane.n1[0],'gangnam-walker');
  const dx=x-lane.p.at(-4), dz=z-lane.p.at(-3), r=2/Math.hypot(dx,dz);
  Object.assign(w,{x:x-r*dx,z:z-r*dz,spd:1.4,spd0:1.4,ln:0,hs0:2,yaw:Math.atan2(dx,dz)});
  w.y=hAt(w.x,w.z);
  npc.crowd.length=npc.active.length=0;
  npc.crowd.push(w);
  let reached=0, held=0, start=0, finish=0, road=0;
  for(let i=1;i<=1200 && !finish;i++) {
    const px=w.x,pz=w.z,waiting=w.xg,go=waiting && T.pedGo(mx,mz,bx-ax,bz-az,0,1);
    npc.update(.05,st.pos,env.tod,'clear');
    T.update(.05,st.pos,null,npc);
    assert.ok(npc.crowd.includes(w) && Math.hypot(w.x-px,w.z-pz)<.1,'no jump or replacement');
    assert.ok(!coll.push({x:w.x,z:w.z},.4,w.y),'no building or wall');
    if (!reached && w.ch===path && Math.hypot(w.x-path.p[v*2],w.z-path.p[v*2+1])<.4) reached=i;
    if (w.xg && !held) held=i;
    if (waiting && !w.xg) { assert.ok(go && w._crossWalk,'leave only on steady walk'); start=i; }
    if (coll.inTrafficLane(w.x,w.z,hAt(w.x,w.z))) {
      assert.ok(w._crossWalk && stripe(w.x,w.z)===2,'stay on the marked crossing');
      road++;
    }
    if (w.ch===zebra[0]) finish=i;
  }
  assert.ok(reached && reached<held && held<start && start<finish && road>0);
  // A stalled walker 80 m ahead is still in view. Seed only the slow
  // history, and check the actual turn and first steps on the same path.
  const {actor:q}=atEnd(lane,1,lane.n1[0],'gangnam-queue');
  const sx=x-dx*.5, sz=z-dz*.5;
  Object.assign(q,{x:sx,z:sz,y:hAt(sx,sz),ln:0,yaw:Math.atan2(dx,dz),
    _sx:sx,_sz:sz,_sk:5,_su:5.1});
  st.pos.set(sx,hAt(sx,sz+80),sz+80);
  camera.position.copy(st.pos); camera.position.y+=1.7;
  camera.lookAt(sx,q.y+1,sz); camera.updateMatrixWorld();
  step(); // Let the neighbourhood refresh for the new viewpoint.
  npc.crowd.length=npc.active.length=0;
  npc.crowd.push(q);
  for(let i=0;i<24;i++) {
    const u=q.x, t=q.z;
    step();
    assert.ok(npc.crowd.includes(q),'keep the same walker');
    assert.ok(Math.hypot(q.x-u,q.z-t)<.08,'no skip over the blocked section');
    assert.ok(!coll.inTrafficLane(q.x,q.z,q.y) && !coll.push({x:q.x,z:q.z},.29,q.y));
  }
  assert.ok(q.d===-1 && (q.x-sx)*dx+(q.z-sz)*dz<0,'recover along the previous leg');

  // The opposite corner on the next block used to send walkers across
  // 1.3 m of unmarked lane. Follow the original link in both directions.
  const near=(c,e,x,z)=>{
    const [u,v]=end(c,e);
    return Math.hypot(u-x,v-z)<.02;
  };
  const a=chains.find(c=>c.c<=4 && (near(c,0,4683.97,7909.13)||near(c,1,4683.97,7909.13)));
  assert.ok(a);
  const e=near(a,0,4683.97,7909.13)?0:1;
  const out=(e?a.n1:a.n0).find(([b,f])=>near(b,f,4673.92,7918.34));
  assert.ok(out?.[3],'the corner has a marked route');
  const [b,f]=out, back=(f?b.n1:b.n0).find(t=>t[0]===a && t[1]===e);
  assert.ok(back?.[3],'the original return path still exists');
  assert.deepEqual(back[3],[...out[3].slice(2),...out[3].slice(0,2)]);
  st.pos.set(4684,hAt(4684,7909),7909);
  for(let i=0;i<20;i++) step();
  for (const [path,side,link] of [[a,e,out],[b,f,back]]) {
    const {actor}=atEnd(path,side,link,'corner');
    npc.crowd.length=npc.active.length=0;
    npc.crowd.push(actor);
    const [gx,gz]=end(link[0],link[1]);
    let waited=false, crossed=false, arrived=false;
    for(let i=0;i<1200 && !arrived;i++) {
      const {x,z}=actor;
      npc.update(.05,st.pos,env.tod,'clear');
      T.update(.05,st.pos,null,npc);
      assert.ok(npc.crowd.includes(actor) && Math.hypot(x-actor.x,z-actor.z)<.1);
      const mark=stripe(actor.x,actor.z);
      assert.ok(mark>=2 && !coll.push({x:actor.x,z:actor.z},.4,actor.y),'stay on paint or pavement');
      if(actor.xg) { assert.equal(mark,3); waited=true; }
      if(coll.inTrafficLane(actor.x,actor.z,hAt(actor.x,actor.z))) {
        assert.ok(waited && actor._crossWalk && mark===2);
        crossed=true;
      }
      arrived=actor.ch===link[0] && Math.hypot(actor.x-gx,actor.z-gz)<.35;
    }
    assert.ok(crossed && arrived,'wait on the kerb and finish at the same destination');
  }

  console.log('[PASS] From a Gangnam alley across the junction at 20 Hz',{reached,held,start,finish,road});
  process.exit(0);
}

if (yongsan) {
  // At 37.535523, 126.9616825 a short gap between two pavements is
  // close enough to the next light to receive its red signal.
  const gap=corners.find(p=>Math.hypot(p.mx+1439.81,p.mz-3436.9)<.5);
  const road=corners.find(p=>Math.hypot(p.mx-X,p.mz-Z)<.5);
  assert.ok(gap && !gap.q[2] && road && road.q[2],'keep both links, gate the roadway');
  const setPhase=(p,walk)=>{
    const light=T.pedLight(p.mx,p.mz);
    const x=p.bx-p.ax, z=p.bz-p.az;
    const parallel=Math.abs(x*light[2]+z*light[3])>=.65*p.d;
    T.setSimTime(84-light[4]+(parallel===walk?0:21)+.2);
    assert.equal(T.pedGo(p.mx,p.mz,x,z,0,1),walk);
  };
  const start=p=>{
    const w=atEnd(p.a,p.e,p.q,'yongsan').actor;
    npc.active.length=npc.crowd.length=0;
    npc.crowd.push(w);
    return w;
  };
  const tick=w=>{
    const {x,z}=w;
    npc.update(.05,st.pos,env.tod,'clear');
    T.update(.05,st.pos,null,npc);
    assert.ok(npc.crowd.includes(w) && Math.hypot(w.x-x,w.z-z)<.12,'walk without respawn or teleport');
  };
  setPhase(gap,false);
  const along=start(gap);
  for (let i=0;i<125;i++) { tick(along); assert.ok(!along.xg && !along._crossWalk); }
  const progress=Math.hypot(along.x-gap.ax,along.z-gap.az);
  assert.ok(progress>gap.d-.5 && along.ch===gap.q[0],'continue despite an unrelated red light');

  // Controlled queue. The traffic manager poses a real taxi on the
  // outside lane. Hold it across the zebra for five seconds, then release.
  setPhase(road,true);
  const walker=start(road), taxi=T.agents.find(a=>a.active && a.kind==='taxi');
  const edge=T.graph.edges.find(e=>e.id===1936), m=taxi.motion;
  Object.assign(taxi,{edge,nx:null,nf:null,bx:-1,cv:null,turn:0,lane:1,lo:NaN,hl:null});
  m[0]=(road.mx-edge.pts[0])*edge.dx0+(road.mz-edge.pts[1])*edge.dz0;
  m[1]=m[2]=0;
  m[4]=road.mx; m[5]=hAt(road.mx,road.mz); m[6]=road.mz; m[7]=edge.dx0; m[8]=edge.dz0;
  T.update(1/30,st.pos,null,npc);
  m[2]=5;
  let near=Infinity, entered=0, done=0;
  for (let i=1;i<=1300;i++) {
    tick(walker);
    const x=walker.x-m[4], z=walker.z-m[6];
    near=Math.min(near,Math.hypot(Math.max(0,Math.abs(x*m[7]+z*m[8])-taxi.len/2),
      Math.max(0,Math.abs(x*m[8]-z*m[7])-taxi.wid/2)));
    if (i<=100) assert.ok(walker.xg && coll.sidewalkAt(walker.x,walker.z)>-1e8,'wait on the kerb during the queue');
    if (!entered && !walker.xg && walker._crossWalk) entered=i;
    if (walker.ch===road.q[0] && !walker._crossWalk && !walker.xg) { done=i; break; }
  }
  assert.ok(near>.3 && entered>100 && done>entered,'cross after clearance, keep the opposite route');
  console.log('[PASS] Yongsan pavement gap and controlled taxi queue',{progress,near,entered,done});
  process.exit(0);
}

// Choose the same zebra in opposite directions on real published chains.
// Both simulation managers continue to run, including the moving vehicles.
assert.ok(target,kerb?'surveyed Yongsan crossing reaches both pavements':'both halves south of Seoul Natl Univ station connect to the opposite pavement');
const {a,e,q,d:length,ax,az,bx,bz,mx,mz}=target, light=T.pedLight(mx,mz);
const back=q[0][q[1]?'n1':'n0'].find(l=>l[0]===a && l[1]===e && l[3]);
assert.ok(light && back,'lit and bidirectional');
let facilities=[],minFixture=Infinity,lipSteps=0,held=0,minWaitGap=Infinity;
const passed=new Set();
if (kerb) {
  const {createStreetlights}=await import('../src/props/streetlights.js');
  const {createBusStops}=await import('../src/props/bus-stops.js');
  const {createSidewalkProps}=await import('../src/props/sidewalk-props.js');
  const {placePoles}=await import('../src/street-poles.js');
  const cfg={scene,manifest,graph:T.graph,heightAt:hAt,coverAt:cAt,streamer,coll,isLowSpec:()=>false};
  await T.readyBusStops;
  cfg.streetlights=createStreetlights(cfg);
  cfg.streetlights.update(1,st.pos,'day');
  cfg.busStops=createBusStops(cfg);
  cfg.busStops.update(1,st.pos,'day');
  const side=createSidewalkProps(cfg);
  side.update(1,st.pos,'day');
  const poles=placePoles({roads:[...streamer.roadWaysAround(X,Z,600)],heightAt:hAt,isBlocked:()=>false});
  await T.readyIntersections;
  // Let the tile, route refresh, and traffic manager publish before
  // injecting the walkers. No manual movement or signal calls in the run.
  const {hdNear}=await import('../public/traffic-ext/hd-roads.js');
  const hd=await hdNear(X,Z,660);
  const bar=q[6], u=(x,z)=>(x-bar.x)*bar.uz-(z-bar.z)*bar.ux;
  assert.ok(hd.crossings.some(([x,z,,,w,d])=>Math.hypot(x-X,z-Z)<.02 && Math.abs(w-9.4)<.02 && Math.abs(d-1.9)<.02));
  assert.ok(Math.abs(u(ax,az)-(u(...end(a,e))+u(...end(q[0],q[1])))/2)<.02);
  for(let i=0;i<5;i++){await new Promise(r=>setImmediate(r)); step()}
  const inbound=T.graph.edges[1928];
  assert.ok(inbound.hd?.fallback!=null && inbound.sr>17 && T.graph.lights[inbound.el]===light);
  assert.ok(inbound.hd.zones.some(([lo,hi])=>lo>inbound.L-inbound.sr+6 && hi-lo>3.7));
  const {crossingClear}=await import('../public/npc/crosswalk.js');
  const gate=(traffic,go=T.pedGo)=>crossingClear({x:ax,y:hAt(ax,az),z:az,spd:1.2,_np:{via:q}},
    traffic,go,mx,mz,bx-ax,bz-az);
  const clear={graph:T.graph,pedLight:T.pedLight};
  T.setSimTime(105.1-light[4]);
  assert.ok(gate(clear),'bound and green');
  assert.ok(!gate({}) && !gate(clear,()=>true),'no missing or flashing signal');
  assert.ok(!gate({...clear,graph:{lights:T.graph.lights,edges:{1928:{...inbound,hd:null}}}}),'no unbound inbound');
  // A stationary car in the far outside lane blocks entry, even if
  // the pedestrian has a green signal and the near half is clear.
  const motion=[0,0,0,0,mx+8*bar.ux,hAt(mx,mz),mz+8*bar.uz,bar.uz,-bar.ux];
  assert.ok(!gate({...clear,agents:[{active:true,len:4.7,wid:1.9,motion}]}),'full queue blocks entry');
  facilities=[...cfg.streetlights.lamps,...poles,...Object.values(side.placed).flat(),
    ...T.getSignalState().heads].filter(p=>Math.hypot(p.x-X,p.z-Z)<24);
  assert.ok(side.placed.bollards.some(p=>Math.hypot(p.x-X,p.z-Z)<10));
  assert.ok(cfg.busStops.stops.length && cfg.busStops.stops.every(p=>Math.hypot(p.x-X,p.z-Z)>18));
  for(let i=0;i<=length*10;i++){
    const k=i/(length*10), x=ax+(bx-ax)*k, z=az+(bz-az)*k, y=coll.roadAt(x,z);
    assert.ok(!coll.push({x,z},.4,y) && Math.abs(y-hAt(x,z))<.45,'no barrier or overpass');
  }
}
function bodyGap(w,v) {
  const m=v.motion, x=w.x-m[4], z=w.z-m[6];
  if (Math.abs(w.y-m[5])>=1.8) return Infinity;
  return Math.hypot(Math.max(0,Math.abs(x*m[7]+z*m[8])-v.len/2),
    Math.max(0,Math.abs(x*m[8]-z*m[7])-v.wid/2));
}
const pair=[atEnd(a,e,q,'west'),atEnd(q[0],q[1],back,'east')];
npc.active.length=npc.crowd.length=0;
npc.crowd.push(...pair.map(p=>p.actor));
const axis=Math.abs((bx-ax)*light[2]+(bz-az)*light[3])>=.65*length ? 0 : 1;
T.setSimTime((axis===0?21:0)-light[4]+84);
let minGap=Infinity, separation=Infinity, flyAt=0;
for (let i=1; i<=30*60 && pair.some(p=>!p.done); i++) {
  // A player flying overhead used to make both walkers stop in traffic.
  if (!flyAt && pair.every(p=>p.entered && i-p.entered>90)) {
    flyAt=i; st.mode='fly'; st.pos.y+=9;
  }
  if (flyAt && i===flyAt+60) { st.mode='walk'; st.pos.y-=9; }
  const go=T.pedGo(mx,mz,bx-ax,bz-az,0,1);
  step();
  if(kerb) for(const v of T.agents) if(v.active && (v.edge.id===1927||v.edge.id===1928)) {
    const m=v.motion,p=q[6],x=m[4]-p.x,z=m[6]-p.z;
    const s=x*p.ux+z*p.uz,u=x*p.uz-z*p.ux;
    if(Math.abs(u)<1.8 && Math.abs(s)<12 && m[1]>1) {
      assert.ok(Math.abs(s)<9.4,'lane centre is within the measured zebra');
      passed.add(v.edge.id);
    }
    if(go && v.edge.id===1928 && m[1]<.2 && Math.abs(u)<18) held++;
  }
  for (const p of pair) {
    const w=p.actor, delta=Math.hypot(p.x-w.x,p.z-w.z);
    assert.ok(npc.crowd.includes(w) && delta<.09,'same citizen without teleporting');
    p.x=w.x; p.z=w.z;
    if (kerb && !p.done) {
      assert.ok(Math.abs(w.y-coll.roadAt(w.x,w.z))<.35);
      if (w.xg) for (const v of T.agents) if (v.active) minWaitGap=Math.min(minWaitGap,bodyGap(w,v));
      for(const f of facilities){
        const x=w.x-f.x,z=w.z-f.z,c=Math.cos(f.yaw||0),s=Math.sin(f.yaw||0);
        const t=f.len ? Math.max(-f.len/2,Math.min(f.len/2,x*c-z*s)) : 0;
        minFixture=Math.min(minFixture,Math.hypot(x-t*c,z+t*s));
      }
    }
    if (w.xg) {
      assert.ok(coll.sidewalkAt(w.x,w.z)>-1e8,'wait on the pavement');
      if (!go) { p.red++; assert.equal(delta,0,'wait on red'); }
    } else if (w._crossWalk) {
      if (!p.entered) { p.entered=i; assert.ok(go,'start on steady walk'); }
      assert.ok(!w.fr,'finish crossing before watching a flyover');
      if (kerb && kerbStep(q[6],w.x,w.z)) lipSteps++;
      else assert.ok(stripe(w.x,w.z)>=2,'on pavement or zebra, never a stop line');
      for (const v of T.agents) if (v.active) minGap=Math.min(minGap,bodyGap(w,v));
    } else if (p.entered && !p.done) {
      p.done=i;
      assert.ok(w.ch===p.goal && w.ln===.15,'resume on the opposite sidewalk');
    }
  }
  separation=Math.min(separation,Math.hypot(pair[0].x-pair[1].x,pair[0].z-pair[1].z));
}
assert.ok(flyAt && pair.some(p=>p.actor.hs0%10<4),'flight passes a curious citizen');
for (const {red,entered,done} of pair) {
  assert.ok(red>30 && entered>0 && done>entered && (done-entered)/30<19,
    'wait on red and reach the far side before opposing traffic');
}
assert.ok(Number.isFinite(minGap) && minGap>.2,'separation from vehicle bodies');
assert.ok(separation>.65,'pedestrians pass each other without overlapping');
if (kerb) {
  console.log({length,separation,minGap,minWaitGap,minFixture,lipSteps,held,passed,steps:pair.map(p=>[p.red,p.entered,p.done])});
  assert.ok(lipSteps>0 && lipSteps<30 && minFixture>.55 && held>0 && passed.size===2);
  assert.ok(minGap>.5 && Number.isFinite(minWaitGap) && minWaitGap>.5);
  console.log('[PASS] Yongsan kerb, bidirectional traffic and bollards');
  process.exit(0);
}
console.log('[PASS] Seoul Natl Univ station crossing', {length,separation,minGap,
  seconds:pair.map(p=>(p.done-p.entered)/30),red:pair.map(p=>p.red)});

// Same tile. The slow lunch walker on this pavement used to fall behind
// a player holding W, even when starting perfectly in step. Use the real
// player controller and the ordinary citizen manager, including memory.
const { createWalking }=await import('../src/walking.js');
const { bondMenu,bondTurn }=await import('../public/npc/social-life.js');
const person=new THREE.Group(), keys=new Set();
for (const part of ['la','ra','ll','rl']) person.userData[part]=new THREE.Group();
const {updateWalk}=createWalking([coll,st,{},env,keys,new THREE.Vector3()],
  [hAt,hAt,()=>{},()=>person,()=>[lat,lon],()=>{},()=>{}],{t:[],lsK:[]});
const ch=chains.find(c=>Math.hypot(c.p[0]+2201.36,c.p[1]-9656.44)<.1);
assert.ok(ch);
const [x0,z0,x1,z1]=ch.p, len=Math.hypot(x1-x0,z1-z0);
const ux=(x1-x0)/len, uz=(z1-z0)/len, yaw=Math.atan2(ux,uz);
const x=x0+4.5*ux, z=z0+4.5*uz;
// Let the change of viewpoint publish the local crowd first.
st.pos.set(x-uz*.85,hAt(x,z),z+ux*.85);
for (let i=0;i<15;i++) npc.update(1/30,st.pos,env.tod,'clear');
let n=0;
for (const [request,delay,angle] of [['askJoke',0,.06],['askQuiet',40,0],['askCheer',24,0],['askJoke',300,0]]) {
  // atEnd creates a local walker, not a visitor from a shared community.
  // npc-sim's local replica 0 of agent 884 has ID 884 * 64 + 0.
  const uuid=['census:friend1','sim:1053133','sim:56576','ba76af40'][n++], at=Date.now()-25*36e5;
  const c={at,id:uuid,age:29,place:npc.activeGu,near:true,support:true};
  book[uuid]={bond:{at:at-2*864e5,revision:1,friends:true,trust:6,status:'close',last:'accept'}};
  const chat=action=>{
    const {revision,ref}=bondMenu(book,c);
    const result=bondTurn(book,c,{id:uuid,action,revision,ref});
    book[uuid].bond=result.bond;
    c.at+=100;
    c.support=false;
    return result.bond;
  };
  if (request==='askCheer') {
    // A greeting already kept yesterday must not crowd out today's
    // invitation, even when a later conversation changed the last turn.
    const apply=(type,t,action)=>npc.social.journal.apply({type,action,id:uuid,place:c.place,at:t});
    const day = 86400000;
    apply('talk',at-day-90000);
    apply('promise',at-day-2,'offer');
    apply('promise',at-day-1,'agree');
    apply('promise',at-1,'answer');
    assert.equal(npc.social.journal.recall(uuid).promise.phase,'kept');
  }
  chat(request);
  chat(chat('listen').need);
  const meet=()=>{
    keys.clear();
    st.pos.set(x-uz*.85,hAt(x,z),z+ux*.85);
    st.camYaw=yaw-Math.PI;
    st.yaw=yaw;
    st.walkPhase=0;
    st.vy=0;
    st.onGround=true;
    npc.active.length=npc.crowd.length=0;
    npc.update(1/30,st.pos,env.tod,'clear');
    npc.active.length=npc.crowd.length=0;
    const friend={...atEnd(ch,0,[],uuid).actor,x,z,y:hAt(x,z),yaw,vi:1,d:1,ln:0,
      pq:0,sq:.68,up:0,mo:-.5,pqP:true,spd:.782,spd0:.84,activity:'lunch_local',hs0:2777342692};
    npc.crowd.push(friend);
    assert.equal(npc.who(uuid),friend.npc,'talk to the same person the street prompt identifies');
    return friend;
  };
  const frame=()=>{
    st.camYaw=yaw-Math.PI+angle;
    updateWalk(1/30);
    const {x,y,z}=st.pos;
    camera.position.set(x-ux*4,y+2.5,z-uz*4);
    camera.lookAt(x,y+1.55,z);
    camera.updateMatrixWorld();
    npc.update(1/30,st.pos,env.tod,'clear');
  };
  // This checks the invitation, not passing traffic: far crowd walkers
  // (random) coming the other way made the pair step apart and restart.
  globalThis.__koopNoAmbient=true;
  const actor=meet();
  let steps=0;
  for (;steps<200 && !book[uuid].bond.walked;steps++) {
    if (steps>=delay) keys.add('KeyW');
    frame();
    assert.ok(npc.crowd.includes(actor),'same friend');
    assert.ok(!actor.bkT,'the pair leaves shoulder room');
    assert.equal(coll.kindAt(actor.x,actor.z),2,'stay on this pavement');
  }
  globalThis.__koopNoAmbient=false;
  const saved=savedBook[uuid].bond;
  assert.equal(saved.walk.kind,request,'small talk did not lose the invitation');
  if (delay<200) {
    assert.ok(saved.walked && !saved.greeted && steps>delay+84);
    if (request==='askQuiet') {
      assert.ok(actor.nodAt && actor.gm===0,'a nod replaces the question');
      for (let i=0;i<10;i++) frame();
      assert.ok(actor.nodWeight>.95 && Math.abs(actor.hdY)>.25,'the friend nods toward the player');
    } else assert.match(actor.gl,request==='askCheer'?/한 걸음씩/:/완충/);
  } else assert.ok(!saved.walked && !saved.greeted,'standing near a friend is not a walk');
  book[uuid].bond=saved;
  const again=meet();
  frame();
  if (request==='askCheer')
    assert.equal(npc.social.journal.recall(uuid).promise.wave,at-1,'an unheard routine greeting remains available');
  assert.match(again.gl,delay>200?/걸을까요/:request==='askCheer'?/저도 기운/:request==='askQuiet'?/편했어요/:/혼자 웃었어요/);
}
console.log('[PASS] Friends match a real W-key walk, wait for a reply and remember the outcome');
if (!process.argv[2]) {
  // Rebuild the street roster after the one-friend walk above.
  st.pos.set(X,hAt(X,Z),Z);
  npc.update(1/30,st.pos,env.tod,'clear');
  assert.ok(npc.active.length && npc.crowd.length && npc.active.some(a => npc.visualPose(a)));
  checkArrival();
  npc.update(1/30,st.pos,env.tod,'clear');
  assert.ok(npc.active.length && npc.crowd.length);
  console.log('[PASS] Citizen region at arrival before and after loading');
  // On main roads citizens near the player use the pavement on both sides of its line instead of filing along it: the share
  // decides the place, from the right edge (0) to the left (1) of the way somebody walks.
  const beside = share => {
    const out = [];
    for (let i = 0; i < 600; i++) {
      npc.update(1/30,st.pos,env.tod,'clear');
      for (const a of [...npc.active,...npc.crowd]) {
        if (a.ln !== share) { a.ln = share; a._tv = -1; } if (i < 300 || i % 30) continue;
        const c = a.ch; if (!c?.p || c.c > 3 || c.trail || a.pts !== c.p || a.st || a.xg || a._crossWalk || a.vi < 1 || a.vi >= c.u.length - 1) continue;
        // Measure from the segment the person is walking, in their own
        // direction. On the return journey the previous point is vi+1.
        const j = a.vi * 2, last = j - 2 * (a.d || 1), x0 = c.p[last], z0 = c.p[last+1];
        const dx = c.p[j]-x0, dz = c.p[j+1]-z0, off = ((a.z-z0)*dx-(a.x-x0)*dz)/Math.hypot(dx,dz);
        if (Math.abs(off) < 7) out.push(off);
      }
    }
    // The middle value: with eight people in view, one or two of them cutting a corner a few metres off the line pulled the average to -0.16.
    assert.ok(out.length > 20); return out.sort((a,b) => a-b)[out.length>>1];
  };
  const right = beside(.02), left = beside(.98);
  assert.ok(right > .3 && left < -.3,`citizens file along the pavement line: ${right.toFixed(2)} m to the right, ${left.toFixed(2)} m to the left`);
  console.log(`[PASS] Citizens spread over the pavement, from ${right.toFixed(2)} to ${left.toFixed(2)} m beside its line`);
  await checkParkWalks();
}
process.exit(0);
