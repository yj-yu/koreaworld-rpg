// Node 22. Follow actual Seoul buses, signals and kerbs across the old dead ends.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Scene, Vector3 } from 'three';
import { setFleetSpecs, createTrafficManager, loadTrafficPack, signalPhaseState } from '../src/traffic/index.js';
import { decodeChunk, decodeTerrainOverview, RFLAG_ONEWAY } from '../src/chunk-format.js';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ChunkCollider, heightAt, initTerrainOverview } from '../src/streamer.js';
import { hdChunk } from '../public/traffic-ext/hd-roads.js';
import { createStreetTraffic } from '../public/carjack/street-traffic.js';
import { WORLD_STATIC } from '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';

const pub = new URL('../public/', import.meta.url);
const read = f => fs.readFileSync(new URL(f,pub));
const ab = f => Uint8Array.from(read(f)).buffer;
const json = f => JSON.parse(read(f));
const saved = globalThis.fetch;
// Keep the manually positioned geometry probes on provisional routes.
// Run the real timetable handoff after both base and HD drives so a
// pending service plan cannot retire the probe in the middle of a drive.
const schedule = Promise.withResolvers();
globalThis.fetch = async f => {
  if (new URL(f, pub).pathname.includes('/bus/')) await schedule.promise;
  try { return new Response(read(f)); }
  catch { return new Response('',{status:404}); }
};
const m = json('chunks/manifest.json'), coll = new ChunkCollider(), tiles = new Map();
let msg;
const scope = globalThis.self = { postMessage: q => { msg=q; } };
globalThis.postMessage = scope.postMessage;
await import('../src/chunk-worker.js');
const overview = ab(m.terrain.overview);
initTerrainOverview(m.grid,overview);
await scope.onmessage({data:{type:'init',grid:m.grid,tables:WORKER_TABLES,overview:decodeTerrainOverview(overview)}});
assert.equal(msg.type,'ready',msg.message);
for (const key of ['0,0','0,1','-1,1']) {
  const cell = m.chunks[key], buffer = ab('chunks/'+cell.file);
  const demBuf = ab('chunks/height_'+Math.floor(cell.tx/2)+'_0.bin');
  tiles.set(key,decodeChunk(buffer).roads);
  await scope.onmessage({data:{type:'build',lod:'near',buffer,demBuf,hd:await hdChunk(cell)}});
  assert.equal(msg.type,'built',msg.message);
  coll.setChunk(key,msg.coll);
  coll.setRoad(key,msg.road,msg.roadSegs);
}
await loadTrafficPack('models/traffic-pack.fmb');
setFleetSpecs(WORLD_STATIC.fleetSpecs);
const manifest = {...m, mapRoads:m.mapRoads.concat(json('data/tunnel-roads.json'))};
const st = { pos:new Vector3(348.854,0,271.564), mode:'walk',yaw:0,vy:0,onGround:true };
globalThis.__game = {env:{tod:'night'},hour:22,weekday:0,st,manifest:m};
const traffic = createTrafficManager({scene:new Scene(), manifest, heightAt, coverAt:()=>0, coll, st,
  busLines:WORLD_STATIC.busLines,isLowSpec:()=>true});
await Promise.all([traffic.readySignals, traffic.readyBusStops]);
const G = traffic.graph;
// Prime the module, leaving the first tile binding pending until
// after the synchronous run. Both arrival orders occur in the game.
await import('../public/traffic-ext/hd-traffic.js');

// Use the game's direction matcher for turn bans and the signed lane table.
const controls = createStreetTraffic();
globalThis.window = {__game:{...globalThis.__game,traffic}};
globalThis.document = {baseURI:pub.href};
try {
  controls.update(0);
  await new Promise(setImmediate);
  assert.ok(controls.turnBans.loaded && controls.lanes.loaded && controls.limit.loaded);
} finally {
  delete globalThis.window;
  delete globalThis.document;
}

const edge = id => {
  const links = G.edges.filter(e => e.ri===id);
  assert.equal(links.length,1,'Expected one directed edge on '+id);
  return links[0];
};
const sections = [
  ['0,0',131],['0,0',117],['0,0',91],['0,1',60],['0,1',114],['0,1',126],
  ['-1,1',10],['-1,1',23],['-1,1',18],['-1,1',26],['-1,1',20],['-1,1',127],['0,1',119],
];
const first = edge(-5).id;
assert.ok(G.edges.every(e => e.ri<=-5 || e.id<first),'Append after tunnels and earlier repairs');
for (const [i,[key,j]] of sections.entries()) {
  const r = tiles.get(key)[j], e = edge(-5-i);
  assert.equal(e.id,first+i);
  assert.equal(e.krSeed,(-5-i)>>>0,'Independent of appended map roads and tunnels');
  assert.ok((r.flags&RFLAG_ONEWAY) && e.ow && e.b && !e.bridge && e.fitted);
  assert.deepEqual(e.pts,r.pts,'Follow all bends in '+key+' road '+j);
  assert.ok(G.restored.includes(m.oneWayLinks[i]),'Missing minimap link');
  assert.ok(G.edges.every(q=>q.u!==e.v || q.v!==e.u),'Reverse duplicate');
}
const exits = e => G.nodes[e.v][3].map(i=>G.edges[i]);
const banned = (a,b) => G.tb.has(a.id*1048576+b.id);
for (const ids of [
  [754,-5,-8,-9,698,-11,-12,-13,602], [595,-15,563,-16,-17,685,684,-10,708,756,755,-6,742,-7,744],
  [-11,-14,560], [565,-14], [-7,743],
]) for (let i=1; i<ids.length; i++) {
  const a=edge(ids[i-1]), b=edge(ids[i]);
  assert.ok(exits(a).includes(b) && !banned(a,b),'Broken through route '+[a.ri,b.ri]);
  assert.ok(Math.hypot(a.pts.at(-2)-b.pts[0],a.pts.at(-1)-b.pts[1])<=.71);
}
for (const [a,b] of [[-10,682],[562,-13],[563,565]]) {
  const incoming=edge(a);
  assert.ok(exits(incoming).some(e=>e.ri===b && banned(incoming,e)), 'Lost prohibited turn '+[a,b]);
}
const bank = edge(-5), lamp = G.lights[bank.el];
assert.ok(lamp.real && bank.el===edge(-10).el && bank.ea===edge(-10).ea);
assert.ok(G.edges.some(e=>e.ri===707 && e.el===bank.el && e.ea!==bank.ea));
assert.equal(traffic.pedLight(lamp[0],lamp[1]),lamp);
assert.ok(bank.stopS>0 && bank.stopS<bank.L-30 && edge(-8).stopS>0 && edge(-17).stopS>0);

// Only the starting pose is prescribed. Leave all later exits, stops,
// signals, steering and car following to the normal update.
function reset(x,z,time) {
  st.pos.set(x,heightAt(x,z),z);
  traffic.onTeleport(st.pos);
  traffic.setSimTime(time);
  for (const a of traffic.agents) { a.active=false; a.spT=Infinity; }
}
function place(kind,id,s,lane,lo,dwell=0) {
  const q=traffic.agents.find(a=>a.kind===kind && a.slot===(kind==='sedan'?2:0));
  const e=edge(id), j=e.cumLen.findIndex(n=>n>s)-1, u=2*j;
  const p=e.pts, l=e.cumLen[j+1]-e.cumLen[j], tx=(p[u+2]-p[u])/l, tz=(p[u+3]-p[u+1])/l;
  const x=p[u]+tx*(s-e.cumLen[j])-tz*lo, z=p[u+1]+tz*(s-e.cumLen[j])+tx*lo;
  Object.assign(q,{active:true,edge:e,nx:null,nf:null,rc:null,n2:null,n2e:null,turn:0,pt:0,lane,lo,
    swT:0,bx:-1,bt:1e9,cv:null,respawn:0,blockRecycle:0,sr:false,rw:0,hl:null,blockT:0,
    _pz:NaN,otE:null,otT:0,sigT:0,servedStop:false,shiftE:null});
  q.motion.set([s,dwell?0:9,dwell,0,x,heightAt(x,z),z,tx,tz,Math.atan2(tx,tz)]);
  return q;
}
function tick(a) {
  const born=a.spawnN, [x,z]=[a.motion[4],a.motion[6]];
  traffic.update(1/30,st.pos);
  assert.ok(a.active && !a.respawn && a.spawnN===born,'Vehicle replaced');
  return Math.hypot(a.motion[4]-x,a.motion[6]-z);
}
function drive(hd) {
  assert.equal(!!edge(-7).hd?.ln,hd);
  if (hd) {
    assert.equal(edge(-7).hd.ln.n,4);
    assert.equal(edge(744).hd.ln.n,3);
  }
  let samples=0, maxStep=0;
  for (const [x,z,time,back,route] of [
    [350,398,0,35,[754,-5,-8]],
    [399,206,47,28,[755,-6,742,-7,744]],
    [32,565,14,100,[-8,-9,698,-11,-12,-13,602]],
    [-136,635,0,30,[595,-15,563,-16,-17,685,684]],
    [304,481,3,54,[-10,708,756,755]],
  ]) {
    reset(x,z,time);
    const start=edge(route[0]);
    const bus=place('blueBus',start.ri,start.L-back,3,Math.min(4.2,start.w*.5-1.6));
    assert.ok(bus.len>=10 && bus.wid>=2.4);
    let pos=0, served=false;
    const m=bus.motion;
    // The longest route has eight links, two stops and three lights: allow one more 42 s cycle than a free run needs.
    for (let i=0; i<130*30; i++) {
      const step=tick(bus);
      if (bus.edge.ri!==route[pos]) pos++;
      assert.equal(bus.edge.ri,route[pos],'Bus exit from '+route[pos-1]);
      if (bus.edge===bank && m[2]>0 && Math.abs(m[0]-bank.stopS)<2) served=true;
      if (i>5) maxStep=Math.max(maxStep,step);
      // Same footprint as traffic-drive. Test actual road triangles. At two
      // alley mouths a flush overlay also occupies the road surface.
      for (const u of [-.45,.45]) for (const v of [-.5,.5]) {
        const x=m[4]+m[7]*bus.len*u+m[8]*bus.wid*v, z=m[6]+m[8]*bus.len*u-m[7]*bus.wid*v;
        assert.ok(coll.inTrafficLane(x,z,coll.roadAt(x,z)), 'Bus off road '+[bus.edge.ri,x,z]);
        samples++;
      }
      if (pos===route.length-1 && m[0]>17) break;
    }
    assert.ok(pos===route.length-1 && m[0]>17,'Stalled bus from '+route[0]);
    if (route.includes(bank.ri)) assert.ok(served,'Missed real bus stop');
  }
  assert.ok(maxStep<.85,'Discontinuous bus motion '+maxStep);

  // The straight-through approach must wait while pedestrians cross and
  // resume on green. Measure the bumper, before the centre exits the junction.
  assert.equal(bank.ea,1);
  const t0=43-lamp[4];
  reset(286,452,t0);
  assert.ok(traffic.pedGo(lamp[0],lamp[1],lamp[2],lamp[3],0,1));
  const car=place('sedan',bank.ri,bank.L-44,1,.7);
  let stopped=0,passed=false;
  for (let i=1; i<=27*30 && car.edge===bank; i++) {
    tick(car);
    const red=signalPhaseState(lamp,t0+i/30,bank.ea).veh===1;
    const distance=bank.L-car.motion[0]-car.len*.5-bank.sr;
    if (red) {
      assert.ok(distance>=0 && car.edge===bank);
      if (distance<2 && car.motion[1]<.1) stopped++;
    } else if (distance<0) {
      assert.ok(!traffic.pedGo(lamp[0],lamp[1],lamp[2],lamp[3]));
      passed=true;
    }
  }
  assert.ok(stopped>5*30 && passed && car.edge===edge(-8),'Light did not control crossing');

  function gap(a,b) {
    const m=a.motion,n=b.motion,x=m[7],z=m[8],u=n[7],v=n[8],dx=n[4]-m[4],dz=n[6]-m[6];
    const dot=Math.abs(x*u+z*v),cross=Math.abs(x*v-z*u);
    return Math.max(
      Math.abs(dx*x+dz*z)-(a.len+b.len*dot+b.wid*cross)/2,
      Math.abs(dx*z-dz*x)-(a.wid+b.wid*dot+b.len*cross)/2,
      Math.abs(dx*u+dz*v)-(b.len+a.len*dot+a.wid*cross)/2,
      Math.abs(dx*v-dz*u)-(b.wid+a.wid*dot+a.len*cross)/2);
  }
  for (const opposing of [false,true]) {
    reset(324,362,0);
    const follow=opposing ? place('sedan',-5,23,0,-2.8) : place('sedan',754,edge(754).L-29,0,-3.9);
    const suv=opposing ? place('suv',756,147,0,-3,60) : place('suv',-5,5.5,0,-2.8,60);
    for (let i=0;i<240;i++) {
      tick(follow);
      assert.ok(suv.active && suv.motion[2]>0 && gap(follow,suv)>0,'Vehicle overlap');
    }
    if (opposing) assert.ok(follow.edge===bank && follow.motion[0]>80,'False opposing blockage');
    else assert.ok(follow.edge===edge(754) && follow.motion[1]<.1 && gap(follow,suv)<6,'Queue not respected');
  }
  console.log('Namdaemun-ro',hd?'HD':'base',sections.length,'links,',samples,'bus corner checks, maximum frame step',maxStep.toFixed(2),'m');
}

try {
  drive(false);
  traffic.onTeleport(st.pos);
  await new Promise(setImmediate);
  drive(true);
  assert.ok(!traffic.busService.on);
  schedule.resolve();
  // Wait for real index and route tile reads, then slice the route planner
  // across ordinary updates until it has taken over the provisional fleet.
  for (let i=0; i<300 && !traffic.busService.on; i++) {
    await new Promise(setImmediate);
    traffic.update(1/30, st.pos);
  }
  assert.ok(traffic.busService.on, 'Seoul timetable did not activate');
} finally {
  schedule.resolve();
  traffic.dispose();
  globalThis.fetch = saved;
}
