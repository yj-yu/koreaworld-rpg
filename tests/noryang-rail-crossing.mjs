// Noryang westbound and eastbound under the six Hangang railway tracks.
// Test both occupied surfaces. A car above a girder can pass a ceiling-only
// check, and a missing track can make a clearance-only check pass too.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { roadWorker, terrainY } from '../scripts/lib/seoul-road-worker.mjs';
import { HAN_RIVER } from '../scripts/lib/han-river.mjs';
import { bridgeSurfaceAt, bridgeCeilAt } from '../src/han-geo.js';
import { ChunkCollider, createDeckSampler } from '../src/streamer.js';
import { setFleetSpecs } from '../src/fleet/specs.js';

const data=path=>JSON.parse(readFileSync(new URL('../'+path,import.meta.url)));
const { length,width }=setFleetSpecs(data('public/data/world-static.json').fleetSpecs).sedan_c;
const { sections:{southWest:west}, southAndNorth:{x1,z1,ux,uz},step }=data('data/roads/approach-sections.json');
const build=await roadWorker(), coll=new ChunkCollider(), loaded=new Map();
for (const [tx,tz] of [[-6,10],[-6,11],[-5,11]]) {
  const key=tx+','+tz, {road,roadSegs}=build(tx,tz,true);
  coll.setRoad(key,road,roadSegs);
  loaded.set(key,{tx,tz,lod:'near',rs:roadSegs});
}
const deck=createDeckSampler(loaded,()=>loaded.size);
const world=(t,s)=>[x1+ux*s-uz*t,z1+uz*s+ux*t];
// NGII via V-World WFS, A2 A223AD000228 to 232, KOGL Type 1.
// Offsets in metres from station -820 to -540. Independent of the fitted
// mesh and its joins. Absolute game elevations are estimates.
const east=[
  [-3.69,-7.54,-11.46,-15.04,-18.59],
  [-3.85,-7.7,-11.66,-15.29,-18.88],
  [-4.61,-8.45,-12.42,-16.08,-19.67],
  [-5.9,-9.68,-13.65,-17.34,-20.93],
  [-7.72,-11.54,-15.5,-19.15,-22.73],
  [-10.28,-14.07,-17.94,-21.51,-25.16],
  [-13.06,-16.84,-20.73,-24.34,-27.9],
  [-15.82,-19.67,-23.59,-27.18,-30.64],
  [-18.19,-22.06,-26.02,-29.71,-33.18],
  [-19.84,-23.73,-27.79,-31.51,-34.99],
  [-20.9,-24.79,-28.89,-32.64,-36.1],
  [-21.49,-25.44,-29.57,-33.26,-36.63],
  [-21.71,-25.69,-29.83,-33.57,-36.86],
  [-21.41,-25.43,-29.63,-33.5,-35.72],
  [-20.66,-24.71,-29.02,-33.19,-34.28],
];
let count=0, minClear=Infinity;
for (const isWest of [true,false]) for (let lane=0;lane<5;lane++) {
  const path=isWest?west.lanes[lane].values.flatMap((s,i)=>{
    const t=west.start+step*i;
    return t>=-900 && t<=-460 ? [world(t,s)] : [];
  }).reverse()
    :east.map((r,i)=>world(-820+i*20,r[lane]));
  let prev, crossings=0;
  for (let i=1;i<path.length;i++) {
    const [a,b]=path[i-1], [c,d]=path[i], L=Math.hypot(c-a,d-b), dx=(c-a)/L, dz=(d-b)/L;
    for (let j=0;j<L;j+=.5) {
      const x=a+dx*j, z=b+dz*j, h=terrainY(x,z);
      const ref=isWest?deck(x,z,Infinity,2.8,dx,dz,0):h+.11;
      const y=coll.roadAt(x,z,ref+2.8,ref), bottom=bridgeCeilAt(x,z,0,50);
      const tag=[isWest?'west':'east',lane,x.toFixed(1),z.toFixed(1)];
      assert.ok(Number.isFinite(y) && Math.abs(y-ref)<.5 && y>h-.05,'wrong surface '+[tag,h,ref,y]);
      assert.ok(prev==null || Math.abs(prev-y)<.1,'step '+tag);
      assert.ok(!coll.push({x,z},width*.88,y+.6),'wall '+tag);
      for (const a of [-length/2,length/2]) for (const b of [-width/2,width/2]) {
        const X=x+dx*a-dz*b, Z=z+dz*a+dx*b;
        assert.ok(Math.abs(coll.roadAt(X,Z,y+2.8,y)-y)<.5,'corner '+tag);
      }
      if (Number.isFinite(bottom)) {
        crossings++;
        minClear=Math.min(minClear,bottom-y);
        assert.ok(bottom-y>4.5,'railway clearance '+tag);
      }
      prev=y;
      count++;
    }
  }
  assert.ok(crossings>45,'missing railway above lane '+lane);
}
assert.equal(HAN_RIVER.rail[10].length,6);
for (const track of HAN_RIVER.rail[10]) {
  let crossed=0;
  for (let i=1;i<track.length;i++) {
    const [x,z,y]=track[i-1], [u,v,h]=track[i], n=Math.ceil(Math.hypot(u-x,v-z)*2);
    for (let j=0;j<n;j++) {
      const X=x+(u-x)*j/n, Z=z+(v-z)*j/n;
      if (Math.hypot(X+2565,Z-5510)>85) continue;
      const top=bridgeSurfaceAt(X,Z,0), lower=deck(X,Z,Infinity,2.8,.84,.54,0);
      assert.ok(Math.abs(top-(y+(h-y)*j/n+.3))<.01,'rail surface');
      assert.ok(Math.abs(coll.roadAt(X,Z,top+2.8,top)-top)<.05,'road over track');
      if (Number.isFinite(lower)) {
        assert.ok(!coll.push({x:X,z:Z},1.525,top+.6),'wall inside train envelope');
        assert.ok(bridgeCeilAt(X,Z,0,50)-lower>4.5,'road inside girder');
        crossed++;
      }
    }
  }
  assert.ok(crossed>30,'railway missed the westbound road');
}
console.log('Noryang railway', count,'lane samples, minimum clearance',minClear.toFixed(2),'m');
