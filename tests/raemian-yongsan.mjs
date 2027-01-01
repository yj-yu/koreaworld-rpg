// The bridge belongs to floor 20. Door checks at grade and separate
// rays below, inside and above the span guard against a ground-level copy.
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {heightAt} from '../scripts/bake-props.mjs';
import {roofStop} from '../public/interact/city-interact.js';
import {checkFittedTowers} from './helpers/fitted-towers.mjs';

const pair={detail:true,meshes:3,floors:40,tile:'-2_8'};
const sites=new Map([
  ['raemian-yongsan-a',{...pair,index:204,center:[-994.26,4179.06],address:[-994,4179],
    landing:[-7.88,-8.01,150],inward:[-.612,-.791],hall:[-972.39,4172.859,-.015,-1],end:34.82}],
  ['raemian-yongsan-b',{...pair,index:203,center:[-944.95,4112.69],address:[-945,4113],
    landing:[-3.03,-5.45,150],inward:[-.557,-.8304],hall:[-919.623,4102.567,-.0303,-1],end:-21.161}],
]);

await checkFittedTowers(sites,'-1_4',({site,point,coll,close,checkProbes,ray})=>{
  const [x,z,a,b]=site.hall;
  const inward=point(a,b).sub(point(0,0)).normalize();
  const gy=heightAt(x,z),p=new Vector3(x,gy+1.55,z);
  const ride=roofStop(coll,x,z,gy);
  assert.equal(ride?.n,20);
  const at=point(site.end,1.735);
  close(ride.x,at.x);
  close(ride.z,at.z);
  close(ride.top,85.94,.01);
  checkProbes(coll,p,inward,ride);
  const up=new Vector3(0,1,0),down=up.clone().negate();
  for(let t=-5;t<1.1;t+=.25){
    const q=p.clone().addScaledVector(inward,t);
    assert.ok(!coll.push(q,.35,q.y),'blocked approach to 20');
  }
  close(ray(p.clone().setY(gy+5.1),down).y,gy+4.27,.08);
  // Gaps in the covered street would expose the tower or the sky.
  for(let u=-21;u<22;u+=1.19){
    for(const v of [-21,-12,1,14,17]){
      // Start above the beams and recessed lintels, just below the panels.
      close(ray(point(u,v).setY(23.327),up).y,23.35,.006);
    }
  }
  const deck=85.94;
  const origin=site.index===204?0:Math.hypot(49,66);
  const across=(x,z,h)=>point(x-origin,z).setY(h);
  const seam=49.61+(site.index===204?-.025:.025);
  for(let z=-29.75;z<18.32;z+=.49){
    close(ray(across(seam,z,23.327),up).y,23.35,.006);
  }
  // Both meshes supply their own walls and collision planes. Keep the
  // probes on the current half for rays, then cross the seam on foot.
  for(let x=site.index===204?32.14:49.97;x<(site.index===204?49.5:63.83);x+=.61){
    const mid=across(x,1.735,deck+1.57);
    close(ray(mid,down).y,deck,.052);
    close(ray(mid,up).y,deck+3.87,.08);
    close(ray(mid.clone().setY(deck-3),up).y,deck-.91,.032);
    for(const z of [-1.25,4.72])
      assert.ok(coll.push(across(x,z,deck+1.57),.35,deck+1.57),'open glass wall');
    for(const z of [.14,1.735,3.28]){
      const q=across(x,z,deck+.36);
      close(coll.roofAt(q.x,q.z,deck+.36),deck,.009);
      assert.ok(!coll.push(q,.35,q.y),'gallery floor blocked');
    }
  }
  if(site.index===203){
    for(let x=34.82;x<=61.04;x+=.061){
      for(const z of [-.37,1.735,3.84]){
        const q=across(x,z,deck+.38);
        close(coll.roofAt(q.x,q.z,q.y),deck,.009);
        assert.ok(!coll.push(q,.35,q.y),'broken bridge at '+[x,z]);
      }
    }
  }
  // A pedestrian can walk through the arcade directly below the span.
  for(let z=-17;z<=17;z+=.5){
    const q=across(46.23,z,0),y=heightAt(q.x,q.z);
    assert.ok(!coll.push(q.setY(y+1.62),.35,y+1.62));
    assert.equal(roofStop(coll,q.x,q.z,y),undefined);
  }
});
console.log('[PASS] Two Yongsan towers with separate doors and lifts to floor 20');
