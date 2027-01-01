// The bowed facade crosses z=0, where the streamed terrain tile changes.
// Check both sides in the same scene as the named entrance on Eulji-ro.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { roofStop } from '../public/interact/city-interact.js';
import { checkFittedTowers } from './helpers/fitted-towers.mjs';

const id='euljiro-t-tower';
const sites=new Map([[id,{
  tile:'1_0',index:354,center:[628.975,1.375],address:[624,3],
  inward:[0,-1],landing:[24.47,5.11,148.7],floors:33,
}]]);
const labels=JSON.parse(readFileSync('public/data/tower-names.json'));
assert.ok(!labels.some(([x,z,,,,,,name])=>name==='SKT타워' && Math.hypot(x-624,z-3)<20));

await checkFittedTowers(sites,'0_0',({site,point,coll,roof,ray})=>{
  roof(-15,1,147.55);
  roof(9.37,-3.51,145.924);
  roof(9.37,8.73,145.924);
  roof(2,14.91,141.9);
  assert.ok(site.pin[4]<612 && site.pin[5]>21,'address on the south-west frontage');
  const paving=point(8,19.22);
  assert.equal(roofStop(coll,paving.x,paving.z,paving.y),undefined);
  // A vertical prism here would close off the space above the bend or
  // put a wall outside the receding north face. Test flight clearance.
  const hit=(x,z,y)=>{
    const p=point(x,z,y);
    return Boolean(coll.push(p,.21,p.y));
  };
  assert.ok(hit(4,16,37));
  assert.ok(!hit(4,16,99));
  assert.ok(hit(4,16,140));
  assert.ok(hit(4,-18,101));
  assert.ok(!hit(4,-18,138));
  assert.ok(hit(4,-7,138));
  // Intersect the real glass from the street and the rear. A box proxy
  // in the near mesh would still pass the collision-only checks above.
  const wall=(y,d)=>{
    const from=point(4,32*d,y),dir=point(4,0,y).sub(from).normalize();
    return ray(from,dir).z-point(0,0).z;
  };
  const waist=wall(99,1);
  assert.ok(wall(37,1)-waist>2.65 && wall(140,1)-waist>2.65);
  assert.ok(wall(138,-1)-wall(101,-1)>10);
  // With the same approach, the pilot can skim the inset but cannot
  // fly through the lower floors or the glazed crown in a single tick.
  for(const [y,from,to,blocked] of [
    [37,26,15.48,true],[99,26,15.48,false],[140,26,15.48,true],
    [101,-26,-14,true],[138,-26,-14,false],[138,-21,-7,true],
  ]){
    const a=point(4,from,y),b=point(4,to,y);
    const v=b.clone().sub(a).multiplyScalar(20);
    assert.equal(coll.slideFlight(a,b,v,.05),blocked);
    if(blocked)assert.ok(Math.abs(v.z)<.01);
  }
},['0_-1']);
console.log('SK T-Tower address, lift, two-sided profile, rooftop equipment and landing');
