// Two approaches to the Taekwondowon T1 Arena. Both use the shipped GLB and walking code.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inspectGlb, checkGlbStats } from '../public/contribute/asset-checks.mjs';
import { WORLD_STATIC } from '../scripts/lib/world-static.mjs';
import { readParts } from './lib/packed-surfaces.mjs';
import { approach } from './lib/landmark-walk.mjs';
import { checkCameras } from './lib/door-camera.mjs';
import { Vector3 } from 'three';
import { createWalkCamera } from '../public/structs/walk-camera.js';
import { id, plan, polar, arenaSurfaces, pad } from '../scripts/lib/muju/arena-site.mjs';
import { terracePads } from '../src/korea-stream.js';
import { sampleTri } from '../src/streamer.js';
import { HONAM_OVERRIDES } from '../scripts/patches/place-honam-landmarks.mjs';
import { verifyGlbBuffer, parseGlbBuffer } from '../scripts/lib/glb-watermark.mjs';

const glb = readFileSync('public/models/heroes/'+id+'.glb');
const {json} = parseGlbBuffer(glb);
assert.equal(json.meshes.flatMap(m=>m.primitives).length, 1);
const [p] = json.meshes[0].primitives, size = json.accessors[p.indices].count/3;
assert.ok(size <= 7486+6000 && glb.length <= 274416+500000);
assert.equal(json.nodes[0].extras.detailWithin,236);
assert.equal(json.nodes[0].extras.everyDevice,true);
assert.equal(json.materials[0].emissiveTexture.index >= 0, true);
assert.ok(verifyGlbBuffer(glb).passed);
assert.deepEqual(checkGlbStats(inspectGlb(glb),'landmark',id+'.glb').errors,[]);
assert.ok(json.nodes[0].extras.standardCount/3 <= 7500);

const [part] = await readParts(id);
const extent=Math.max(...part.vertices.map(v=>Math.hypot(v.x,v.z)));
assert.ok(extent<194,'existing parking terrace radius '+extent);
const hero=WORLD_STATIC.heroLandmarks.find(h=>h.id===id);
assert.deepEqual([hero.lat,hero.lon,hero.name],[36.00962,127.776515,'무주 태권도원 T1경기장']);
assert.equal(hero.h,40.3);
assert.ok(Math.abs(Math.max(...part.vertices.map(v=>v.y))-hero.h)<.05);
console.log(id,size,'triangles',json.nodes[0].extras.standardCount/3,'standard',glb.length,'bytes');

const land=await approach(id,70380,172650,17,18);
const {site,e,world,coll,floor,walk,probe,load,citizen,heightAt}=land;
assert.deepEqual([site.near,site.pre,site.ev,site.far,site.ry,site.yOff,site.r],[900,300,600,false,-.6458,-8,176]);
for(const [key,value] of Object.entries(arenaSurfaces(site))){
  assert.deepEqual(site[key],value,key);
  assert.deepEqual(HONAM_OVERRIDES[id].meta[key],value,'override '+key);
}
const pads=JSON.parse(readFileSync('public/data/korea-atlas.json')).cfg.pads;
assert.deepEqual(pads.filter(([x,z,i])=>x===70&&z===172&&i===pad[2]),[pad]);

// Reduce each streamed tile to the four centre heights and the opposing
// terrain trends. Full sampled terrain is exercised separately, outside git.
function terrain(dry){
  const data=new Float32Array(105*105),q=pad[2],cover=new Uint8Array(data.length);
  const datum=dry?385.5:311.9;
  for(let j=-9;j<=10;j++)for(let i=-9;i<=9;i++){
    data[q+105*j+i]=datum+(dry?.22*i+.64*j:-.85*i+.66*j);
  }
  for(const [off,h] of [[-1,dry?385.2:312.8],[104,dry?385.9:313.1],[105,dry?386.2:312.3]])
    data[q+off]=h;
  return {data,cover};
}

function sample(dry){
  const {data,cover}=terrain(dry),q=pad[2],noDem=new Uint8Array(data.length).fill(+dry);
  const datum=data[q],before=data.slice();
  terracePads(70,172,data,cover,noDem,pads);
  for(const i of [-1,0,104,105])assert.equal(data[q+i],before[q+i]);
  for(const [off,h] of pad[3])assert.ok(Math.abs(data[q+off]-datum-.1*h)<.001);
  const field=Float32Array.from({length:17*18},(_,i)=>data[q+(i%17-8)+105*(Math.floor(i/17)-8)]);
  const pivot=sampleTri(field,17,18,70380,172650,10,e.x,e.z,new Uint8Array(field.length));
  return [Array.from(field,h=>10*h),pivot];
}
function stopped(t,r){
  const [x,z]=world(...polar(t,r));
  assert.ok(coll.push({x,z},.35,floor(x,z)+.5),'unprotected '+[t,r]);
}

const entries=[82.5,87.5,92.5,97.5];
const point=(t,r,h)=>[...polar(t,r),h];
for (const dry of [false,true,false]) {
  const [grid,pivot]=sample(dry);
  const stats=load(grid,pivot);
  assert.ok(Math.abs(pivot-(dry?385.87468:312.22368))<.002);
  const check=(t,r,y)=>{
    const p=polar(t,r);
    assert.ok(Math.abs(floor(...world(...p))-pivot-y)<.012,'floor '+[t,r,y]);
    for(const far of [false,true])probe(...p,far);
  };
  function roundTrip(steps) {
    for (const [run,fps] of [[false,20],[true,20],[true,60]]) {
      for (let i=1;i<steps.length;i++) walk(steps[i-1],steps[i],run,fps);
      for (let i=steps.length-1;i>0;i--) walk(steps[i],steps[i-1],run,fps);
    }
  }
  for(const t of entries){
    roundTrip([point(t,67,null),point(t,44.63,plan.high)]);
    stopped(t,plan.glass+.1);
    for(const r of [44.6,47.2,49,51,52,56,60,64,65.7]){
      check(t,r,r<52.4?plan.high:plan.apron);
      citizen(...polar(t,r));
    }
    for(let i=1;i<plan.steps;i++){
      const r=plan.toe+(i-.5)*plan.run;
      check(t,r,plan.high-i*plan.rise);
      citizen(...polar(t,r));
    }
  }
  for(const t of plan.posts)stopped(t,plan.postR);
  for(const t of [75,105])stopped(t,49);
  // Both uncovered ends must return to bare grade. Walk along the outside
  // of the posts, then enter the projecting observation bay and return.
  const arc=[];
  for(let a=172.5;a<=322.5;a+=5){
    arc.push(point(a,48.85,plan.low));
    check(a,48.85,plan.low);
    if(a===172.5||a===322.5) citizen(...polar(a,48.85));
    if(a===302.5){
      arc.push(point(a,54,plan.low),point(a,48.85,plan.low));
      check(a,54,plan.low);
    }
  }
  roundTrip([point(172.5,51.15,null),...arc,point(322.5,51.15,null)]);
  for(const t of [185,195,205,215,225])stopped(t,47.25);
  for(let t=230;t<=310;t+=10)stopped(t,45.6);
  for(const t of [180,210,255,290,305,315])stopped(t,t===305?56.2:50.18);
  // Regress three sight lines missed by a direct look at the handles.
  // Look sideways across each return, up at the steel door head, then
  // inwards toward the inclined glass from the lower walk.
  for(const [t,r,pitch,angle] of [[77,44.5,.06,-90],[103,44.5,.42,90],
    [87.5,46.3,.42,180],[97.5,46.3,.42,180],[237.5,43.7,.71,180]]){
    const [u,v]=polar(t,r),[x,z]=world(u,v),y=floor(x,z);
    assert.ok(!coll.push({x,z},.35,y+.5));
    const head=new Vector3(x,y+1.6,z);
    const [dx,dz]=polar(t+angle,Math.cos(pitch));
    const axis=new Vector3(0,1,0);
    const eye=new Vector3(dx,Math.sin(pitch),dz).applyAxisAngle(axis,e.ry)
      .multiplyScalar(7).add(head);
    createWalkCamera(coll)(eye,head,1/30);
    const boom=eye.sub(head).applyAxisAngle(axis,-e.ry), length=boom.length();
    assert.ok(length>.4);
    boom.normalize();
    for(const far of [false,true]){
      const hit=land.ray(u,head.y-e.y-site.yOff,v,...boom.toArray(),far);
      assert.ok(hit-length>.08,'uncovered surface '+[t,r,angle,pitch,length,hit]);
    }
  }
  console.log(pivot.toFixed(3),stats);
  assert.ok(stats.gap<.03 && stats.clear>2.7);
}
land.lm.dispose();

await checkCameras({[id]:{
  doors:entries.map(t=>[...polar(t,plan.glass),...polar(t,1),plan.high]),
  posts:plan.posts.map(t=>[...polar(t,plan.postR),...polar(t+90,1),plan.high]),
  open:{roof:[.77]},
}});
