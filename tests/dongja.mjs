// A curved corner, three skewed lots and the two lifts of Twin City.
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { roofStop } from '../public/interact/city-interact.js';
import { heightAt } from '../scripts/bake-props.mjs';
import { checkFittedTowers } from './helpers/fitted-towers.mjs';

const sites=new Map([
  ['dongja-life',{
    tile:'-1_3',index:865,center:[-447.974,1647.205],floors:30,
    inward:[0.989,0.151],landing:[-3.17,0.08,132.78],
  }],
  ['dongja-asterium-a',{
    tile:'-1_3',index:867,center:[-388.456,1650.574],floors:27,
    inward:[0,-1],landing:[-0.42,1.63,109.04],
  }],
  ['dongja-asterium-b',{
    tile:'-1_3',index:866,center:[-392.042,1713.967],floors:35,
    inward:[0,1],landing:[1.18,1.4,130.88],
  }],
  ['dongja-asterium-c',{
    tile:'-1_3',index:868,center:[-388.522,1757.271],floors:35,
    inward:[0,-1],landing:[-1.95,1.17,130.88],
  }],
  ['dongja-twins',{
    tile:'-1_3',index:869,center:[-458.779,1744.817],floors:30,
    inward:[0,-1],landing:[-10.48,12.03,119.97],
  }],
]);

await checkFittedTowers(sites,'-1_1',({site,u,v,h,roof,point,coll,close,checkProbes,ray})=>{
  if(site.index===869){
    // Keep a clear view and a low roof across the podium between
    // the two high wings, including the approach from the west.
    roof(0,-6,16.53);
    roof(-6,-6,16.53);
    const stop=point(5.89,-30.17,h);
    for(const x of [-4,0,4])for(const z of [-4,0,4])roof(5.89+x,-30.17+z,h);
    const dir=point(1,0).sub(point(0,0)).normalize();
    const centre=point(-17.24,-25);
    const canopy=heightAt(centre.x,centre.z)+4.27;
    for(const dz of [-1,0,1]){
      const door=point(-17.24,-25+dz);
      const gy=heightAt(door.x,door.z);
      door.y=gy+1.55;
      const ride=roofStop(coll,door.x,door.z,door.y);
      assert.equal(ride?.n,29);
      checkProbes(coll,door,dir,ride);
      close(ride.x,stop.x);
      close(ride.z,stop.z);
      close(ride.top,stop.y);
      close(ray(door.clone().setY(gy+5.07),new Vector3(0,-1,0)).y,canopy,.08);
      assert.ok(canopy-gy>4);
      for(let step=-13;step<=2;step++){
        const p=door.clone().addScaledVector(dir,step/4);
        assert.ok(!coll.push(p,.35,p.y));
      }
    }
  }else if(site.index===865){
    roof(u+8,v,h);
    roof(u-8,v,h);
    roof(u,v+13,128.66);
    roof(14,6,126.68);
  }else{
    const a=site.index===867;
    roof(u+8,v,a?h-1.03:h);
    roof(u-8,v,a?h-1.03:h);
    for(const delta of [-8,8])roof(u+delta,v+5,a?h-1.03:h);
  }
});
console.log('[PASS] Dongja, six roofs and lobbies across five lots at Seoul Station');
