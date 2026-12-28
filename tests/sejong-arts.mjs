// node tests/sejong-arts.mjs [detailed.json fallback.json]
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

const id = 'arts-sejong-center';
const json = path => JSON.parse(readFileSync(path,'utf8'));
const reg = json('data/asset-watermark-registry.json').assets.find(e=>e.path==='models/heroes/'+id+'.glb');
const raw = readFileSync('public/'+reg.path);
assert.equal(reg.sha256,sha256Hex(raw));
assert.ok(verifyGlbBuffer(raw,{blind:true}).passed);
assert.ok(raw.length<=266340+380000 && reg.tris<=6259+6000);
const {json:model} = parseGlbBuffer(raw);
assert.equal(model.nodes.length,1);
assert.equal(model.meshes[0].primitives.length,1);
const {detailWithin,standardCount,everyDevice} = model.nodes[0].extras;
assert.ok(everyDevice && detailWithin>=205 && standardCount/3<=4900 && standardCount<reg.tris*3);
const mat = model.materials[0];
assert.ok(mat.emissiveTexture && mat.pbrMetallicRoughness.metallicRoughnessTexture);
const n=105, x0=24980, z0=118980, q=8458;
const app=await approach(id,x0,z0,n,n);
const {world,coll,load,walk,probe,citizen,ray,floor,lm,e}=app;
const asset=json('scripts/regional-landmarks/bespoke/'+id+'.json');
assert.equal(e.ry,.5018);
assert.equal(e.h,31.28);
const [pad]=json('public/data/korea-atlas.json').cfg.pads.filter(p=>p[0]===25&&p[1]===119&&p[2]===q);
assert.ok(pad && !pad[4] && pad[7]==null);
assert.deepEqual(pad[3],asset.pads[0].nodes.map(([x,z,r])=>[(x-x0)/10+n*(z-z0)/10-q,r]));
for(const [x,z] of asset.pads[0].nodes) assert.ok(x>25020 && x<25980 && z>119020 && z<119980);

const files=process.argv.slice(2);
function graded(dry) {
  const h=new Float32Array(n*n), cover=new Uint8Array(n*n), missing=new Uint8Array(n*n).fill(+dry);
  const base=dry?30.1:22.4;
  for(let i=0;i<n;i++)for(let j=0;j<n;j++) {
    const east=i*10+x0-25520, south=j*10+z0-119820;
    h[i+j*n]=base+(dry?-.017*east-.005*south:-.01*east+.003*south);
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
  const y=h[q], outside=h[q+105*9];
  terracePads(25,119,h,cover,missing,[pad]);
  assert.equal(y,h[q]);
  assert.equal(outside,h[q+105*9]);
  const grid=Float32Array.from(h,v=>Math.round(v*10));
  return {y:grid[q]*.1+.4,grid};
}

const height=(x,z,h=0)=>.1+h-.01*(world(x,z)[0]-25520);
const doorSites=[
  [8.8,-34.8,0,-1,0],
  [43.5,-30.2,1,0,0],
  [43.5,-6.25,1,0,1.8],
  [36,35.2,0,1,0],
];
const landing=(x,z,h=0)=>[x,z,height(x,z,h)];
const rails=[-17,-12.75,.55,12.35,24.25];
// Check the low edge of the fan and the deep curtain-wall mullions.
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
  for(const [x,z,dx,dz,h] of doorSites) {
    for(const side of [-1.13,0,1.13]) {
      const a=x-dz*side,b=z+dx*side;
      const u=a+dx*1.33,v=b+dz*1.33;
      const p=world(u,v), at=new Vector3(p[0],0,p[1]);
      settleArrival(coll,at,floor);
      assert.ok(Math.hypot(at.x-p[0],at.z-p[1])<.01 && canLeave(coll,at,floor),'departure '+[x,z]);
      const [wx,wz]=world(a,b);
      assert.ok(coll.push({x:wx,z:wz},.35,y+height(a,b,h)+.5),'missing vestibule '+[a,b]);
      citizen(u,v);
      for(const low of [true,false]) {
        probe(u,v,low);
        const d=ray(u,height(u,v,h)+1.67,v,-dx,0,-dz,low);
        assert.ok(d>.89 && d<1.16,'door mismatch '+[x,z,side,d]);
      }
    }
    for(const run of [false,true]) {
      const front=landing(x+1.11*dx,z+1.11*dz,h);
      const street=[x+dx*12.4,z+dz*12.4,null];
      walk(street,front,run,run?20:30);
      walk(front,street,run,run?20:30);
    }
  }

  for(const pitch of [.4,.65,.8]) {
    for(const x of [-27,-25,-23,-20,-16]) {
      overhang(x,-37,0,-1,pitch);
      overhang(x,-37,1,0,pitch);
    }
    for(const z of [-8,4,12]) overhang(44.5,z,-1,0,pitch);
  }
  for(const [x,z] of [[-47,-26.1],[-48.1,-11.45],[1.85,-35.37],[15.7,-35.37]]) {
    const [u,v]=world(x,z);
    assert.ok(coll.push({x:u,z:v},.35,y+height(x,z)+.18),'bench '+[x,z]);
  }
  for(const z of [-46.95,-46.5,-46.05]) {
    const p=world(8.8,z);
    assert.ok(Math.abs(floor(...p)-y-height(8.8,z)-(z+45.9)/12)<.003,'north bevel '+z);
    citizen(8.8,z);
    for(const low of [true,false]) probe(8.8,z,low);
  }
  // Each flight and rail at both detail ranges. Ground-level visitors
  // can reach the first door without climbing the steps.
  for(const z of [-14.8,-6.25,5.8,18.3]) {
    for (let k=0; k<12; k++) {
      const x=50.16-.38*(k+.5), p=world(x,z);
      assert.ok(Math.abs(floor(...p)-y-height(x,z,.15*(k+1)))<.002,'riser '+[k,x,z]);
      citizen(x,z);
      for(const low of [true,false]) probe(x,z,low);
    }
    for (const run of [false,true]) {
      const a=landing(51.09,z), b=landing(44.88,z,1.8);
      walk(a,b,run,20);
      walk(b,a,run,20);
    }
  }
  for(const z of rails)for(const k of [1,5,10]) {
    const x=50.16-.38*(k+.5),p=world(x,z);
    assert.ok(coll.push({x:p[0],z:p[1]},.35,floor(...p)+.5),'rail '+[x,z]);
  }
  for(const z of [-34,-19,-4,3.2]) {
    const toe=-40.7-(z+38.8)*5.7/44.8;
    for(const u of [.1,2,4,6.8]) {
      const x=toe+u, p=world(x,z);
      assert.ok(Math.abs(floor(...p)-y-height(x,z,.258*u))<.003);
      citizen(x,z);
      for(const low of [true,false])probe(x,z,low);
    }
    for(const run of [false,true]) {
      const a=[-53,z,null],b=landing(toe+6.66,z,.258*6.66);
      walk(a,b,run,20);
      walk(b,a,run,20);
    }
    const [x,v]=world(toe+7.5,z);
    assert.ok(coll.push({x,z:v},.3,floor(x,v)+.5),'plaza cross-rail');
  }
  for (const [p,q] of [
    [[8.8,-54,null],landing(8.8,-36.2)],
    [landing(-22.5,-45.5),landing(8.8,-36.2)],
    [landing(24.2,-45.7),landing(8.8,-36.2)],
    [landing(-25,-37),landing(47,-37)],
    [landing(47,-37),landing(47,-19)],
    [landing(47,-19),landing(51.25,-17.47)],
    [landing(51.25,-17.47),landing(51.25,24.91)],
    [landing(51.25,24.91),landing(47,25.71)],
    [landing(47,25.71),landing(47,40.31)],
    [landing(47,40.31),landing(24,40.31)],
    [landing(44.85,-15.88,1.8),landing(44.85,23.58,1.8)],
  ]) {
    walk(p,q,true,20);
    walk(q,p,false,24);
  }
  assert.ok(stats.peak<.19 && stats.gap<.036 && stats.clear>2.95,JSON.stringify(stats));
  console.log(id,dry?'fallback':'detailed',y.toFixed(2),JSON.stringify(stats));
}
lm.dispose();
const cameras=doorSites.map(([x,z,u,v,h])=>[x+.39*u,z+.39*v,u,v,height(x,z,h)]);
await checkCameras({[id]:{doors:cameras,distance:.86}});
