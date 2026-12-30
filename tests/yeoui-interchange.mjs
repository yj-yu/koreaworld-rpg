// Check both levels from the rendered road triangles and the vehicle sampler.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import '../scripts/lib/han-river.mjs';
import { getWorkerBridges } from '../src/han-geo.js';
import { decodeMapRoads, fineHeight, decodeTerrainOverview, ROOF_PALETTE } from '../src/chunk-format.js';
import { encodeMapRoads } from '../scripts/lib/map-road-codec.mjs';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { buildRoadGraph } from '../src/traffic/index.js';
import { ChunkCollider, createDeckSampler, initTerrainOverview, decodeSurfaceTile, sampleTri } from '../src/streamer.js';

const { abs, hypot, floor, max, min, ceil } = Math;
const root = new URL('../public/',import.meta.url);
const read = file => Uint8Array.from(fs.readFileSync(new URL(file,root))).buffer;
const json = file => JSON.parse(new TextDecoder().decode(read(file)));
const m = json('chunks/manifest.json'), {grid,terrain} = m;
assert.deepEqual(decodeMapRoads(encodeMapRoads(m.mapRoads)), m.mapRoads);
assert.deepEqual(decodeMapRoads(Uint8Array.of(2, 0, 108, 4, 1, 4, 6, 7)), [[0, 5.4, -1, 2, 2, -2]]);
assert.throws(() => encodeMapRoads([[1, 9, 1, 2, 3, 4.01]]), /decimetre/);
const G = buildRoadGraph(m.mapRoads.concat(json('data/tunnel-roads.json')), m.places, m.zones, m.mapOW, m.mapW, m);
const route = ids => {
  const parts = ids.map(id=>G.edges.filter(e=>e.ri===id));
  const path = [parts[0].at(-1)];
  for (const next of parts.slice(1)) {
    const e = next.find(e=>e.u===path.at(-1).v);
    assert.ok(e,'Disconnected one-way path '+ids);
    path.push(e);
  }
  return path;
};
const forward=route([10191,-18,10166,-20,10187]), reverse=route([10170,-21,10167,-19,10096]);
route([10193,-18,10188,10165]);
route([10165,10168,-19]);
route([10189,10187]);
for (const e of G.edges.filter(e=>[-18,-19,-20,-21].includes(e.ri))) {
  assert.ok(e.ow && !G.edges.some(q=>q.v===e.u && q.u===e.v),'Reversed tube');
  const nodeOverlap=G.edges.some(q=>[10095,10099,10164,10165].includes(q.ri) &&
    (q.u===e.u || q.u===e.v || q.v===e.u || q.v===e.v));
  assert.ok(!nodeOverlap,'Spurious junction between levels');
}
let msg;
globalThis.self = {postMessage:data=>{msg=data;}};
globalThis.postMessage = self.postMessage;
const overview = read(terrain.overview);
initTerrainOverview(grid,overview);
await import('../src/chunk-worker.js');
await self.onmessage({data:{
  type:'init',grid,overview:decodeTerrainOverview(overview),hanBridges:getWorkerBridges(),
  roofPalette:ROOF_PALETTE,tables:WORKER_TABLES,structs:read('data/road-structures.bin'),
  sm:new URL('structs/road-structs.js',root).href
}});
assert.equal(msg.type,'ready',msg.message);
const loaded = new Map(), coll=new ChunkCollider(), dem=new Map();
for (const tx of [-13,-12]) {
  const tz=7, key=tx+',7', dx=floor(tx/2);
  const demBuf=read('chunks/height_'+dx+'_3.bin');
  dem.set(dx,decodeSurfaceTile(demBuf));
  const extraDemBufs=[read('chunks/height_'+(-13-dx)+'_3.bin')],nbBufs=[];
  for (let x=tx-1;x<=tx+1;x++) for(let z=6;z<=8;z++) {
    const cell=m.chunks[x+','+z];
    if(cell && (x!==tx || z!==tz)) nbBufs.push(read('chunks/'+cell.file));
  }
  await self.onmessage({data:{type:'build',id:tx,key,lod:'near',buffer:read('chunks/'+m.chunks[key].file),
    demBuf,extraDemBufs,nbBufs}});
  assert.equal(msg.type,'built',msg.message);
  loaded.set(key,{tx,tz,lod:'near',rs:msg.roadSegs});
  coll.setRoad(key,msg.road,msg.roadSegs);
  coll.setChunk(key,msg.coll);
}
const deck = createDeckSampler(loaded,()=>loaded.size);
function ground(x,z) {
  const t=dem.get(floor(x/1000));
  return fineHeight(t,x,z) ?? sampleTri(t.heights,t.n,t.n,t.x0,t.z0,t.cell,x,z,t.cover);
}
// Test the approach, gore and exit on both loops. The X/Z directions
// and current road height are the same inputs used by the traffic manager.
let probes=0, peak=0, grade=0, error=0, headroom=Infinity;
const through=new Set([10095,10099,10164]);
const paths=new Set([...forward.slice(1,-1),...reverse.slice(1,-1),...route([10188,10165,10168]),
  ...G.edges.filter(e=>through.has(e.ri)||[10191,10193,10189,10190,10163].includes(e.ri))]);
for (const e of paths) {
  let last=Infinity;
  const p=e.pts, half=e.w<6.5?1:1.7;
  for (let j=2; j<p.length; j+=2) {
    const x=p[j-2], z=p[j-1], dx=p[j]-x, dz=p[j+1]-z;
    const len=hypot(dx,dz), n=ceil(len), ux=dx/len, uz=dz/len;
    for (let k=0;k<n;k++) {
      const X=x+dx*k/n, Z=z+dz*k/n;
      if (through.has(e.ri) && hypot(X+6056,Z-3819)>60) continue;
      const g=ground(X,Z), pad=last<1e8 && last>g+2 ? 7:1.5;
      let y=deck(X,Z,last,2.8,ux,uz,pad);
      if (!Number.isFinite(y)) y=g+.11;
      if (Number.isFinite(last)) peak=max(peak,abs(y-last));
      last=y;
      for (const o of e.w>=14 ? [-5.1,-1.7,0,1.7,5.1] : [-half,0,half]) {
        const a=X-uz*o,b=Z+ux*o,h=coll.roadAt(a,b,y+2.8,y);
        assert.ok(Number.isFinite(h),'No road under '+[e.ri,a,b]);
        error=max(error,abs(h-y));
        assert.ok(!coll.push({x:a,z:b},1.3,y+.6),'Blocked path '+[e.ri,a,b]);
        probes++;
      }
    }
  }
}
const all=[...loaded.values()].flatMap(c=>c.rs);
for (const r of all) if (r.ys && r.c<=2 && hypot(r.pts[0][0]+6048,r.pts[0][1]-3799)<240) {
  for (let i=1;i<r.pts.length;i++) {
    const [x,z]=r.pts[i], [X,Z]=r.pts[i-1];
    grade=max(grade,abs(r.ys[i]-r.ys[i-1])/hypot(X-x,Z-z));
  }
}
// At every lane in both tubes, reject a perpendicular snap to the
// expressway even for a freshly spawned vehicle with no previous Y.
const u=.9323273456, v=-.361615432;
let overlaps=0;
for (let s=-79;s<=-32;s++) for (const t of [-13.8,-10.5,-7.2,-2.4,.8,4]) {
  const x=-6000+s*u-t*v, z=3797+s*v+t*u, y=ground(x,z);
  const lo=coll.roadAt(x,z,y+1.5,y), hi=deck(x,z,Infinity,2.8,-v,u);
  assert.ok(Number.isFinite(lo) && abs(lo-y)<.32, 'Missing underpass '+[s,t]);
  assert.ok(deck(x,z,Infinity,2.8,u,v)<lo+1,'Vehicle snaps to upper deck');
  headroom=min(headroom,14.39-lo);
  if (Number.isFinite(hi)) {
    assert.ok(hi-lo>5.8,'Low upper surface');
    overlaps++;
  }
}
console.log('Yeouiharyu IC',{probes,peak,error,grade,headroom,overlaps});
assert.ok(probes>7000 && overlaps>210);
assert.ok(grade<.081 && peak<.12 && error<.18);
assert.ok(headroom>4.5);
