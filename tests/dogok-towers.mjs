// Dogok-dong. Test all six fitted lots across the two streaming tiles.
import assert from 'node:assert/strict';
import { checkFittedTowers } from './helpers/fitted-towers.mjs';

const sites = new Map([
  ['tower-palace-a',{tile:'13_17',index:22,center:[6817.309,8615.032],inward:[0,-1],
    landing:[0,-1.36,209.1],floors:59}],
  ['tower-palace-b',{tile:'13_17',index:20,center:[6779.085,8678.554],inward:[-1,0],
    landing:[0,-1.36,233.8],floors:66}],
  ['tower-palace-c',{tile:'13_17',index:19,center:[6737.958,8744.442],inward:[-1,0],
    landing:[0,-1.36,209.1],floors:59}],
  ['tower-palace-d',{tile:'13_17',index:21,center:[6660.345,8701.54],inward:[0,-1],
    landing:[0,-11.96,153],floors:42}],
  ['tower-palace-e',{tile:'13_17',index:30,center:[6704.438,8544.122],inward:[-1,0],
    landing:[0,0,191.1],floors:55}],
  ['tower-palace-f',{index:47,center:[6795.275,8498.552],inward:[-1,0],
    landing:[0,0,191.1],floors:55,tile:'13_16'}],
]);

await checkFittedTowers(sites,'6_8',({floors,v,h,roof,point,coll,dest})=>{
  if(floors===55){
    // Across the bearing of the diagonal steel platform. Sky remains
    // visible through both arcs, without an invisible square floor.
    for(const d of [-1,1]){
      roof(8*d,8*d,h);
      const free=point(7.75*d,-7.75*d,h);
      assert.ok(coll.roofAt(free.x,free.z,Infinity)<dest.y-3);
      roof(7.1*d,16.8*d,h-6.62+2.13+.064);
    }
  }else if(floors===42){
    roof(0,4,h-9.42+1.39);
    roof(-15.77,v,h-1.26+.064);
  }else{
    for(const d of [-1,1]){
      roof(6.63*d,9.48,h-6.33+1.28+.064);
      roof(12.11*d,v,h-1.26+.064);
    }
  }
});
console.log('[PASS] Dogok Tower Palace I and II, six entries, stepped crowns and lift landings');
