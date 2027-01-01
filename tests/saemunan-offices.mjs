// Keep the original street shops and prove that the four independent
// lift addresses still agree with the glass, canopy and rooftop meshes.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { heightAt } from '../scripts/bake-props.mjs';
import { checkFittedTowers } from './helpers/fitted-towers.mjs';

const sites=new Map([
  ['saemunan-heungkuk',{
    tile:'-2_-1',index:6,center:[-524.083,-345.933],floors:23,
    inward:[-.00468,.99999],landing:[-10,-.6,122.5],
  }],
  ['saemunan-concordian',{
    tile:'-1_-1',index:63,center:[-430.475,-362.9],floors:29,
    inward:[.006944,.999976],landing:[19.97,-4.4,119],
  }],
  ['saemunan-s-tower',{
    tile:'-1_-1',index:51,center:[-358.875,-366.65],floors:20,
    inward:[-.002137,.999998],landing:[15.54,4.31,83.9],
  }],
  ['saemunan-officia',{
    tile:'-1_-1',index:59,center:[-271.093,-359.686],floors:24,
    inward:[-.01362,.999907],landing:[-1.53,.07,100.6],
  }],
]);

const labels=JSON.parse(readFileSync('public/data/tower-names.json'));
for(const {center:[cx,cz]} of sites.values()){
  assert.ok(!labels.some(([x,z])=>Math.hypot(cx-x,cz-z)<10),'duplicate elevation label');
}

await checkFittedTowers(sites,'-1_-1',({site,roof,point,ray,coll})=>{
  // Paving and the tower anchor can differ by over four metres.
  // Ray-cast the upper entrance where the sign and air gap meet.
  const [,,,,X,Z]=site.pin;
  const [a,b]=site.inward;
  const dir=point(a,b,0).sub(point(0,0,0)).normalize();
  const entrance=point(0,0,0).set(X,heightAt(X,Z)+5.17,Z);
  const glass=ray(entrance,dir);
  assert.ok(glass.distanceTo(entrance)>.52);
  for(const s of [-1,1]){
    const post=entrance.clone().setY(heightAt(X,Z)+1.66);
    post.x+=dir.z*5.96*s;
    post.z-=dir.x*5.96*s;
    const hit=ray(post,dir);
    assert.ok(hit.distanceTo(post)<1.23);
    const actor=hit.clone().addScaledVector(dir,-.05);
    assert.ok(coll.push(actor,.31,actor.y),'entrance pier');
  }
  function street(x,z){
    const p=point(x,-30,46);
    const hit=ray(p,point(x,0,46).sub(p).normalize());
    assert.ok(Math.abs(hit.distanceTo(p)-30-z)<.54,site.index+' street facade '+x);
    const actor=point(x,z-.88,46);
    assert.ok(!coll.push(actor,.2,actor.y));
    const wall=point(x,z+.46,46);
    assert.ok(coll.push(wall,.27,wall.y));
  }
  if(site.index===6){
    street(2,-19.7);
    street(25,-15.74);
    roof(1,-2,118.77);
    roof(16.1,8.73,116.222);
    roof(7.4,-4,119.84);
    roof(20,-4,114.12);
  }else if(site.index===63){
    street(0,-12.88);
    street(22,-14.29);
    roof(-5,4,116.75);
    roof(-22,-8,114.712);
    roof(-24,9,115.44);
  }else if(site.index===51){
    street(.12,-9.83);
    street(7,-11.24);
    roof(-17,-6,82.22);
    roof(3.04,5.56,81.592);
    roof(5.62,2.1,79.32);
  }else{
    street(14,-16.35);
    street(-29.32,-15.54);
    roof(11,3,97.57);
    roof(10,13,97.21);
    roof(15,-9,93.33);
    roof(-23.11,-6.12,97.21);
  }
});
console.log('Saemunan-ro glass, shop access, four rooftop lifts, recesses and open roof bays');
