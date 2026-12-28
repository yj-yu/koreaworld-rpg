// Real road triangles, drive surface and traffic profile, including both chunk seams.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { heightAt } from '../scripts/bake-props.mjs';
import { through, lowerTurns } from './helpers/approach-lanes.mjs';
import '../scripts/lib/han-river.mjs';
import { getWorkerBridges } from '../src/han-geo.js';
import { decodeTerrainOverview, ROOF_PALETTE } from '../src/chunk-format.js';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ChunkCollider, createDeckSampler, initTerrainOverview } from '../src/streamer.js';
import { viaductEdges } from '../src/traffic/index.js';

const read = file => new Uint8Array(fs.readFileSync(new URL('../public/' + file, import.meta.url))).buffer;
const { grid, terrain, deckSections } = JSON.parse(fs.readFileSync(new URL('../public/chunks/manifest.json', import.meta.url)));
const ov = read(terrain.overview);
initTerrainOverview(grid, ov);
let msg;
globalThis.self = { postMessage: r => { msg = r; } };
globalThis.postMessage = self.postMessage;
await import('../src/chunk-worker.js');
await self.onmessage({data:{
  type:'init', grid, overview:decodeTerrainOverview(ov), hanBridges:getWorkerBridges(),
  roofPalette:ROOF_PALETTE, tables:WORKER_TABLES, structs:read('data/road-structures.bin'),
  sm:new URL('../public/structs/road-structs.js', import.meta.url).href
}});
assert.equal(msg.type, 'ready');
const loaded = new Map(), coll = new ChunkCollider();
async function build(tx,tz,lod) {
  const key = tx + ',' + tz, u = tx>>1, v = tz>>1, dx = tx&1 ? 1 : -1, dz = tz&1 ? 1 : -1;
  const dem = (a,b) => read('chunks/height_'+(u+a)+'_'+(v+b)+'.bin');
  await self.onmessage({data:{type:'build', id:tx, key, lod, buffer:read('chunks/c_'+tx+'_'+tz+'.bin'),
    demBuf:dem(0,0), extraDemBufs:[dem(dx,0),dem(0,dz),dem(dx,dz)]}});
  assert.equal(msg.type, 'built');
  if (lod === 'near') {
    loaded.set(key, {tx, tz, lod, rs:msg.roadSegs});
    coll.setRoad(key, msg.road);
    coll.setChunk(key, msg.coll);
  }
  return msg.road;
}
for (const [x,z] of [[-1,19],[0,19],[0,20],[1,20],[-26,16],[-2,6],[-14,11]]) await build(x,z,'near');
const deck = createDeckSampler(loaded, () => loaded.size);
const mid = new ChunkCollider();
mid.setRoad('0,19',await build(0,19,'mid'));

// NGII A2 lane links over Dongjak-daero (A323AD591001/2). Compare only
// relative height at the same crossing. DEM and A2 absolute Z differ by ~6 m.
const clearances = [];
for (const [x,z,gap] of [[332.991,9976.073,8.90],[312.605,9983.792,9.07],[332.370,9985.941,8.89]]) {
  const above = coll.roadAt(x,z), below = coll.roadAt(x,z,26,24);
  assert.ok(Math.abs(above-below-gap)<.3, 'Sadang crossing '+[x,z,above,below,gap]);
  assert.ok(Math.abs(deck(x,z)-above)<.05 && Math.abs(mid.roadAt(x,z)-above)<.1, 'LOD or sampler mismatch');
  clearances.push(above-below-1.38);
}
for (const x of [313,331]) {
  let prev = 24;
  for (let z=9948; z<=10012; z++) {
    const y=coll.roadAt(x,z,prev+2.8,prev);
    assert.ok(Math.abs(y-prev)<.5 && !coll.push({x,z},1.6,y+.6), 'lower lane obstructed '+[x,z,y]);
    assert.equal(coll.roadCeilAt(x,z,y,y+4.5),Infinity,'insufficient headroom');
    prev=y;
  }
}

// Positive, zero and absent end caps elsewhere must not flatten the span.
// These are clearance checks on inferred profiles, not a claim of surveyed Z.
for (const [x,z,ground] of [[-12824.4,8300,23.6],[-646.24,3302.90,16.91],[-6620.16,5689.82,14.41]]) {
  const y=coll.roadAt(x,z,ground+1,ground), h=deck(x,z);
  assert.ok(Math.abs(y-ground)<.2 && Number.isFinite(h) && h-y-1.38>4.5,'low deck '+[x,z,h,y]);
}

const pieces = [...loaded.values()].flatMap(e=>e.rs).filter(r=>r.bridge && r.ys && r.c===1 && r.w===10 &&
  r.pts.every(([x,z])=>x>=-27 && x<=735 && z>9960 && z<10085));
assert.equal(pieces.length,7);
let samples=0, maxGrade=0, joints=0;
for (const r of pieces) {
  const edges = viaductEdges(r, -1, deckSections);
  assert.equal(edges[0]?.deckLanes, 3);
  assert.equal(edges.length,1,'unexpected reverse lane');
  const [edge] = edges;
  const p=r.pts, [x1,z1]=p.at(-1);
  for (const other of pieces) {
    const [x,z]=other.pts[0];
    if (Math.hypot(x1-x,z1-z)>.02) continue;
    assert.ok(Math.abs(r.ys.at(-1)-other.ys[0])<.01,'step at '+[x,z]);
    joints++;
  }
  for (let i=1;i<p.length;i++) {
    const [x,z]=p[i-1], dx=p[i][0]-x, dz=p[i][1]-z, len=Math.hypot(dx,dz);
    const y=edge.ys[i-1], dy=edge.ys[i]-y;
    maxGrade=Math.max(maxGrade,Math.abs(dy)/len);
    for (let j=0;j<len;j++) {
      const t=j/len, u=x+dx*t, v=z+dz*t, expected=y+dy*t;
      const h=deck(u,v,y,2.8,dx/len,dz/len);
      assert.ok(Math.abs(h-expected)<.04, 'traffic / drive step '+[u,v,h,expected]);
      assert.ok(Math.abs(coll.roadAt(u,v,h+2.8,h)-h)<.08, 'mesh mismatch '+[u,v,h]);
      assert.ok(!coll.push({x:u,z:v},1.6,h+.6), 'upper lane obstructed '+[u,v,h]);
      samples++;
    }
  }
}
assert.equal(joints,5);
assert.ok(samples>1500 && maxGrade<.07,'steep approach '+maxGrade);
let upperLanes=0;
for (const name of ['sadangEast','sadangWest'])
  upperLanes+=through(coll,name,120,600,(x,z)=>({x,z}),(x,z,dx,dz)=>deck(x,z,Infinity,2.8,dx,dz));
const ground=lowerTurns(coll,(x,z)=>heightAt(x,z)+.1);
console.log('Sadang overpass', {samples,joints,maxGrade,clearances,upperLanes,ground});

// Two riverside approaches with 14.19% and 12.74% peak grades in the old
// near meshes. Hold both connections fixed even on the shared fork at -7037.
for (const [tx,tz,ax,az,bx,bz,ya,yb] of [
  [-15,1,-7036.9,503.6,-7487.1,713,32.412,15.827],
  [-7,10,-3124.5,5445.1,-3246.5,5240.9,18.115,11.424]
]) {
  await build(tx,tz,'near');
  const ramp=msg.roadSegs.find(({ys,pts})=>ys &&
    Math.hypot(pts[0][0]-ax,pts[0][1]-az)<.05 &&
    Math.hypot(pts.at(-1)[0]-bx,pts.at(-1)[1]-bz)<.05);
  assert.ok(ramp, 'missing ramp '+[ax,az]);
  const {ys,pts}=ramp;
  assert.ok(Math.abs(ys[0]-ya)<.01 && Math.abs(ys.at(-1)-yb)<.01, 'ramp joint moved');
  let peak=0;
  for (let i=1;i<pts.length;i++) {
    const len=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);
    if (len>0) peak=Math.max(peak,Math.abs(ys[i]-ys[i-1])/len);
  }
  assert.ok(peak<.08, 'ramp grade '+[ax,az,peak]);
}
