// Three identical floor counts must still select three different lifts.
// Test both secondary roofs and the open court between the paired wings
// against the real near mesh as well as the collision representation.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pointInPoly } from '../src/streamer.js';
import { checkFittedTowers } from './helpers/fitted-towers.mjs';

const sites=new Map([
  ['jamsil-galleria-a',{
    tile:'20_12',index:28,center:[10190.7,6110.365],floors:46,
    inward:[.015982,.999872],landing:[37.1,2.85,149.6],
  }],
  ['jamsil-galleria-b',{
    tile:'20_12',index:29,center:[10272.377,6100.943],floors:46,
    inward:[-.000687,-1],landing:[1.81,5.28,149.6],
  }],
  ['jamsil-galleria-c',{
    tile:'20_12',index:26,center:[10253.082,6185.432],floors:46,
    inward:[.096479,-.995335],landing:[-23.58,3.88,149.6],
  }],
]);

// No corner of a planter or service unit may hang in the air beyond
// the diagonal facade. The overhanging landing plates are higher up.
const {meta}=JSON.parse(readFileSync('public/data/landmarks-meta.json'));
for(const [id] of sites){
  const {coll}=meta.find(t=>t.id===id);
  const slab=coll.find(t=>t.low<10 && t.h>130);
  const outline=slab.pts.flat();
  for(const part of coll.filter(t=>t.low===slab.h)){
    for(const [x,z] of part.pts)assert.ok(pointInPoly(x,z,outline),id+' outside roof '+[x,z]);
  }
}

await checkFittedTowers(sites,'10_6',({site,roof,coll,point,ray})=>{
  const clear=(x,z,y)=>{
    const p=point(x,z,y);
    assert.ok(!coll.push(p,.19,p.y),'open space '+[x,z,y]);
  };
  const face=(x,z,target,expected)=>{
    const p=point(x,z,88),dir=point(x,target,88).sub(p).normalize();
    const distance=p.distanceTo(ray(p,dir));
    assert.ok(Math.abs(distance-expected)<.76,'facade at '+[x,z,distance,expected]);
  };
  if(site.index===28){
    roof(-18.91,1.98,146.11);
    roof(12.74,-2.91,141.33);
    roof(9.68,3.24,139.21);
    roof(13.58,3.9,140.794);
    roof(31.2,12.5,139.59);
    clear(9,15,90);
    face(9,18,0,10.31);
  }else if(site.index===29){
    roof(1.93,-6.64,142.82);
    roof(12.88,8.47,140.71);
    roof(3.43,16.63,140.754);
    roof(-8.53,14.61,139.17);
    clear(-13.2,7,120);
    face(1,27,0,7.16);
  }else{
    roof(27.58,9.06,146.16);
    roof(8.54,9,141.64);
    roof(8.54,4,139.26);
    roof(-2.34,3.53,140.844);
    clear(2,19,81);
    face(2,21,0,8.37);
  }
},['10_5']);
console.log('Galleria Palace, three 46th-floor destinations, five roofs and courtyard profiles');
