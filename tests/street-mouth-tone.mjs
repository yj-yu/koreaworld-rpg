// A narrow street is drawn paler than a main road. Where the two meet
// its asphalt must take the tone of the main road, and the rounded
// corners must be filled up to the street, or both read as pale patches.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { decodeTerrainOverview, encodeChunk, ROOF_PALETTE } from '../src/chunk-format.js';
import { getWorkerBridges, setHanBridgePacked } from '../src/han-geo.js';
import { WORKER_TABLES } from '../src/worker-tables.js';

const url=name=>new URL('../public/'+name,import.meta.url);
const ab=name=>new Uint8Array(fs.readFileSync(url(name))).buffer;
const json=name=>JSON.parse(fs.readFileSync(url(name)));
const manifest=json('chunks/manifest.json');
let msg;
globalThis.self={postMessage:m=>{msg=m;}};
await import('../src/chunk-worker.js');
const river=json('data/han-river.json');
setHanBridgePacked(river.packed,river.rail);
await self.onmessage({data:{type:'init',grid:manifest.grid,tables:WORKER_TABLES,
  overview:decodeTerrainOverview(ab(manifest.terrain.overview)),hanBridges:getWorkerBridges(),
  roofPalette:ROOF_PALETTE,structs:ab('data/road-structures.bin'),sm:url('structs/road-structs.js').href}});
assert.equal(msg.type,'ready',msg.message);

const [tx,tz]=[-60,-60],S=manifest.chunkSize;
const X=(tx+.5)*S,Z=(tz+.5)*S;
const build=async side=>{
  const roads=[
    {c:1,w:20,flags:0,pts:[X-120,Z,X,Z,X+120,Z]},
    {c:side,w:6,flags:0,pts:[X,Z,X,Z+60,X,Z+120]}];
  await self.onmessage({data:{type:'build',key:'t',lod:'near',buffer:encodeChunk(tx,tz,[],roads),nbBufs:[],demBuf:null}});
  assert.equal(msg.type,'built',msg.message);
  return msg.road;
};
const tone=c=>WORKER_TABLES[4][c][0]**2.2;
const same=(a,b)=>Math.abs(a-b)<.002;
// Whole numbers added to the red channel are paint flags, the fraction is the tone.
const shape=road=>{
  const all=[];
  for(let i=0;i<road.pos.length/3;i++)
    all.push({x:road.pos[3*i]-X,z:road.pos[3*i+2]-Z,red:Math.abs(road.col[3*i])%1,code:road.detail[i],v:road.uv[2*i+1]});
  return all;
};
for(const c of [2,3,4]) {
  const all=shape(await build(c));
  const street=all.filter(p=>p.code>=10 && Math.abs(Math.abs(p.x)-3)<.01 && p.z>=0);
  const mouth=street.filter(p=>p.z<11),far=street.filter(p=>p.z>=21);
  assert.ok(mouth.length && far.length);
  assert.ok(mouth.every(p=>same(p.red,tone(1))),'class '+c+' ends in the tone of the main road');
  assert.ok(far.every(p=>same(p.red,tone(c))),'class '+c+' keeps its own tone further in');
  const main=all.filter(p=>p.code>=10 && Math.abs(Math.abs(p.z)-10)<.01 && Math.abs(p.x)>4);
  assert.ok(main.length && main.every(p=>same(p.red,tone(1))),'the main road is left alone');
}
// Both halves of each rounded corner, in the tone of the main road.
const corner=shape(await build(4)).filter(p=>p.v<-8);
for(const s of [-1,1]) {
  const half=corner.filter(p=>p.x*s>0);
  assert.ok(half.length && half.every(p=>same(p.red,tone(1))),'corner asphalt has one tone');
  const along=Math.max(...half.map(p=>p.x*s))-3,up=Math.max(...half.map(p=>p.z))-10;
  assert.ok(up>along*.9,'corner reaches as far up the street ('+up.toFixed(1)+' m) as along the road ('+along.toFixed(1)+' m)');
}
console.log('street-mouth-tone: ok');
