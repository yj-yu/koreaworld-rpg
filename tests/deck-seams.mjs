// 노량진 고가 진출입부. 실제 Near 워커가 그린 노면과 차량의 높이 질의를 비교한다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import '../scripts/lib/han-river.mjs';
import { getWorkerBridges } from '../src/han-geo.js';
import { decodeTerrainOverview, ROOF_PALETTE } from '../src/chunk-format.js';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ChunkCollider, createDeckSampler, initTerrainOverview } from '../src/streamer.js';

const read = file => new Uint8Array(fs.readFileSync(new URL('../public/' + file, import.meta.url))).buffer;
const { grid, terrain, mapRoads } = JSON.parse(fs.readFileSync(new URL('../public/chunks/manifest.json', import.meta.url)));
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
async function load(tx,tz) {
  const key = tx + ',' + tz;
  await self.onmessage({data:{type:'build', id:tx, key, lod:'near', buffer:read('chunks/c_'+tx+'_'+tz+'.bin'),
    demBuf:read('chunks/height_'+Math.floor(tx/2)+'_'+Math.floor(tz/2)+'.bin')}});
  assert.equal(msg.type, 'built');
  loaded.set(key, {tx, tz, lod:'near', rs:msg.roadSegs});
  coll.setRoad(key, msg.road);
  coll.setChunk(key, msg.coll);
}
for (let tx=-8; tx<=-6; tx++) for (let tz=10; tz<=11; tz++) await load(tx,tz);
const deck = createDeckSampler(loaded, () => loaded.size);
let n = 0, maxStep = 0, maxError = 0;
for (const [sx, sz, ex, ez] of [[-3590,5608,-3348,5636], [-3228,5616,-2943,5455]]) {
  const path = mapRoads.find(p => p[2]===sx && p[3]===sz && p.at(-2)===ex && p.at(-1)===ez);
  assert.ok(path);
  let prev = Infinity;
  for (let i=2; i+3<path.length; i+=2) {
    const dx = path[i+2]-path[i], dz = path[i+3]-path[i+1], L = Math.hypot(dx,dz);
    const tx = dx/L, tz = dz/L, steps = Math.ceil(L);
    for (let j=0; j<steps; j++) {
      const x = path[i]+dx*j/steps, z = path[i+1]+dz*j/steps;
      const y = deck(x,z,prev,2.8,tx,tz,1.5);
      assert.ok(Number.isFinite(y), 'missing viaduct at '+[x,z]);
      if (Number.isFinite(prev)) maxStep = Math.max(maxStep,Math.abs(y-prev));
      prev = y;
      for (const offset of [-1.875,1.875]) {
        const u = x-tz*offset, v = z+tx*offset;
        maxError = Math.max(maxError, Math.abs(coll.roadAt(u,v,y+2.8,y)-y));
        assert.ok(!coll.push({x:u,z:v},1.7,y+.6), 'blocked lane at '+[u,v]);
        n++;
      }
    }
  }
}
console.log('Noryangjin ramp lanes', {n, maxStep, maxError});
assert.ok(n>=1156 && maxStep<.15 && maxError<.2);

// 같은 평면 좌표를 지나는 두 도로. 청크 격자의 위치가 주행 방향을 대신하면 안 된다.
for (const [tx,tz] of [[0,0],[-8,11],[19,-1]]) {
  const x=tx*500+100, z=tz*500+100;
  const rs=[
    {pts:[[x-10,z],[x+10,z]],w:7.5,ys:[12,12]},
    {pts:[[x,z-10],[x,z+10]],w:7.5,ys:[19,19]}
  ];
  const sample = createDeckSampler(new Map([[1,{tx,tz,lod:'near',rs}]]), () => 1);
  for (const d of [-1,1]) {
    assert.equal(sample(x,z,Infinity,2.8,d,0),12);
    assert.equal(sample(x,z,Infinity,2.8,0,d),19);
  }
  assert.equal(sample(x,z,12),12);
  assert.equal(sample(x,z),19);
  assert.equal(sample(x,z,4),-Infinity);
}

// A 7 m recovery search near a landing can reach the other carriageway.
// Keep the physical surface, directionless and ordinary two-way queries.
for(const o of [0,1]) {
  const rs=[
    {pts:[[30,25],[10,25]],w:7,ys:[15,15],o:1},
    {pts:[[10,33],[30,33]],w:7,ys:[18,18],o}
  ];
  const sample=createDeckSampler(new Map([[1,{tx:0,tz:0,lod:'near',rs}]]),()=>1);
  assert.equal(sample(20,25,Infinity,2.8,-1,0,7),o?15:18);
  assert.equal(sample(20,25,Infinity,2.8,0,0,7),18);
  assert.equal(sample(20,33,Infinity,2.8,-1,0,7),18);
  assert.equal(sample(20,33,18,2.8,1,0,7),18);
  assert.equal(sample(20,25,Infinity,2.8,-1,0),15);
}

// Nodeul westbound. The next tile may only have its mid-distance
// mesh. Follow its grade instead of extending the previous endpoint.
{
  await load(-4,11);
  await self.onmessage({data:{type:'build',key:'-5,11',lod:'mid',buffer:read('chunks/c_-5_11.bin'),
    demBuf:read('chunks/height_-3_5.bin')}});
  assert.equal(msg.type,'built');
  coll.setRoad('-5,11',msg.road);
  const empty=createDeckSampler(new Map(),()=>0);
  const len=Math.hypot(13,8),tx=-13/len,tz=-8/len;
  for(let i=0;i<=52;i++) {
    const x=-1982-13*i/52,z=5830-8*i/52,road=coll.roadAt(x,z);
    assert.ok(road>20 && road<22);
    for(const sample of [deck,empty])
      assert.ok(Math.abs(sample(x,z,Infinity,2.8,tx,tz,7,coll)-road)<.06,'Nodeul grade at '+x);
  }
  assert.equal(empty(-1993,5823,10,2.8,tx,tz,7,coll),-Infinity);
}

// Two short Gangbyeonbuk-ro spans carried almost the entire height
// adjustment. Drive both outer lane centres through each shared vertex.
for (const [tx,tz] of [[-7,5],[-5,8],[-5,9]]) await load(tx,tz);
const roads = [...loaded.values()].flatMap(c=>c.rs).filter(r=>r.ys);
const matches = (p,x,z) => Math.hypot(p[0]-x,p[1]-z)<.1;
// The Ichon joint now continues the five-lane Wonhyo approach. At
// 15.85 the next span cut into the crossing below. A2 gives about
// 18.4 m there and the game surface holds 18.55 through the split.
for (const [x,z,count,target] of [[-2173.4,4511,2,18.55],[-3468.3,2930.6,3,18.63]]) {
  const adjacent=roads.filter(r=>matches(r.pts[0],x,z)||matches(r.pts.at(-1),x,z));
  assert.equal(adjacent.length,count);
  let grade=0, branch=0, deviation=0, seam=0, blocked=0, samples=0, drift=0;
  for (const {pts,ys,w} of adjacent) {
    seam=Math.max(seam,Math.abs(ys[matches(pts[0],x,z)?0:ys.length-1]-target));
    for (let i=1;i<pts.length;i++) {
      const [ax,az]=pts[i-1], dx=pts[i][0]-ax, dz=pts[i][1]-az;
      const length=Math.hypot(dx,dz), slope=Math.abs(ys[i]-ys[i-1])/length;
      if (w<10) branch=Math.max(branch,slope);
      else grade=Math.max(grade,slope);
      const steps=Math.ceil(length);
      for (let j=0;j<steps;j++) for (const d of [1.875,-1.875]) {
        const t=(j+.5)/steps, u=ax+dx*t-dz*d/length, v=az+dz*t+dx*d/length;
        const y=ys[i-1]+t*(ys[i]-ys[i-1]);
        drift=Math.max(drift,Math.abs(deck(u,v,y,2.8,dx/length,dz/length,1.5)-y));
        samples++;
        deviation=Math.max(deviation,Math.abs(coll.roadAt(u,v,y+2.8,y)-y));
        if (coll.push({x:u,z:v},1.7,y+.6)) blocked++;
      }
    }
  }
  console.log('Gangbyeonbuk-ro',x,{grade,branch,deviation,seam,blocked,samples,drift});
  assert.ok(samples>=440 && seam<.001, 'joint coverage and elevation');
  assert.ok(grade<.01 && branch<.09, 'through lanes and descending feeder grades');
  assert.ok(deviation<.06 && drift<.15, 'lane surface and vehicle sampler');
  assert.equal(blocked,0,'no wall catches a vehicle at the split');
}
