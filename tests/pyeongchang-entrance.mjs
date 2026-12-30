// One station on two opposite cross slopes. Test the public walk driver,
// live steps, city pedestrians, camera and the packed low/high ranges.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { WORLD_STATIC } from '../scripts/lib/world-static.mjs';
import { approach } from './lib/landmark-walk.mjs';
import { checkCameras } from './lib/door-camera.mjs';

const id='station-branch-pyeongchang';
const box=[128010,390,14,12];
const [live,overview]=[
[
  5604,5582,5558,5533,5511,5495,5484,5477,5475,5474,5466,5467,5472,5465,
  5630,5604,5581,5559,5533,5515,5504,5496,5495,5493,5487,5485,5486,5478,
  5648,5628,5605,5582,5559,5538,5523,5516,5515,5515,5509,5504,5499,5487,
  5663,5651,5630,5603,5583,5563,5545,5536,5534,5533,5527,5521,5513,5496,
  5683,5671,5653,5629,5604,5585,5571,5559,5551,5546,5539,5534,5526,5509,
  5698,5685,5670,5652,5624,5605,5595,5581,5568,5558,5552,5545,5535,5522,
  5712,5700,5686,5670,5645,5624,5610,5598,5586,5574,5567,5555,5542,5534,
  5732,5720,5703,5685,5664,5639,5618,5608,5602,5593,5582,5568,5556,5548,
  5745,5732,5714,5693,5674,5650,5628,5620,5617,5609,5596,5584,5574,5561,
  5748,5735,5719,5700,5679,5659,5642,5635,5630,5621,5608,5599,5593,5576,
  5749,5735,5722,5706,5685,5668,5656,5648,5643,5635,5621,5612,5606,5590,
  5740,5733,5723,5708,5694,5680,5668,5661,5655,5648,5642,5632,5618,5601,
],
[
  5673,5683,5693,5703,5714,5724,5734,5744,5754,5765,5775,5785,5795,5806,
  5681,5691,5701,5711,5721,5732,5742,5752,5762,5773,5783,5793,5803,5813,
  5688,5699,5709,5719,5729,5739,5750,5760,5770,5780,5791,5801,5811,5821,
  5696,5706,5717,5727,5737,5747,5758,5768,5778,5788,5798,5809,5819,5829,
  5704,5714,5725,5735,5745,5755,5765,5776,5786,5796,5806,5816,5827,5837,
  5712,5722,5732,5743,5753,5763,5773,5783,5794,5804,5814,5824,5834,5845,
  5720,5730,5740,5750,5761,5771,5781,5791,5801,5812,5822,5832,5842,5853,
  5728,5738,5748,5758,5768,5779,5789,5799,5809,5820,5830,5840,5850,5860,
  5735,5746,5756,5766,5776,5787,5797,5807,5817,5827,5838,5848,5858,5868,
  5743,5754,5764,5774,5784,5794,5805,5815,5825,5835,5845,5856,5866,5876,
  5751,5761,5772,5782,5792,5802,5812,5823,5833,5843,5853,5863,5874,5884,
  5759,5769,5779,5790,5800,5810,5820,5830,5841,5851,5861,5871,5881,5892,
]
];
const {site,e,lm,load,walk,world,ray,heightAt,coll,probe,citizen,floor}=await approach(id,...box);
assert.ok(site.walkSlope && site.plat.length>=6 && site.yOff===0);
assert.ok(Math.abs(e.ry-3.08)<.0001);
const [doorX,doorZ]=world(13,14);
assert.ok(Math.hypot(doorX-e.x-site.groundOffset[0],doorZ-e.z-site.groundOffset[1])<.001);
assert.ok(Math.abs(WORLD_STATIC.landmarkDemY[id]-579.05)<.02);
function trip(a,b){
  for(const run of [false,true])for(const fps of [20,30,60]){
    walk(a,b,run,fps);
    walk(b,a,run,fps);
  }
}
const pos=(u,v)=>{
  const [x,z]=world(u,v);
  return {x,z,y:floor(x,z)};
};
const sight=sign=>sign<0?4.24:21.76;
let rails=0;
for(const grid of [overview,live,overview]){
  const stats=load(grid,grid===live?557.54405:579.04594);
  // Approach the leaves from the near side of the road. Stay on the
  // landing at the threshold, then cross the same treads when leaving.
  for(const x of [11.11,11.66,12.18,13,13.82,14.34,14.89]){
    trip([x,53.1,null],[x,14.59,.37]);
    for(let i=0;i<62;i++){
      const v=14.6+i*.223;
      citizen(x,v);
      for(const low of [false,true])probe(x,v,low);
    }
    const p=pos(x,14.16);
    assert.ok(coll.push(p,.35,p.y+.5),'open facade '+x);
  }
  // Footpaths cross the plaza and both flanks of the forecourt.
  for(const x of [7.16,18.84])trip([x,41.57,null],[x,17.83]);
  trip([1.25,23.1],[26.33,23.1]);
  trip([21.2,31.84],[64.7,31.84]);
  for(const s of [-1,1]){
    const u=sight(s),p=pos(u,16.46);
    assert.ok(coll.push(p,.35,p.y+.5));
    for(const d of [-.94,.94]){
      const q=pos(u+d,16.46);
      assert.ok(!coll.push(q,.35,q.y+.5));
    }
  }
  // The far index range must retain real supports under both shelters.
  for(const x of [4.24,21.76]){
    for(const low of [false,true])assert.ok(ray(x-.137,2.1,17.1,0,0,-1,low)<.82);
  }
  for(const b of site.coll){
    if(!Array.isArray(b) || b[2]<19 || b[1]-b[0]>.29)continue;
    const x=(b[0]+b[1])/2,z=(b[2]+b[3])/2,p=pos(x,z);
    assert.ok(coll.push(p,.35,p.y+.5));
    for(const low of [false,true])assert.ok(ray(x,b[4]-1.05,z+.6,0,0,-1,low)<.62);
    for(const d of [-1,1]){
      const q=pos(x+d,z);
      assert.ok(!coll.push(q,.35,q.y+.5));
    }
  }
  const meet=pos(13,24);
  assert.ok(!coll.push(meet,.35,meet.y+.5));
  for(let x=21.86;x<67.25;x+=.55){
    const p=pos(x,31.84);
    assert.ok(!coll.push(p,.35,p.y+.5));
    for(const low of [false,true])assert.ok(ray(x,p.y-e.y+.2,31.84,0,1,0,low)>2.4);
  }
  // The main line crosses a 16 km tile edge nearby. Probe the actual
  // regional rail centre lines on both sides of that edge, leaving a
  // free strip for trains on either side of the northernmost track.
  const seen=new Set();
  for(const tx of [7,8]){
    const {t}=JSON.parse(readFileSync('public/korea/rw_'+tx+'_0.json'));
    for(const [cls,data] of t){
      if(cls)continue;
      let x=0,z=0;
      for(let i=0;i<data.length;i+=3){
        x+=data[i];z+=data[i+1];
        const dx=x*.1-e.x,dz=z*.1-e.z,c=Math.cos(e.ry),s=Math.sin(e.ry);
        const u=dx*c-dz*s,v=dx*s+dz*c;
        if(u< -34 || u>72.2 || v< -60 || v> -21)continue;
        assert.ok(v< -26.5,'track reaches facade '+[u,v]);
        const q=pos(u,v+3.2);
        assert.ok(!coll.push(q,1.62,q.y+1.6));
        for(const low of [false,true])assert.equal(ray(u,q.y-e.y+.85,v+3.2,0,1,0,low),Infinity);
        seen.add(tx);
        rails++;
      }
    }
  }
  assert.equal(seen.size,2);
  assert.ok(stats.clear>2.31 && stats.gap<.023,JSON.stringify(stats));
  console.log(id,grid===live?'terrain':'overview',stats);
}
lm.dispose();
await checkCameras({
  [id]:{
    doors:[-1.48,0,1.48].map(x=>[13+x,14.12,0,1,.37]),
    posts:[[4.24,16.46,0,1,0],[21.76,16.46,0,1,0]]
  }
});
console.log('[PASS] Pyeongchang rail samples',rails);
