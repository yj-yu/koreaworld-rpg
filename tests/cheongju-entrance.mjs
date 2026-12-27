// Cheongju Culture Factory. Sweep the steps, the glass doors on each side,
// and diagonal paths from the plaza. The west end descends on the overview.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { offlineGround } from './lib/offline-ground.mjs';
import { approach } from './lib/landmark-walk.mjs';

const id='cheongju-culture-factory';
const {site,lm,load,walk,probe,ray,citizen}=await approach(id,45210,100970,5,4);
const source=JSON.parse(readFileSync('scripts/regional-landmarks/bespoke/'+id+'.json')).meta;
for(const k of ['coll','plat','groundOffset','walkSlope','viewColl','viewWalls'])assert.deepEqual(site[k],source[k]);
const detailed=[
    529,531,531,531,533,
    531,530,530,530,532,
    539,533,529,528,532,
    547,538,533,532,535
  ];
const offline=await offlineGround(45210,100970,5,4);
for(const grid of [detailed,offline,detailed]) {
  const stats=load(grid,grid===offline?71.541134:52.853499);
  if(grid===detailed)for(const u of [-9.1,-5.56,-2.07])
    for(const v of [16.975,17.16,17.3])citizen(u,v);
  for(const fps of [20,30])for(const run of [false,true]) {
    const trip=(a,b)=>{walk(a,b,run,fps);walk(b,a,run,fps);};
    const door=(x,u=x,z=19.83)=>trip([x,z,null],[u,16.96,u>=-9.61&&u<=-1.51 ? .47 : undefined]);
    for(let x=-1066;x<=-66;x+=5) door(x/100);
    for(const x of [-12.96,-10.609,-9.609,-9.1,-5.56,-1.511,2.22])door(x);
    for(const x of [-13.12,-11.85,-10.72,-4.5,.12,1.74])
      for(const u of [-9.58,-9.1,-6.95,-5.56,-3.1,-1.53])
        if(Math.abs(x-u)<=5)door(x,u,20.25);
    for(const z of [16.975,17.06,17.16,17.30,17.40,17.53,17.68,17.83,17.96,18.09])
      if(z<=17.25)trip([-10.66,z],[.51,z]);else trip([-12.96,z],[2.22,z]);
  }
  for(const low of [false,true]) {
    for(const x of [-9.1,-7.85,-6.62,-4.49,-3.17,-2.07]) {
      for(const h of [.58,1.12,1.7,2.08]) {
        const z=19.83-ray(x,.47-site.yOff+h,19.83,0,0,-1,low);
        assert.ok(z>=16.35 && z<16.86,'missing door '+[x,h,z]);
      }
      for(let i=0;i<22;i++) probe(x,16.96+i*.125,low);
    }
  }
  console.log(id,grid===offline?'fallback':'detailed',stats);
  assert.ok(stats.clear>2.3 && stats.gap<.045 && stats.peak<=.18);
}
lm.dispose();
