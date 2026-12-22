// The 22nd floor lift goes to the round deck below the antenna tip.
// Check the long sides of Hyundai 41 separately from the shared entrance.
import assert from 'node:assert/strict';
import { roofStop } from '../public/interact/city-interact.js';
import { checkFittedTowers } from './helpers/fitted-towers.mjs';

const sites=new Map([
  ['mokdong-broadcast-center',{tile:'-19_8',index:27,center:[-9218.264,4164.416],
    inward:[0,-1],landing:[-8.78,.38,117],floors:22}],
  ['mokdong-41-tower',{tile:'-19_8',index:14,center:[-9026.2,4243.6],
    inward:[-1,0],landing:[7.25,3.4,167.95],floors:41}],
]);

await checkFittedTowers(sites,'-10_4',({site,u,v,h,roof,point,coll})=>{
  if(site.floors===22){
    roof(u-9,v,h);
    roof(u+8,v,h);
    roof(45.21,.51,145);
    // The awning above the lobby is almost 110 m up. At the
    // door we still board at ground level. A few metres along
    // the same awning there is only paving and no lift.
    const door=point(17.77,14.72),paving=point(29.2,14.72);
    assert.ok(coll.roofAt(door.x,door.z,Infinity)>door.y+108);
    assert.equal(coll.lastRoof.roofLift,false);
    assert.equal(roofStop(coll,door.x,door.z,door.y)?.n,22);
    assert.ok(coll.roofAt(paving.x,paving.z,Infinity)>paving.y+108);
    assert.equal(roofStop(coll,paving.x,paving.z,paving.y),undefined);
    roof(15,-35.2,40.63);
    roof(7.4,-16.6,20.71);
    // At suit speed the horizontal eave is thin enough to cross within
    // a single step. Pass underneath and above, but stop at beam height.
    const approach=y=>{
      const start=point(17.77,23,y),end=point(17.77,14.72,y);
      const velocity=end.clone().sub(start).multiplyScalar(20);
      return coll.slideFlight(start,end,velocity,.05);
    };
    assert.equal(approach(108),false);
    assert.equal(approach(110.21),true);
    assert.equal(approach(111.5),false);
    const q=point(u-11.78,v,h);
    assert.ok(coll.roofAt(q.x,q.z,Infinity)<q.y-4);
  }else{
    roof(u+17,v,22.06);
    roof(u,v+21,163.11);
    roof(u+11,v,163.11);
  }
});
console.log('Mok-dong office and studio roofs, tower access and far silhouettes');
