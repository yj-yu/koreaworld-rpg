// The ground below the plaza is almost 5 m below the centre of the museum.
// Keep the four entrances and glazed passage open with either terrain layer.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { offlineGround } from './lib/offline-ground.mjs';
import { approach } from './lib/landmark-walk.mjs';

const id='iksan-jewelry-museum';
const {site,lm,load,walk,probe,ray,citizen}=await approach(id,10920,174780,10,12);
const source=JSON.parse(readFileSync('scripts/patches/honam-overrides.json'))[id].meta;
for(const k of ['coll','plat','ry','yOff','groundOffset','walkSlope','viewColl','viewWalls'])
  assert.deepEqual(site[k],source[k],'Rebuild '+k+' from the Honam patch');
const detailed=[
    415,412,412,416,424,435,444,456,467,474,
    410,410,413,422,433,444,453,466,476,483,
    409,410,414,427,440,453,465,478,489,495,
    409,413,420,433,449,465,478,491,502,508,
    414,420,429,442,458,475,490,502,512,519,
    424,432,441,454,468,483,501,513,520,526,
    432,443,454,467,480,494,510,520,526,532,
    438,450,463,476,489,503,516,524,531,537,
    439,451,464,478,491,504,517,525,531,538,
    436,447,461,477,491,504,517,525,531,538,
    428,439,454,473,488,502,515,524,530,538,
    415,427,443,462,480,497,509,518,526,537
  ];
const offline=await offlineGround(10920,174780,10,12);
const doors=[-25.625,-23.875,-22.125,-20.375].flatMap(x=>[x-.307,x,x+.307]);
const sides=[-32.36,-30.93,-29.41,-26.62,-22.21,-15.4];
const bridge=[-27.8,-24.7,-21.65,-18,-15.43];
for(const grid of [detailed,offline,detailed]) {
  const stats=load(grid,grid===offline?78.720046:51.935607);
  if(grid===detailed)for(const u of [-25.625,-23.875,-22.125,-20.375])
    for(const v of [35.49,36.75,38.8,39.3,40.1,41.3,42.5,43.7,44.1])citizen(u,v);
  for(const run of [false,true]) {
    const trip=(a,b)=>{walk(a,b,run);walk(b,a,run);};
    for(const x of doors)trip([x,49.3,null],[x,35.49,-3]);
    for(const x of sides)trip([x,49.3,null],[x,36.41,-3]);
    for(const z of bridge)trip([-39,z,null],[-18,z,null]);
    trip([-54,-22.6,null],[-54,36.5,null]);
    trip([-11.5,38.16,null],[35.6,38.16,null]);
  }
  for(const low of [false,true]) {
    for(const x of [-33.05,-23]) {
      const h=8-ray(x,8,40.317,0,-1,0,low);
      assert.ok(h>7.02 && h<7.17,'missing rail '+[x,h]);
    }
    for(const x of doors)for(const h of [.54,1.12,1.7,2.1]) {
      const z=48-ray(x,6.6+h,48,0,0,-1,low);
      assert.ok(z>=35.16 && z<35.37,'front obstacle '+[x,h,z]);
    }
    for(const x of [...doors,...sides])for(let i=0;i<79;i++)probe(x,35.471+i*.17287,low);
    for(const z of bridge)for(let i=0;i<98;i++)probe(-39+i*.22,z,low);
    for(let i=0;i<126;i++)probe(-54,-22.6+i*.474,low);
    for(let i=0;i<92;i++)probe(-8.13+i*.207,37.99,low);
  }
  console.log(id,grid===offline?'fallback':'detailed',stats);
  assert.ok(stats.clear>2.35 && stats.gap<.025);
}
lm.dispose();
