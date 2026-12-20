// The driving harness classifies roads from polylines. Here the real
// collider reads the Near asphalt, and the test reads back its transverse UV.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { WORLD_STATIC } from '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { CHUNK_SIZE, decodeTerrainOverview, decodeTerrainTile, encodeTerrainOverview, ROOF_PALETTE } from '../src/chunk-format.js';
import { ChunkCollider, heightAt, initTerrainOverview } from '../src/streamer.js';
import { getWorkerBridges } from '../src/han-geo.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { setFleetSpecs, FleetSpecs } from '../src/fleet/specs.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { createTrafficManager } from '../src/traffic/index.js';
import { laneCount, laneOffset } from '../src/traffic/lanes.js';
import { stepCar } from './helpers/autopilot-car.mjs';
import { createAutopilot } from '../public/traffic-ext/autopilot.js';
import { hdTraffic } from '../public/traffic-ext/hd-traffic.js';
import { hdChunk } from '../public/traffic-ext/hd-roads.js';

const asset = f => new URL('../public/'+f,import.meta.url);
const read = f => new Uint8Array(readFileSync(asset(f))).buffer;
const manifest = JSON.parse(readFileSync(asset('chunks/manifest.json')));
let msg;
globalThis.self = {postMessage: m => msg=m};
globalThis.fetch = async path => {
  const url = new URL(path,asset(''));
  if (url.href.startsWith(asset('').href)) return new Response(readFileSync(url));
  return new Response(null,{status:404});
};
await import('../src/chunk-worker.js');
await self.onmessage({data:{ type:'init',grid:manifest.grid,tables:WORKER_TABLES,roofPalette:ROOF_PALETTE,
  hanBridges:getWorkerBridges(),overview:decodeTerrainOverview(read(manifest.terrain.overview)),
  structs:read('data/road-structures.bin'),sm:asset('structs/road-structs.js').href }});
assert.equal(msg.type,'ready',msg.message);
setTrafficMeta(JSON.parse(readFileSync(asset('data/traffic-meta.json'))));
setFleetSpecs(WORLD_STATIC.fleetSpecs);
await loadTrafficPack('models/traffic-pack.fmb');
const coll = new ChunkCollider();
const traffic = createTrafficManager({scene:new THREE.Scene(),manifest,coll,heightAt});
await Promise.all([traffic.prepareAutopilot(),traffic.readySignals]);
const X = traffic.apm.X, hd = hdTraffic(traffic.graph,X.stopRem,()=>{});

async function nearMesh(x,z) {
  const tx = Math.floor(x/CHUNK_SIZE), tz = Math.floor(z/CHUNK_SIZE), key = tx+','+tz;
  const chunk = k => read('chunks/'+manifest.chunks[k].file), nbBufs = [];
  for (let i=tx-1;i<=tx+1;i++) for (let j=tz-1;j<=tz+1;j++) {
    const k = i+','+j;
    if (k!==key && manifest.chunks[k]) nbBufs.push(chunk(k));
  }
  const demBuf = read('chunks/height_'+(tx>>1)+'_'+(tz>>1)+'.bin'), tile = decodeTerrainTile(demBuf);
  initTerrainOverview(manifest.grid,encodeTerrainOverview({...tile,nx:tile.n,nz:tile.n}));
  await self.onmessage({data:{type:'build',lod:'near',buffer:chunk(key),nbBufs,demBuf,hd:await hdChunk({tx,tz})}});
  assert.equal(msg.type,'built',msg.message);
  coll.setRoad(key,msg.road,msg.roadSegs);
  coll.warm(Infinity);
  const {pos,idx,uv,detail}=msg.road, geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
  geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));
  // Read distances from the road surface. Do not use the traffic
  // manager's estimate for either the centre or the white divider.
  const asphalt=[];
  for (let i=0;i<idx.length;i+=3) {
    const code=detail[idx[i]], span=Math.floor(code/16)*.1-.5;
    const lanes=(code-Math.floor(code))*32 || Math.floor(span/3.15+.35);
    if (!(code&15) && lanes===2) asphalt.push(idx[i],idx[i+1],idx[i+2]);
  }
  geo.setIndex(asphalt);
  const mesh=new THREE.Mesh(geo), ray=new THREE.Raycaster();
  return (x,z) => {
    ray.set(new THREE.Vector3(x,heightAt(x,z)+1.5,z),new THREE.Vector3(0,-1,0));
    const [hit]=ray.intersectObject(mesh);
    assert.ok(hit,'Missing two-way asphalt '+[x,z]);
    const span=Math.floor(detail[hit.face.a]/16)*.1-.5;
    return [hit.uv.x*5,span/2];
  };
}

const car = FleetSpecs.sedan_c.width;
const yellow = car/2+.22, white = car/2+.08; // Body plus paint half-width.
const probes = [
  ['Gwanak',-948,8797],['Gwanak bend',-1040,8649],
  ['Daerim',-6382,7371],['Cheongnyangni',4859,-2236]
];
for (const [name,x,z] of probes) {
  const across=await nearMesh(x,z);
  await hd.update(x,z,1);
  const pair=X.edges.filter(e=>!e.ow&&!e.ys&&!e.bridge&&Math.hypot(e.mx-x,e.mz-z)<12);
  assert.equal(pair.length,2,name);
  const [a,b]=pair;
  assert.ok(a.u===b.v && a.v===b.u && a.ri===b.ri,name);
  // Request a frame budget and let autopilot scan the kerbs as it
  // would for a new route. Then check ordinary traffic on that road.
  traffic.update(0);
  for (const e of pair) {
    X.laneOff(e,0,car,e.L/2);
    assert.ok(e.crA && e.hd?.ln,name+' missing Near kerbs or HD links');
    assert.equal(laneCount(e),2,name);
  }
  // Keep off the intersecting streets. Require clearance along the
  // full white stripe, even between the painted dashes.
  const end=Math.min(25,a.L/3);
  let minYellow=Infinity, minWhite=Infinity, minGap=Infinity;
  for (let s=end;s<a.L-end;s+=2) {
    const p=[], tag=name+' at '+s.toFixed(1)+' m';
    X.sample(a,[s],p);
    const centres=[];
    for (const [e,t,sign] of [[a,s,1],[b,b.L-s,-1]]) for (const lane of [0,1]) {
      const d=sign*laneOffset(e,lane,car,t);
      const [u,divider]=across(p[0]-p[3]*d,p[1]+p[2]*d);
      if (!lane) {
        centres.push(u);
        minYellow=Math.min(minYellow,Math.abs(u)-yellow);
        assert.ok(minYellow>0,tag+' overlaps double yellow at '+u);
      }
      minWhite=Math.min(minWhite,(lane?1:-1)*(Math.abs(u)-divider)-white);
      assert.ok(minWhite>0,tag+' overlaps white at '+[u,divider]);
    }
    assert.ok(centres[0]*centres[1]<0,tag+' same side of median');
    for (const left of [car,2.5]) for (const right of [car,2.5]) {
      const gap=laneOffset(a,0,left,s)+laneOffset(b,0,right,b.L-s);
      minGap=Math.min(minGap,gap);
      assert.ok(gap>(left+right)/2,tag+' opposing gap '+gap);
    }
  }
  console.log(name,'minimum clearance (m), yellow / white / opposing centres',
    ...[minYellow,minWhite,minGap].map(v=>v.toFixed(3)));
}
// After the right turn the road keeps bending right. Check both bumpers
// against the rendered centre even before the drive harness starts counting.
{
  const across=await nearMesh(-2069,7864);
  await nearMesh(-1900,7900); // The kerb scan needs both chunks of the exit.
  await hd.update(-2069,7864,1);
  traffic.update(0);
  const entry=X.edges.find(e=>e.pts[0]===-2043 && e.pts[1]===7935 && e.pts[2]===-2089 && e.pts[3]===7871);
  const exit=X.edges.find(e=>e.u===entry?.v && e.pts[2]===-2080 && e.pts[3]===7866);
  assert.ok(entry && exit?.hd?.ln,'Gwanak right turn');
  const spec=FleetSpecs.sedan_c, p=[];
  for (const [distance,speed] of [[25,5],[65,50/3.6]]) {
    const s=entry.L-distance, lo=X.laneOff(entry,X.laneCount(entry)-1,car,s);
    X.sample(entry,[s],p);
    const pos=new THREE.Vector3(p[0]-p[3]*lo,0,p[1]+p[2]*lo);
    const c={id:'sedan_c',pos,speed,yaw:Math.atan2(-p[2],-p[3]),steer:0};
    const pilot=createAutopilot({...X,st:{mode:'drive',car:c},sig:()=>0,obs(){}});
    await new Promise(setImmediate);
    assert.ok(pilot.set(true,-903,8843) && pilot.AP.path[1]===exit);
    let samples=0;
    for (let i=0;i<600 && pilot.AP.on;i++) {
      pilot.update(1/30);
      stepCar(c,spec,1/30,coll);
      const fx=-Math.sin(c.yaw), fz=-Math.cos(c.yaw);
      for (const f of [-spec.length/2,spec.length/2]) for (const l of [-car/2,car/2]) {
        const x=pos.x+fx*f-fz*l, z=pos.z+fz*f+fx*l;
        assert.equal(coll.kindAt(x,z),1,'Gwanak right turn reached kerb');
        if (pilot.AP.k===1 && pilot.AP.s>=13 && pilot.AP.s<=25) {
          assert.ok(across(x,z)[0]<-.22,'Gwanak right turn crossed the centre');
          samples++;
        }
      }
      if (pilot.AP.k===1 && pilot.AP.s>30) break;
    }
    assert.ok(samples && pilot.AP.k===1 && pilot.AP.s>30,'Gwanak turn complete');
  }
}
hd.dispose();
traffic.dispose();
console.log('[PASS] Near road paint and opposing traffic on four Seoul road sections');
