// Daejeon Arts Center. Test the shipped exterior with both ground states.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inspectGlb, checkGlbStats } from '../public/contribute/asset-checks.mjs';
import { WORLD_STATIC } from '../scripts/lib/world-static.mjs';
import { readParts } from './lib/packed-surfaces.mjs';
import { approach } from './lib/landmark-walk.mjs';
import { checkCameras } from './lib/door-camera.mjs';
import { Vector3 } from 'three';
import { createWalkCamera } from '../public/structs/walk-camera.js';
import { terracePads } from '../src/korea-stream.js';
import { sampleTri } from '../src/streamer.js';
import { verifyGlbBuffer, parseGlbBuffer } from '../scripts/lib/glb-watermark.mjs';

const id='arts-daejeon-center';
const glb = readFileSync('public/models/heroes/'+id+'.glb');
const {json} = parseGlbBuffer(glb);
assert.equal(json.meshes.flatMap(m=>m.primitives).length, 1);
const [p] = json.meshes[0].primitives, size = json.accessors[p.indices].count/3;
assert.ok(size <= 4656+7000 && glb.length <= 218508+380000);
assert.equal(json.nodes[0].extras.detailWithin,253);
assert.equal(json.nodes[0].extras.everyDevice,true);
assert.equal(json.materials[0].emissiveTexture.index >= 0, true);
assert.ok(verifyGlbBuffer(glb).passed);
assert.deepEqual(checkGlbStats(inspectGlb(glb),'landmark',id+'.glb').errors,[]);
assert.ok(json.nodes[0].extras.standardCount/3 <= 4656);

const [mesh]=await readParts(id), anchor=WORLD_STATIC.heroLandmarks.find(s=>s.id===id);
assert.deepEqual([anchor.name,anchor.lat,anchor.lon,WORLD_STATIC.landmarkDemY[id]],
  ['대전예술의전당',36.366591,127.383584,54.97]);
assert.ok(Math.abs(Math.max(...mesh.vertices.map(v=>v.y))+1-anchor.h)<.025);
const land=await approach(id,35770,133110,13,12);
const {site,world,e,walk,probe,load,coll,citizen,ray,floor}=land;
assert.deepEqual([site.near,site.pre,site.ev,site.far,site.ry,site.yOff,site.r],[1800,300,600,false,0,1,112]);
assert.equal(site.walkSlope,true);
const src=JSON.parse(readFileSync('scripts/regional-landmarks/bespoke/'+id+'.json'));
assert.deepEqual(site,src.meta);
const plaza=readFileSync('public/props/landmark-lawns-data.js','utf8');
const registrations=plaza.split('\n').filter(line=>line.endsWith('// '+id));
assert.equal(registrations.length,1);
assert.ok(registrations[0].includes(JSON.stringify(src.yards[0].flat())));
const pads=JSON.parse(readFileSync('public/data/korea-atlas.json')).cfg.pads;
const q=15*105+81, own=pads.filter(([x,z,i])=>x===35&&z===133&&i===q);
assert.equal(own.length,1);
assert.deepEqual(own[0][3],src.pads[0].nodes.map(([x,z,y])=>[(x-35790)/10+105*((z-133130)/10),y]));
console.log(id,size,'triangles',json.nodes[0].extras.standardCount/3,'standard',glb.length,'bytes');

const axis=t=>[Math.cos(t*Math.PI/180),Math.sin(t*Math.PI/180)];
function point(t,r,h) {
  const [a,b]=axis(t);
  return [24+a*r,3+b*r,h];
}
// Slanted approaches bracket the two streamed states. Use the actual
// terrain-patch, triangulation, platform and collision paths.
function sample(dry) {
  const data=new Float32Array(105*105),cover=new Uint8Array(data.length);
  const level=dry?50.7:45.7;
  for(let j=-3;j<=10;j++)for(let i=-3;i<=11;i++) {
    const diff=dry?(.03*i+.01*j):(.1*(i<0)-.1*(i>=3)-.45*Math.max(0,i-7));
    data[q+j*105+i]=level+diff;
  }
  const before=data.slice();
  terracePads(35,133,data,cover,new Uint8Array(data.length).fill(+dry),pads);
  for(const i of [-1,0,104,105])assert.equal(data[q+i],before[q+i]);
  for(const [off,h] of own[0][3])assert.ok(Math.abs(data[q+off]-level-.1*h)<.001);
  const field=Float32Array.from({length:13*12},(_,i)=>data[q+(i%13-2)+105*(Math.floor(i/13)-2)]);
  const pivot=sampleTri(field,13,12,35770,133110,10,e.x,e.z,new Uint8Array(field.length));
  return [Array.from(field,h=>10*h),pivot];
}

const gates=[22.5,37.5,52.5,67.5], posts=[0,15,30,45,60,75,90];
function stopped(u,v){
  const [x,z]=world(u,v);
  assert.ok(coll.push({x,z},.35,floor(x,z)+.5),'unprotected '+[u,v]);
}
function check(u,v,h){
  const y=floor(...world(u,v))-e.y;
  assert.ok(Math.abs(y-h)<.011,'floor '+[u,v,h,y]);
  for(const low of [false,true])probe(u,v,low);
  citizen(u,v);
}
function trip(points){
  for(const [run,fps] of [[false,20],[true,20],[true,60]]){
    for(let i=1;i<points.length;i++)walk(points[i-1],points[i],run,fps);
    for(let i=points.length-1;i>0;i--)walk(points[i],points[i-1],run,fps);
  }
}
for(const dry of [false,true,false]){
  const [grid,pivot]=sample(dry);
  const stats=load(grid,pivot);
  for(const t of [7.5,...gates,82.5]){
    const door=gates.includes(t)?28.53:25.58;
    trip([point(t,57.5,null),point(t,door+.69,2.32)]);
    stopped(...point(t,door-.06));
    for(const r of [door+.69,31.5,38.7,41.9,49,54])check(...point(t,r,r>48?.07:2.32));
    for(let i=1;i<15;i++)check(...point(t,42.1+.44*(i-.5),2.32-.15*i));
  }
  // The lighting mast belongs between approach axes. A visitor coming
  // diagonally from the plaza must still reach the third door.
  trip([point(55.7,58,null),point(52.5,29.23,2.32)]);
  stopped(...point(60,54));
  for (const t of posts) stopped(...point(t,30.1));
  for (const t of [0,90]) stopped(...point(t,44.8));
  trip([[5.35,66,null],[5.35,36.05,2.32],[24,36.05,2.32],point(52.5,34,2.32)]);
  for(let i=1;i<15;i++)check(6,56.2+.44*(i-.5),2.32-.15*i);
  trip([7.5,...gates,82.5].map(t=>point(t,34,2.32)));
  // Look steeply upwards at the rolling door caps, and across the
  // leading edges of the piers. Both index ranges must be safe.
  for(const t of [7.5,...gates,82.5])for(const [pitch,d,angle] of [
    [1.1,1.1,180],[.27,1.5,90],[.27,1.5,-90],[.81,1.5,148],[.81,1.5,212],
    [.81,1.1,118],[.81,1.1,242],
  ]) {
    const [u,v]=point(t,(gates.includes(t)?28.53:25.58)+d), [x,z]=world(u,v), [dx,dz]=axis(t+angle);
    const head=new Vector3(x,e.y+2.32+1.6,z);
    const eye=new Vector3(dx*Math.cos(pitch),Math.sin(pitch),dz*Math.cos(pitch)).multiplyScalar(7).add(head);
    createWalkCamera(coll)(eye,head,1/30);
    const boom=eye.sub(head), length=boom.length();
    boom.normalize();
    for(const low of [false,true]) {
      const hit=ray(u,head.y-e.y-site.yOff,v,...boom.toArray(),low);
      assert.ok(length>.4 && hit-length>.08,'entry canopy '+[t,pitch,angle,length,hit]);
    }
  }
  console.log(dry?'fallback':'streamed',stats);
  assert.ok(stats.gap<.025 && stats.clear>2.39);
}
await checkCameras({[id]:{
  doors:[7.5,...gates,82.5].map(t=>[...point(t,gates.includes(t)?28.53:25.58).slice(0,2),...axis(t),2.32]),
  posts:posts.map(t=>[...point(t,30.1).slice(0,2),...axis(t),2.32]),
  distance:2.55
}});
