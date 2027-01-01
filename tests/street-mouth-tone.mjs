// A narrow street is drawn paler than a main road. Where the two meet
// its asphalt must take the tone of the main road, and the rounded
// corners must be filled up to the street, or both read as pale patches.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { decodeChunk, decodeTerrainOverview, encodeChunk, ROOF_PALETTE } from '../src/chunk-format.js';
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
const build=async (side,w=6)=>{
  const roads=[
    {c:1,w:20,flags:0,pts:[X-120,Z,X,Z,X+120,Z]},
    {c:side,w,flags:0,pts:[X,Z,X,Z+60,X,Z+120]}];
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
// A lane for people on city ground is paved whatever its width. Narrow
// ones were drawn as brown asphalt and lay as a patch on the paved street.
for(const w of [3.4,5]) {
  const lane=shape(await build(6,w)).filter(p=>p.z>30 && Math.abs(Math.abs(p.x)-w/2)<.05);
  assert.ok(lane.length && lane.every(p=>p.code===1),'a '+w+' m wide lane for people is paved');
}
// Two roads that part at 45 degrees. The wide pavement of one has to turn the tight corner as well,
// or bare ground runs out to a point between them.
{
  const roads=[
    {c:1,w:12,flags:0,pts:[X,Z-120,X,Z,X,Z+120]},
    {c:4,w:7,flags:0,pts:[X,Z,X-60,Z,X-120,Z]},
    {c:1,w:7.5,flags:0,pts:[X,Z,X-45,Z+45,X-90,Z+90]}];
  await self.onmessage({data:{type:'build',key:'t',lod:'near',buffer:encodeChunk(tx,tz,[],roads),nbBufs:[],demBuf:null}});
  assert.equal(msg.type,'built',msg.message);
  // Where the two kerb lines meet: z = 3.5 and the line 3.75 m north-west of the diagonal.
  const K=[-3.5-3.75*Math.SQRT2,3.5];
  const halves=[[-1,0],[-Math.SQRT1_2,Math.SQRT1_2]].map(([u,v])=>shape(msg.road)
    .filter(p=>p.v<-8 && Math.hypot(p.x-K[0],p.z-K[1])>4 && Math.hypot(p.x-K[0]-u*6,p.z-K[1]-v*6)<1.5).length);
  assert.ok(halves.every(Boolean),'asphalt fills both sides of a sharp corner: '+halves);
}
// The zebra of a side street reaches out to the rounded kerb. Where houses stand right at the street it has no pavement
// and no kerb there, so the bars stay on the carriageway and do not run up to the doors.
{
  const model=decodeChunk(ab('chunks/'+manifest.chunks['0,0'].file)).buildings[0];
  const house=(x0,x1)=>({...model,pts:[X+x0,Z+14.4,X+x1,Z+14.4,X+x1,Z+110,X+x0,Z+110]});
  const reach=async buildings=>{
    const roads=[{c:1,w:20,flags:0,pts:[X-120,Z,X,Z,X+120,Z]},{c:4,w:6,flags:0,pts:[X,Z,X,Z+60,X,Z+120]}];
    await self.onmessage({data:{type:'build',key:'t',lod:'near',buffer:encodeChunk(tx,tz,buildings,roads),nbBufs:[],demBuf:null}});
    assert.equal(msg.type,'built',msg.message);
    // beyond the zebras of the main road
    const bars=shape(msg.road).filter(p=>p.code===2 && p.z>16 && p.z<30 && Math.abs(p.x)<9);
    assert.ok(bars.length);
    return Math.max(...bars.map(p=>Math.abs(p.x)));
  };
  assert.ok(await reach([])>3.5,'bars run to the rounded kerb');
  assert.ok(await reach([house(-20,-3.6),house(3.6,20)])<3.01,'no bars in front of the doors');
}
// A street too short for a pavement of its own. The main road's kerb goes all the way round the corner
// instead of stopping halfway, where bare ground ran on to a point.
{
  const roads=[{c:1,w:13.7,flags:0,pts:[X-120,Z,X,Z,X+120,Z]},{c:4,w:7.2,flags:0,pts:[X,Z,X,Z+14]}];
  await self.onmessage({data:{type:'build',key:'t',lod:'near',buffer:encodeChunk(tx,tz,[],roads),nbBufs:[],demBuf:null}});
  assert.equal(msg.type,'built',msg.message);
  const kerb=shape(msg.road).filter(p=>p.code===1 && p.z>7);
  for(const s of [-1,1]) {
    const up=Math.max(0,...kerb.filter(p=>p.x*s>3.5 && p.x*s<3.7).map(p=>p.z-6.85));
    assert.ok(up>4,'the kerb reaches the straight edge of the short street ('+up.toFixed(1)+' m)');
  }
}
// An alley under 5 m carries no lane code, so the shader paints it in another branch than the street it opens on.
// Same asphalt, same tone: it was half as bright there and lay on the street as a dark square.
{
  const alley=shape(await build(4,4.3)).filter(p=>p.z>30 && Math.abs(Math.abs(p.x)-2.15)<.01 && (p.code===0 || p.code>=10));
  assert.ok(alley.length && alley.every(p=>p.code===0 && same(p.red,tone(4))));
  const glsl=fs.readFileSync(new URL('../data/shaders/streamer-shaders/road.1.1.glsl',import.meta.url),'utf8');
  const street=glsl.match(/vec3 col=(vec3\([^)]*\))\*\(vColor\.r\*(\.\d+)\*agg\)/),aged=glsl.match(/col\*=(1\.\d+)\*age\.tone/);
  const lane=glsl.match(/if\(lane\)diffuseColor\.rgb=(vec3\([^)]*\))\*\(min\(vColor\.r,\.2\)\*(\.\d+)\*\(uRoadAge>\.5\?(1\.\d+):1\.\)/);
  assert.ok(street && aged && lane,'the asphalt formulas are found');
  assert.deepEqual([lane[1],lane[2],lane[3]],[street[1],street[2],aged[1]],'alleys and streets share one asphalt');
}
console.log('street-mouth-tone: ok');
