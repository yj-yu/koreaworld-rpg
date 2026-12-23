// One record at the shared retail podium, two doors, a fifth-floor
// garden, two different roof elevations and one independent building.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector3} from 'three';
import {roofStop} from '../public/interact/city-interact.js';
import {heightAt} from '../scripts/bake-props.mjs';
import {checkSills} from './helpers/door-sills.mjs';
import {checkFittedTowers} from './helpers/fitted-towers.mjs';

const name='영등포 SK 리더스뷰';
const pins=JSON.parse(readFileSync('public/chunks/manifest.json')).namedBuildings;
const addresses=pins.filter(t=>t[3].startsWith(name));
assert.equal(addresses.length,2);
const west=addresses.find(t=>t[3]===name+' 서관');
assert.deepEqual(west.slice(0,3),[-6911,5440,152]);
const sites=new Map([
  ['mullae-leaders-view',{
    detail:true,tile:'-14_10',index:516,center:[-6872.483,5427.233],
    address:[-6872,5427],pinName:name+' 동관',
    landing:[21.96,17.96,155.7],inward:[-.048,-.999],floors:40,
  }],
  ['mullae-central-prugio',{
    detail:true,tile:'-14_10',index:159,center:[-6720.625,5383.633],
    address:[-6721,5384],landing:[25.85,-9.405,93.4],inward:[.008,-1],floors:24,
  }],
]);

await checkFittedTowers(sites,'-7_5',({site,point,coll,close,roof,checkProbes,ray})=>{
  checkSills(sites,site,point,ray,site.index===159?1:3);
  if(site.index===159){
    roof(28,6.8,83.6);
    roof(16.1,3.7,85.45);
    roof(-9.4,-12.1,90);
    return;
  }
  for(const u of [-4,0,4])for(const v of [-4,0,4])roof(-38.28+u,17.96+v,152);
  function approach(x,z,inward,destination,level){
    const dir=point(...inward).sub(point(0,0)).normalize();
    const dest=point(...destination);
    for(const shift of [-1.2,0,1.2]){
      const p=new Vector3(x-dir.z*shift,heightAt(x,z)+1.55,z+dir.x*shift);
      const ride=roofStop(coll,p.x,p.z,p.y);
      assert.equal(ride?.n,level);
      close(ride.x,dest.x);
      close(ride.z,dest.z);
      close(ride.top,dest.y);
      checkProbes(coll,p,dir,ride);
      close(ray(p.clone().setY(heightAt(x,z)+5.07),new Vector3(0,-1,0)).y,heightAt(x,z)+4.27,.09);
      for(let j=-12;j<=2;j++)assert.ok(!coll.push(p.clone().addScaledVector(dir,j/4),.35,p.y));
    }
  }
  approach(west[4],west[5],[.005,-1],[-38.28,17.96,152],40);
  approach(-6832.959,5380.638,[-1,.003],[18.8,-42.1,20.818],5);
  // Check both sides of the garden loop and the gap between the arms.
  for(const x of [-24.4,7.9])for(let z=-58;z<=-6;z+=2)roof(x,z,20.8);
  for(let u=-24;u<=8;u+=2)roof(u,-18,20.8);
  for(let z=1;z<16;z+=.5)roof(-8.16,z,20.8);
});
console.log('[PASS] Mullae-ro: three roofs, two wings beside the court and a separate garden lift');
