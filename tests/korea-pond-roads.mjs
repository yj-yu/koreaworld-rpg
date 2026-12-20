// A 40 m water pixel near the south coast used to drag this embankment
// down to the sea, sometimes to different heights on opposite DEM owners.
import assert from 'node:assert/strict';
import {regionalChunk} from '../scripts/lib/paint-regions.mjs';
import {workerFor} from '../scripts/lib/regional-worker.mjs';

const samples=[[148970,289190],[149000,289230],[148995,289225],[149010,289240]];
let previous,count=0,clearance=Infinity,low=Infinity,high=-Infinity;
for(const tx of [298,297]) {
  const {run,groundAt}=await workerFor(await regionalChunk(tx,578));
  const h=samples.map(([x,z])=>groundAt(x,z));
  if(previous)assert.deepEqual(h,previous,'both approaches must use the same shore');
  previous=h;
  assert.ok(h.every(y=>y>90&&y<120),'inland water must stay above the sea');
  assert.ok(h[1]>h[0]&&h[1]-h[0]<9,'preserve the bank');
  run(null,false,({pos:p,idx},ranges,ht,done,end)=>{
    if(!done)return;
    const inRoad=new Uint8Array(p.length/3);
    for(let a=0;a<ranges.length;a+=3)inRoad.fill(1,ranges[a],ranges[a+1]);
    inRoad.fill(1,end);
    for(let m=0;m<idx.length;m+=3) {
      const i=idx[m],j=idx[m+1],k=idx[m+2];
      if(!inRoad[i]||!inRoad[j]||!inRoad[k])continue;
      for(let s=0;s<=8;s++)for(let t=0;t<=8-s;t++) {
        const at=c=>((8-s-t)*p[i*3+c]+s*p[j*3+c]+t*p[k*3+c])/8;
        const x=at(0),y=at(1),z=at(2);
        if(Math.hypot(x-149000,z-289225)>30)continue;
        count++;
        low=Math.min(low,y);
        high=Math.max(high,y);
        clearance=Math.min(clearance,y-ht(x,z));
      }
    }
  });
}
assert.ok(count>1000,'missing embankment faces');
assert.ok(clearance>.02,'road buried in the bank');
assert.ok(low>90&&high-low<5,'embankment dropped to sea level');
console.log('[PASS] Inland reservoir, '+count+' road surface samples, '+clearance.toFixed(3)+' m minimum above ground');

// A stream reaches the tile edge at an angle. Its two bank estimates
// differ at the same grid point. Check the strip up to both sides.
const stream=await workerFor(await regionalChunk(-57,545));
let cuts=0;
stream.run(null,false,({pos:p},ranges,ht,done,end)=>{
  if(!done)return;
  for(let i=end*3;i<p.length;i+=3) {
    const x=p[i],z=p[i+2];
    if(x!==-28000 || z<272579 || z>272580)continue;
    const high=Math.max(ht(x,z),ht(x-.00001,z));
    assert.ok(p[i+1]>high+.02,'paving clipped below the opposite bank');
    cuts++;
  }
});
assert.ok(cuts>=2,'missing stream bank cuts');
