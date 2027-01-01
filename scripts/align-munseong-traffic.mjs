#!/usr/bin/env node
// After snap-map-roads.mjs. Restore verified missing approaches
// on Munseong-ro and Jangseungbaegi-ro. Leave the near meshes intact.
// Widths are traffic envelopes. Paired roads share some of their pavement.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { decodeChunk } from '../src/chunk-decode.js';
import { roadSig, busLaneRoads } from './lib/map-road-data.mjs';
import { paintKey } from '../public/traffic-ext/paint-key.js';

const root = new URL('../public/', import.meta.url);
const files = ['chunks/manifest','data/road-lanes','data/speed-limits','data/bus-lane-roads']
  .map(name => new URL(name+'.json',root));
const raw = files.map(path => readFileSync(path,'utf8'));
const [map,lanes,speed,bus] = raw.map(s => JSON.parse(s));
const roads = map.mapRoads;
// Batches are append-only. Existing one-way roads keep their indices.
// A road in each added chain must follow a continuous directed sequence
// of roads in the shipped chunks. A fresh export needs a new review.
const initial = roads.length, oldSig = roadSig(roads);
assert.equal(map.worldId,'seoul-world');
assert.equal(map.mapOW.length,initial);
for (const j of [lanes,speed,bus]) {
  assert.equal(j.sig,oldSig,'Rebuild stale metadata before aligning traffic');
  assert.equal(j.v.length,initial*(j===lanes ? 2 : 1));
  if (j!==lanes) assert.equal(j.n,initial);
}
assert.equal(speed.s.length,initial);
const schools = JSON.parse(readFileSync(new URL('data/school-zones.json',root)));
const expect = (i,w,p,dir='1') => {
  assert.deepEqual(roads[i],[2,14,...p],'Review changed road '+i);
  assert.equal(map.mapOW[i],dir,'Review direction '+i);
  assert.equal(map.mapW[i],w,'Review width '+i);
};

const check = (i,w,...p) => expect(i,w,p);

// Apply build-speed-limits.mjs's 10 m school-zone fallback to class 2.
// 'e' records an estimate. New roads have no OSM lane-count match.
function estimate(p) {
  let n=0, school=0;
  for (let i=0; i+3<p.length; i+=2) {
    const a=p[i], b=p[i+1], dx=p[i+2]-a, dz=p[i+3]-b, len=Math.hypot(dx,dz);
    if (len<1) continue;
    for (let s=Math.min(5,len/2); s<len; s+=10) {
      const x=a+dx*s/len, z=b+dz*s/len;
      n++;
      if (schools.some(([X,Z,u,v,h,k]) =>
        Math.abs((x-X)*u+(z-Z)*v)<=h && Math.abs((z-Z)*u-(x-X)*v)<=k)) school++;
    }
  }
  return n && school*2>=n ? '3' : '5';
}

// Check the interior knots in both directions. Also reject a reversed
// route or a repeated section, even when the same endpoints are present.
function follows(a,b) {
  let last=0;
  for (let i=0; i<a.length; i+=2) {
    let best=Infinity, station=0;
    for (let j=0; j+3<b.length; j+=2) {
      const x=a[i]-b[j], z=a[i+1]-b[j+1], dx=b[j+2]-b[j], dz=b[j+3]-b[j+1];
      const t=Math.max(0,Math.min(1,(x*dx+z*dz)/(dx*dx+dz*dz)));
      const d=Math.hypot(x-t*dx,z-t*dz);
      if (d<best) { best=d; station=j/2+t; }
    }
    if (best>1.5 || station<last) return false;
    last=station;
  }
  return true;
}
// The four shared ribbon endpoints have exactly the same Z = 5884.5.
// Use 5884 for the common metre-grid node. Rounding to 5885 would put
// both ends of the short road within one signal's 28 m search radius.
// Then a northbound car sees a second stop 26 m before the HD stop.
function roundJunction(ribbons,pending) {
  for (const [i,k,key] of [[10585,5,356875384],[10587,3,2788399935],[10588,3,3647604333]]) {
    const p=ribbons.get(key).pts, j=k===5 ? p.length-1 : 1, r=roads[i];
    assert.equal(p[j],5884.5);
    assert.equal(Math.round(p[j-1]),-3334);
    assert.equal(r[k-1],-3334);
    assert.equal(r[k],pending ? 5885 : 5884);
    if (pending) r[k]=5884;
  }
}

function restore({before,after,tiles,edits,add,snap}) {
  const base=Number(before.split(':')[1]), pending=roads.length===base;
  assert.ok(pending || roads.length>=base+add.length,'Incomplete approach after '+before);
  if (pending) assert.equal(roadSig(roads),before,'Review the input map before adding traffic');
  const ribbons=new Map();
  for (const [tx,tz,...keys] of tiles) {
    const chunk=decodeChunk(readFileSync(new URL('chunks/'+map.chunks[tx+','+tz].file,root)));
    const byKey=new Map(chunk.roads.map(r=>[paintKey(r.c,r.w,r.flags,r.pts),r]));
    for (const key of keys) {
      const r=byKey.get(key);
      assert.ok(r && (r.c===2 || r.c===1) && (r.flags===2 || r.flags===0),'Review changed pavement '+key);
      ribbons.set(key,r);
    }
  }
  snap?.(ribbons,pending);
  for (const [id,w,p,prior,original=p] of edits) {
    if (pending) {
      check(id,prior,...original);
      roads[id]=[2,14,...p];
      map.mapW[id]=w;
    }
    check(id,w,...p);
  }
  for (const [i,[source,w,...p]] of add.entries()) {
    const path=[], flags=ribbons.get(source[0]).flags;
    const dir=flags===2 ? '1' : '0';
    for (const key of source) {
      const {pts:q,flags:f,c}=ribbons.get(key);
      assert.equal(c,2,'Unexpected road class '+key);
      assert.equal(f,flags,'Mixed route '+key);
      assert.ok(q && (!path.length || Math.hypot(q[0]-path.at(-2),q[1]-path.at(-1))<.25),
        'Disconnected pavement '+key);
      path.push(...q.slice(path.length ? 2 : 0));
    }
    assert.ok(follows(p,path) && follows(path,p),'Review simplified path '+(base+i));
    if (pending) {
      const near=(a,b,c,d)=>Math.hypot(a-c,b-d)<3;
      const match=(r,x,z,X,Z)=>near(r[2],r[3],x,z) && near(r.at(-2),r.at(-1),X,Z);
      assert.ok(!roads.some(r=>
        near(r[2],r[3],p[0],p[1]) && near(r[4],r[5],p[2],p[3]) ||
        match(r,p[0],p[1],p.at(-2),p.at(-1)) ||
        dir==='0' && match(r,p.at(-2),p.at(-1),p[0],p[1])),
        'Review duplicate route '+(base+i));
      if (w!=null) map.mapW[roads.length]=w;
      map.mapOW+=dir;
      roads.push([2,14,...p]);
      lanes.v+='00';
      speed.v+=estimate(p);
      speed.s+='e';
    }
    expect(base+i,w,p,dir);
  }
  if (pending) assert.equal(roadSig(roads),after);
}

// The regular sparse signature can miss a changed endpoint or a width.
// Recheck the preceding Banpo and Seoul Arts Center corrections and the
// Munseong-ro approach before carrying per-index data into a longer map.
// The last field is forward/backward lane counts, speed code, speed source,
// bus-lane kind, in that order. Never copy these over a new OSM match.
const pending=initial===14557;
if (initial<=14568) {
  // The Umyeon surface fit runs after both append-only restorations.
  const fit = initial === 14568 && oldSig !== '18m9uz9:14568';
  for (const [i,key,values] of [
    [11794,1248931976,'406o0'], [11795,71148470,'406o0'], [11815,1609013779,'404e0'],
    [12011,3974194973,'005e0'], [12012,486945452,'006o0'], [12013,2541596343,'005e0'],
    [12015,fit ? 2761271901 : 473435039,'006o0'], [12017,fit ? 381110690 : 1136700090,'006o0'], [12019,4131921848,'005e0'],
    [10585,initial<14568 ? 3871615385 : 3703839195,'105e0'],
    [10587,initial<14568 ? 1678807865 : 3405593867,'005e0'],
    [10588,initial<14568 ? 2518204382 : 2750257008,'005e1'],
    [10662,2015677539,'005e0'],
    [12020,3614883002,'005e0'], [10895,pending ? 1257528291 : 3250651063,'005e0'],
  ]) {
    const [c,w,...pts] = roads[i];
    assert.equal(paintKey(c,map.mapW[i]??w,+map.mapOW[i],pts),key,'Review road '+i);
    assert.equal(lanes.v.slice(2*i,2*i+2)+speed.v[i]+speed.s[i]+bus.v[i],values,'Review metadata '+i);
  }
}

// Munseong-ro. The integer centre lines were 3.1 m apart, below the
// 4 m pairing threshold. Keep the node and move the westbound anchor.
check(9392,9,-5934,9912,-6074,9933);
check(9393,9,-5931,9917,-5675,9876);
check(10888,9,-5535,9848,-5667,9870);
check(10889,9,-5675,9876,-5664,9874);
check(10894,7.6,-5432,9837,-5323,9819);
check(10897,8.7,-5523,9847,-5535,9848);
check(10898,undefined,-5521,9850,-5523,9847);
restore({
  before:'1qxq8h3:14557', after:'j0qq9h:14561',
  tiles:[
    [-12,19,1336936468,2979103663,952757524,3865095537,187263269,3229269284,2670964380],
    [-11,19,1273766609,4278639163],
  ],
  edits:[
    [10895,7.5,[-5433,9832,-5523,9847],8.5,[-5432,9834,-5523,9847]],
    [10896,11,[-5544,9794,-5535,9848]],
    [10899,11,[-5534,9853,-5520,9898]],
  ],
  add:[
    [[952757524],9,-5664,9874,-5534,9853],
    [[3229269284],8.5,-5534,9853,-5521,9850],
    [[1273766609],8.3,-5521,9850,-5433,9837],
    // Keep the short bend on the through road. A separate node would
    // attach a second stop to one signal and split the kerb probe.
    [[1336936468],7.8,-5667,9870,-5676,9872,-5934,9912],
  ],
});

// Jangseungbaegi-ro. The two painted sectors follow two HD links per
// direction. Fit the traffic width inside the shared pavement at the
// tapers. Avoid splitting the northbound path at the side street.
expect(10662,undefined,[-3396,6763,-3406,6804],'0');
check(10604,undefined,-3330,6052,-3330,5998);
restore({
  before:'j0qq9h:14561', after:'18m9uz9:14568', snap:roundJunction,
  tiles:[
    [-7,13,132684405,1559040922,3067024048,1712677982,2856648419],
    [-7,12,1584410327,3026765541,3898871425,2657048912,1910096454,3514640428,2102404631,3294800741,2388499128],
    [-7,11,669902167,2849430890,4079612172,2788399935,356875384,3647604333],
  ],
  edits:[
    [10599,7.5,[-3340,6268,-3341,6358]],
    [10600,7.5,[-3341,6358,-3345,6448,-3348,6473]],
    [10601,6.9,[-3348,6473,-3358,6547,-3391,6718]],
    [10602,7,[-3339,6153,-3340,6268]],
    [10603,7,[-3332,6197,-3330,6052]],
    [10605,7.5,[-3334,5912,-3336,5917,-3337,5937,-3339,6064]],
    [10661,6.4,[-3396,6763,-3393,6760,-3390,6754,-3383,6716]],
    [10663,6.4,[-3383,6716,-3361,6615]],
  ],
  add:[
    [[1712677982,2856648419,1584410327],7,-3361,6615,-3348,6539,-3344,6507,-3339,6448],
    [[3026765541],7.5,-3339,6448,-3335,6367,-3333,6271],
    [[2657048912],7,-3333,6271,-3332,6197],
    [[3294800741],6.5,-3339,6064,-3339,6153],
    [[669902167],8,-3330,5998,-3330,5967,-3330,5939,-3330,5921,-3331,5916,-3334,5912],
    [[1559040922],7,-3391,6718,-3399,6754,-3397,6760,-3396,6763],
    // The 27.5 m two-way continuation of 10587 is missing as well.
    // Without it northbound vehicles can only turn right or turn back.
    [[4079612172],undefined,-3334,5912,-3334,5884],
  ],
});

if (process.argv.includes('--check')) {
  assert.equal(roads.length,initial,'Run node scripts/align-munseong-traffic.mjs');
} else if (roads.length!==initial) {
  const bytes=readFileSync(new URL('../data/roads/seoul-bus-lanes-oa22396.bin',root));
  Object.assign(bus,busLaneRoads(roads,bytes,map.mapOW,map.mapW));
  speed.n=roads.length;
  speed.sig=lanes.sig=bus.sig;
  files.forEach((p,i)=>assert.equal(readFileSync(p,'utf8'),raw[i],'Input changed during alignment'));
  [map,lanes,speed,bus].forEach((j,i)=>writeFileSync(files[i],JSON.stringify(j)+(raw[i].endsWith('\n')?'\n':'')));
}
console.log('Seoul through paths',roads.length-initial,'added',lanes.sig);
