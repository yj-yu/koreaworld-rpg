// Walk the Jeonnam forecourt on both grades and after a mid-session
// terrain swap. Optional argument: 10 m grid sampled before the pad.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { heroLandmarkExclusion, inHeroLandmarkExclusion } from '../src/districts.js';
import { terracePads } from '../src/korea-stream.js';
import { namakPad } from '../scripts/lib/namak-entry.mjs';
import { buildHonamPatch, HONAM_OVERRIDES } from '../scripts/patches/place-honam-landmarks.mjs';
import { approach } from './lib/landmark-walk.mjs';
import { checkCameras } from './lib/door-camera.mjs';
import { offlineGround } from './lib/offline-ground.mjs';

const id='civic-jeonnam-office', level=-2.1;
const json=file=>JSON.parse(readFileSync(file));
const glb=readFileSync('public/models/heroes/'+id+'.glb');
const model=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)));
assert.equal(model.meshes.length,1);
assert.equal(model.meshes[0].primitives.length,1);
assert.equal(model.materials.length,1);
const {everyDevice,standardCount}=model.nodes[0].extras;
assert.ok(everyDevice && model.materials[0].emissiveTexture && standardCount>0);
assert.ok(standardCount<4000*3 && glb.length<640*1024);
const patch=HONAM_OVERRIDES[id], restored=buildHonamPatch([],{[id]:patch});
for (const path of ['public/data/landmarks-meta.json','public/data/landmark-tree-clear.json','public/data/world-static.json'])
  assert.ok(restored[path]===readFileSync(path,'utf8'),path+' needs the Namak override');

const frame=[-45550,305140,26,9];
const [x0,z0,nx,nz]=frame;
const pads=json('public/data/korea-atlas.json').cfg.pads;
const [tx,tz,q,cells]=namakPad();
assert.deepEqual(pads.filter(([u,v,i])=>u===tx && v===tz && i===q),[namakPad()]);
const sample=process.argv[2] && new Map(json(process.argv[2]).points.map(([x,z,h,c])=>[x+z*1e6,[h,c]]));
const heights=new Float32Array(105*105),cover=new Uint8Array(heights.length);
const index=(i,j)=>((z0-tz*1000+20)/10+j)*105+(x0-tx*1000+20)/10+i;
for (let j=0;j<nz;j++) for (let i=0;i<nx;i++) {
  // A synthetic downslope when no local sample is supplied. No web requests.
  const [h,c]=sample ? sample.get(x0+10*i+(z0+10*j)*1e6) : [10.6-.67*j+.049*(i-10),0];
  heights[index(i,j)]=h;
  cover[index(i,j)]=c;
}
for (const [offset] of cells) assert.notEqual(cover[q+offset],3,'pad on water');
terracePads(tx,tz,heights,cover,new Uint8Array(heights.length),pads);
const raw=Array.from({length:nx*nz},(_,i)=>Math.round(10*heights[index(i%nx,Math.floor(i/nx))]));
const offline=await offlineGround(...frame);

const south=(x,z,h=level)=>[x,z,0,1,h];
const hall=[55.1,60.6,66.1].map(x=>south(x,10.48));
const chamber=[111.9,117.2,122.45].map(x=>south(x,21.32,-1.6));
const posts=[...[42.65,50.14,78.73].map(x=>south(x,18.2)),
  ...[109,114.8,119.6,125.4].map(x=>south(x,24.4,-1.6))];
await checkCameras({[id]:{doors:[...hall,...chamber],posts,distance:3.6,open:{roof:[1.27],
  passages:[55.1,60.6,66.1].map(x=>south(x,25))}}});
const {lm,e,world,walk,floor,ray,coll,probe,load,citizen}=await approach(id,...frame);
const site=json('public/data/world-static.json').heroLandmarks.find(s=>s.id===id);
assert.ok(site.excludeYards);
assert.deepEqual(site.yardFootprints,[],'keep the existing parking row orientation');
const clip=heroLandmarkExclusion(site,()=>e.x,()=>e.z);
for (const p of [[40.6,43.1],[60.6,52],[80.6,43.1],[117,37],[126,32],[-79,40],[-51,32]]) {
  const [x,z]=world(...p);
  assert.ok(inHeroLandmarkExclusion(clip,x,z),'yard at '+p);
}
for (const grid of [raw,offline,raw]) {
  const base=grid[2*nx+10]/10;
  const stats=load(grid,base+.30333841);
  function step(x,z,h) {
    citizen(x,z);
    for (const far of [false,true]) probe(x,z,far);
    assert.ok(Math.abs(floor(...world(x,z))-e.y-h)<.008,'step '+[x,z,h]);
  }
  // Main, western glass canopy and council. Sweep out and back across all
  // treads, including the two outer lines of the wide central stair.
  for (const [centres,z0,z1,high,low,n,foot] of [
    [[41.1,55.1,60.6,66.1,80.1],38,43.1,level,-4.55,14,46],
    [[-75],38,43.1,level,-3.05,7,46],
    [[111.9,117.2,122.45],31.8,33,-1.6,level,3,46],
  ]) for (const x of centres) {
    const z=x<0 ? 20.5 : x<100 ? 11.37 : 22.05;
    const a=[x,foot,null], b=[x,z,high];
    for (const run of [false,true]) {
      walk(a,b,run);
      walk(b,a,run);
    }
    if (x===60.6) for (const fps of [30,60]) {
      walk(a,b,true,fps);
      walk(b,a,true,fps);
    }
    for (let i=0;i<n;i++) step(x,z0+(z1-z0)*(i+.5)/n,high-(high-low)*i/n);
    step(x,z,high);
    step(x,35,level);
  }
  for (const [x,z,,,h] of [...hall,...chamber]) {
    const [wx,wz]=world(x,z);
    assert.ok(coll.push({x:wx,z:wz},.35,e.y+h+.5),'missing closed glass');
    for (const far of [false,true]) {
      const glass=ray(x+.57,6+h+1.5,z+1,0,0,-1,far);
      assert.ok(glass>1.12 && glass<1.28,'missing pane '+[x,z,glass]);
      const ceiling=ray(x,6+h+.5,z+2,0,1,0,far)+.5;
      assert.ok(Math.abs(ceiling-(x<100?3.92:4.475))<.016,'soffit '+[x,ceiling]);
    }
  }
  // The water edges, the covered walk and the projecting stair cheeks
  // must not turn into shortcuts across a railing or a deep step.
  for (const [x,z] of [[-79.3,32],[31,35.4],[40.42,41],[80.78,41],[101.83,32.4]]) {
    const [u,v]=world(x,z);
    assert.ok(coll.push({x:u,z:v},.35,e.y+level+.15),'unprotected edge '+[x,z]);
  }
  for (const [a,b] of [[[-75,33.7],[60.6,33.7]],[[60.6,33.7],[117.2,33.7]]]) {
    walk(a,b,true);
    walk(b,a,true);
  }
  assert.ok(stats.gap<.023 && stats.peak<.193 && stats.clear>2.8,JSON.stringify(stats));
  console.log(id,grid===offline?'offline':'sample',e.y,stats);
}
lm.dispose();
