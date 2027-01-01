// node tests/pohang-station.mjs [detailed.json offline.json]
// Ask the walking controller and the shipped camera for both detail ranges.
// The two optional captures replace synthetic 10 m meshes during local QA.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector3} from 'three';
import {checkPlatforms} from './lib/pohang-bridge.mjs';
import {approach} from './lib/landmark-walk.mjs';
import {checkCameras} from './lib/door-camera.mjs';
import {settleArrival,canLeave} from '../src/arrival.js';
import {terracePads} from '../src/korea-stream.js';
import {sha256Hex,verifyGlbBuffer,parseGlbBuffer} from '../scripts/lib/glb-watermark.mjs';
import {createRailCore} from '../public/journey/rail-core.js';
import {RAIL_DATA} from '../public/journey/rail-data.js';
import {bridge,forecourtPads,hall,id,Q} from '../scripts/lib/pohang/station-access.mjs';

const json=path=>JSON.parse(readFileSync(path,'utf8'));
const reg=json('data/asset-watermark-registry.json').assets.find(e=>e.path==='models/heroes/'+id+'.glb');
const raw=readFileSync('public/'+reg.path);
assert.equal(reg.sha256,sha256Hex(raw));
assert.ok(verifyGlbBuffer(raw,{blind:true}).passed);
assert.ok(raw.length<=175268+500000&&reg.tris<=5230+6000);
const {json:model}=parseGlbBuffer(raw);
assert.equal(model.nodes.length,1);
assert.equal(model.meshes[0].primitives.length,1);
const {detailWithin,standardCount,everyDevice}=model.nodes[0].extras;
assert.ok(everyDevice&&detailWithin>=214&&standardCount/3<=4640&&standardCount<reg.tris*3);
const mat=model.materials[0];
assert.ok(mat.emissiveTexture&&mat.pbrMetallicRoughness.metallicRoughnessTexture);
const [tx,tz]=[208,165],n=105,x0=tx*1000-20,z0=tz*1000-20;
const app=await approach(id,x0,z0,n,n);
const {world,coll,load,walk,probe,citizen,ray,floor,lm,e}=app;
const pads=json('public/data/korea-atlas.json').cfg.pads.filter(p=>p[0]===tx&&p[1]===tz);
assert.deepEqual(pads,forecourtPads());
const files=process.argv.slice(2);

function graded(dry){
  const heights=new Float32Array(n*n),cover=new Uint8Array(n*n),missing=new Uint8Array(n*n).fill(+dry);
  const base=dry?53.4:30.9;
  for(let i=0;i<n;i++)for(let j=0;j<n;j++) {
    const east=i*10+x0-208580, south=j*10+z0-165840;
    heights[i+j*n]=base+(dry?-.013*east:.14*east+.064*south);
  }
  const path=files[+dry];
  if(path){
    const capture=json(path);
    assert.equal(capture.id,id);
    for(const [x,z,y,c] of capture.points){
      const i=(x-x0)/10,j=(z-z0)/10;
      if(i<0||i>=n||j<0||j>=n)continue;
      heights[i+j*n]=y;cover[i+j*n]=c;
    }
  }
  const q=pads[0][2],before=heights[q];
  terracePads(tx,tz,heights,cover,missing,pads);
  assert.equal(before,heights[q]);
  return {y:before+3.9,grid:Float32Array.from(heights,h=>Math.round(h*10))};
}

// Surveyed roof orientation and the known front corner. The door frame
// must agree with the original body after quantization and packing.
const len=Math.hypot(112,238),dx=-112/len,dz=238/len;
const F=(x,v=0)=>[-8.66631403+dx*x-dz*v,-39.69935306+dz*x+dx*v];
const at=(p,y=hall.floor)=>[...p,y];
const gates=[14.4,27,39.6];
const posts=[...hall.posts.map(x=>F(x,4.85)),...hall.highRows.flatMap(v=>hall.high.map(x=>F(x,v)))];
const {origin}=json('public/chunks/manifest.json');
const xy=(lat,lon)=>[(lon-origin.lon)*origin.kx,(origin.lat-lat)*origin.kz];
const journey=createRailCore(RAIL_DATA,xy,{}),station=name=>journey.stations.find(s=>s.name===name);
const pohang=station('포항'),seoul=station('서울역');
assert.ok(pohang.lines.some(l=>l.id==='ktx-donghae'));
const portal=world(...F(gates[0],2.35));
assert.equal(journey.trip(seoul.x,seoul.z,...portal).to,'포항');
assert.equal(journey.trip(...portal,seoul.x,seoul.z).from,'포항');
assert.ok(journey.stamp(...portal,3).stamped.some(s=>s.name==='포항'));
assert.ok(!journey.stamp(pohang.x,pohang.z,4).stamped.length);

for(const dry of [true,false]){
  const {y,grid}=graded(dry),stats=load(grid,y);
  checkPlatforms(app);
  const leave=(x,z)=>{
    const p=new Vector3(x,0,z);
    settleArrival(coll,p,floor);
    assert.ok(Math.hypot(p.x-x,p.z-z)<.01&&canLeave(coll,p,floor),'arrival '+[x,z]);
  };
  leave(...portal);
  leave(pohang.x,pohang.z);
  for(const point of [...posts,...bridge.posts.flatMap(u=>[-3.4,3.4].map(v=>Q(u,v)))]){
    const [x,z]=world(...point);
    assert.ok(coll.push({x,z},.35,floor(x,z)+.5),'missing post '+point);
  }
  for(const run of [false,true]){
    const trip=(a,b)=>{walk(a,b,run,run?20:30);walk(b,a,run,run?20:30);};
    for(const x of gates){
      trip(at(F(x,x===gates[0]?18:12),null),at(F(x,2.04)));
      for(const a of [x-1.16,x,x+1.16]){
        citizen(...F(a,2.06));
        for(const low of [true,false]){
          for(const v of [2.04,3.19,4.86,7.7,8.32])probe(...F(a,v),low);
          const [u,w]=F(a,2.2);
          const gap=ray(u,hall.floor+1.66,w,dz,0,-dx,low);
          assert.ok(gap>.58&&gap<.87,'missing door '+[x,a,gap]);
        }
      }
    }
    trip(at(F(3,3.1)),at(F(48,3.1)));
    for(const x of [12.1,14.4,16.7]){
      trip(at(F(x,17),null),at(F(x,6.2)));
      for(const v of [8.39,8.41,11.4,14.8]){
        citizen(...F(x,v));
        for(const low of [true,false])probe(...F(x,v),low);
      }
    }
    trip(at(F(4,6.21)),at(F(47,6.21)));
    trip(at(Q(23.15,-6.7),null),at(Q(23.15,9),null));
  }
  assert.ok(stats.gap<.041&&stats.clear>2.67,JSON.stringify(stats));
  console.log(id,dry?'fallback':'detailed',y.toFixed(2),JSON.stringify(stats));
}
lm.dispose();

const camera=(p,v)=>[...p,-dz*v,dx*v,hall.floor];
await checkCameras({[id]:{
  doors:gates.map(x=>camera(F(x,1.5),1)),posts:posts.map(p=>camera(p,1)),
  distance:1.25,open:{roof:[.75]},
}});
