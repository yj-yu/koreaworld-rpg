// node tests/ulsan-museum.mjs [detailed.json fallback.json]
// The regular run uses two different ground heights. Optional captures
// supply the game's 10 m grids for checks against the surrounding streets.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Vector3 } from 'three';
import { approach } from './lib/landmark-walk.mjs';
import { createWalkCamera } from '../public/structs/walk-camera.js';
import { checkCameras } from './lib/door-camera.mjs';
import { settleArrival, canLeave } from '../src/arrival.js';
import { terracePads } from '../src/korea-stream.js';
import { sha256Hex, verifyGlbBuffer, parseGlbBuffer } from '../scripts/lib/glb-watermark.mjs';

import { museumTables } from '../scripts/lib/r7-busan-ulsan/ulsan-threshold.mjs';

// Regenerating the museum cannot turn neighbouring transforms from -0 into 0.
const generated = museumTables(
  '{"meta":[{"id":"other","xy":[-0,0]},{"id":"ulsan-museum","ry":0,"r":96}]}',
  '{"cfg":{"pads":[[12,9,5,[[0,-0]]]]}}'
);
assert.deepEqual(JSON.parse(generated[0]).meta[0], {id:'other',xy:[-0,0]});
assert.deepEqual(JSON.parse(generated[1]).cfg.pads[0], [12,9,5,[[0,-0]]]);
assert.deepEqual(museumTables(...generated), generated);

const id = 'ulsan-museum';
const json = path => JSON.parse(readFileSync(path,'utf8'));
const reg = json('data/asset-watermark-registry.json').assets.find(e=>e.path==='models/heroes/'+id+'.glb');
const raw = readFileSync('public/'+reg.path);
assert.equal(reg.sha256,sha256Hex(raw));
assert.ok(verifyGlbBuffer(raw,{blind:true}).passed);
assert.ok(raw.length<=116760+380000 && reg.tris<=3136+6000);
const {json:model} = parseGlbBuffer(raw);
assert.equal(model.nodes.length,1);
assert.equal(model.meshes[0].primitives.length,1);
const {detailWithin,standardCount,everyDevice} = model.nodes[0].extras;
assert.ok(everyDevice && detailWithin>=150 && standardCount/3<=3136 && standardCount<reg.tris*3);
const mat = model.materials[0];
assert.ok(mat.emissiveTexture && mat.pbrMetallicRoughness.metallicRoughnessTexture);
const n=105, x0=204980, z0=225980, q=2588;
const app=await approach(id,x0,z0,n,n);
const {world,coll,load,walk,probe,citizen,ray,floor,lm,e}=app;
assert.equal(e.ry,0);
assert.equal(e.h,16.4);
const pads=json('public/data/korea-atlas.json').cfg.pads.filter(p=>p[0]===205&&p[1]===226&&[q,q-n].includes(p[2]));
assert.deepEqual(pads.map(p=>[p[2],p[3].length,p[4],p[9]||0]),[[q,8,0,0],[q-n,8,1,1]]);
const files=process.argv.slice(2);
function graded(dry) {
  const h=new Float32Array(n*n), cover=new Uint8Array(n*n), missing=new Uint8Array(n*n).fill(+dry);
  const base=dry?20.8:28.4;
  for(let i=0;i<n;i++)for(let j=0;j<n;j++) {
    const east=i*10+x0-205660, south=j*10+z0-226220;
    h[i+j*n]=base-.01*east+.002*south;
  }
  if(files[+dry]) {
    const data=json(files[+dry]);
    assert.equal(data.id,id);
    for(const [x,z,y,c] of data.points) {
      const i=(x-x0)/10, j=(z-z0)/10;
      if(i<0||i>=n||j<0||j>=n)continue;
      h[i+n*j]=y;cover[i+n*j]=c;
    }
  }
  const prev=h.slice();
  terracePads(205,226,h,cover,missing,pads);
  assert.equal(prev[q],h[q]);
  const cuts=pads[1][3].map(([i])=>q-n+i);
  const apron=pads[0][3].map(([i])=>q+i);
  h.forEach((v,i)=>{
    if(i===q-n+1) assert.ok(Math.abs(v-h[q]+(dry?.3:.5))<.001,'parking corner');
    else if(cuts.includes(i)&&!dry) assert.ok(v<=prev[i]);
    else if(!apron.includes(i)) assert.equal(v,prev[i]);
  });
  const grid=Float32Array.from(h,v=>Math.round(v*10));
  return {y:grid[q]*.1+.1,grid};
}

// u runs left along the wall as seen from the car park. v points out.
const L=Math.hypot(53,27.9), c=53/L, s=27.9/L;
const point=(u,v)=>[-25+c*u+s*v,-40+s*u-c*v];
const height=x=>.035*(205660-world(x,0)[0])-.04;
function landing(u,v) {
  const [x,z]=point(u,v);
  return [x,z,height(x)];
}
const lane=(u,v)=>[...point(u,v),null];
const entries=[32.23,34.5,36.77];
function overhang(x,z,dx,dz,pitch) {
  const [u,v]=world(x,z), [a,b]=world(x+dx,z+dz);
  const p=new Vector3(u,floor(u,v)+1.6,v);
  const eye=p.clone().add(new Vector3(a-u,Math.tan(pitch),b-v).normalize().multiplyScalar(7));
  createWalkCamera(coll)(eye,p,1/30);
  const arm=eye.sub(p), length=arm.length();
  arm.normalize().applyAxisAngle(new Vector3(0,1,0),-e.ry);
  for(const low of [false,true]) {
    const hit=ray(x,p.y-e.y,z,...arm.toArray(),low);
    assert.ok(hit>=length,'camera entered a solid '+[x,z,dx,dz,pitch,low,hit,length]);
  }
}
for(const dry of [true,false]) {
  const {y,grid}=graded(dry), stats=load(grid,y);
  for(const u of [31.21,...entries,37.79]) {
    const [x,z,h]=landing(u,-3.54);
    const [a,b]=world(x,z);
    const at=new Vector3(a,0,b);
    settleArrival(coll,at,floor);
    assert.ok(Math.hypot(at.x-a,at.z-b)<.01 && canLeave(coll,at,floor),'departure '+u);
    const [wx,wz]=world(...point(u,-4.93));
    assert.ok(coll.push({x:wx,z:wz},.35,y+h+.5),'missing vestibule '+u);
    for(const v of [-3.54,-2.1,-.51,.5,1.42,3.24,4.99,5.72,6.43]) {
      const p=point(u,v);
      citizen(...p);
      for(const low of [true,false]) probe(...p,low);
    }
    for(const low of [true,false]) {
      const d=ray(x,h+1.64,z,-s,0,c,low);
      assert.ok(d>1.12 && d<1.48,'door mismatch '+[u,d,low]);
    }
    for(const run of [false,true]) {
      const street=lane(u,12.22);
      walk(street,[x,z,h],run,run?20:30);
      walk([x,z,h],street,run,run?20:30);
    }
    for(const pitch of [.41,.67,.93]) overhang(x,z,s,-c,pitch);
  }
  for(const [u,v] of [[29.57,1.83],[39.6,1.83],[29.65,4],[39.5,4.48]]) {
    const [x,z]=world(...point(u,v));
    assert.ok(coll.push({x,z},.35,floor(x,z)+.46),'pot '+u);
  }
  // Use the pedestrian's actual ground + .5 contact height, never an
  // arbitrary height down at the waterline on the uphill end of a pool.
  for(const [start,end] of [[1.91,10.31],[10.33,18.62],[18.64,27.05]]) {
    for(let i=0;i<80;i++) {
      const u=start+(end-start)*i/79;
      const [x,z]=world(...point(u,8.38));
      assert.ok(coll.push({x,z},.3,floor(x,z)+.5),'pool edge '+u);
    }
  }
  // Side paths from the car park and across the clear strip between
  // the planters and the recessed glass.
  for(const [a,b] of [
    [lane(22.5,24),lane(22.5,11)], [lane(22.5,11),lane(34.5,11)],
    [lane(41.36,25),lane(41.36,11)], [lane(41.36,11),lane(34.5,11)],
    [landing(28.16,.62),landing(40.86,.62)],
    [landing(28.16,-3.2),landing(40.86,-3.2)],
  ]) {
    walk(a,b,true,20);
    walk(b,a,false,24);
  }
  assert.ok(stats.peak<.201 && stats.gap<.036 && stats.clear>4.1,JSON.stringify(stats));
  console.log(id,dry?'fallback':'detailed',y.toFixed(2),JSON.stringify(stats));
}
lm.dispose();
const doors=entries.map(u=>[...point(u,-4.71),s,-c,landing(u,-4.71)[2]]);
await checkCameras({[id]:{doors,distance:.86,open:{roof:[.93]}}});
