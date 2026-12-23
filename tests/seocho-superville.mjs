// A and B have opposed triangular roofs. The landmark nearest the
// eastern street used to claim the height of the tallest apartment.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector3} from 'three';
import {heightAt} from '../scripts/bake-props.mjs';
import {checkSills} from './helpers/door-sills.mjs';
import {checkFittedTowers} from './helpers/fitted-towers.mjs';

const sites=new Map([
  ['seocho-superville-a',{
    detail:true,tile:'6_18',index:16,center:[3374.886,9232.536],address:[3375,9233],
    landing:[3.45,1.31,162],inward:[0.486,-0.874],floors:46,
  }],
  ['seocho-superville-b',{
    detail:true,tile:'6_18',index:12,center:[3324.015,9258.012],address:[3324,9258],
    landing:[-5.53,3.45,130],inward:[-0.525,-0.851],floors:37,
  }],
  ['seocho-superville-c',{
    detail:true,tile:'6_18',index:15,center:[3307.658,9322.646],address:[3308,9323],
    landing:[1.12,1.37,86],inward:[-1,0.017],floors:24,
  }],
  ['seocho-superville-d',{
    detail:true,tile:'6_18',index:18,center:[3433.762,9252.623],address:[3434,9253],
    landing:[-0.84,3.55,78],inward:[1,-0.019],floors:22,
  }],
  ['seocho-superville-shops',{
    detail:true,tile:'6_18',index:11,center:[3408.243,9185.643],address:[3408,9186],
    landing:[-1.37,-9.74,51],inward:[-1,0.008],floors:13,
  }],
]);
const data=JSON.parse(readFileSync('public/chunks/manifest.json'));
const entries=data.namedBuildings.filter(r=>r[3].startsWith('현대슈퍼빌'));
assert.equal(entries.length,5);
const tops=entries.map(([x,z,h,name])=>[name,x,z,h]).sort();
assert.deepEqual(tops,[
  ['현대슈퍼빌 A동',3375,9233,162],
  ['현대슈퍼빌 B동',3324,9258,130],
  ['현대슈퍼빌 C동',3308,9323,86],
  ['현대슈퍼빌 D동',3434,9253,78],
  ['현대슈퍼빌 상가',3408,9186,51],
]);

await checkFittedTowers(sites,'3_9',({site,point,h,roof,coll,ray})=>{
  checkSills(sites,site,point,ray,1,site.index===11?[-2.22,0,2.22]:[0]);
  if(site.index===11){
    // The low rear wing must stay accessible beneath the main block.
    for(const z of [6,17,35])roof(1,z,12.1);
    roof(6.38,-12.24,47.03);
    roof(9.15,24.32,13.58);
    return;
  }
  const a=site.index===16,b=site.index===12,c=site.index===15;
  // One slat above the plant room on each roof. The deck below is
  // several metres lower. Keep the slats in both visible mesh ranges.
  if(a)roof(15.596,1.457,h-4.73);
  else if(b)roof(-17.058,4.706,h-4.73);
  else if(c)roof(.367,-13.868,h-3.31);
  else roof(-1.66,-11.645,h-3.31);

  // At street scale the glazing has a narrower profile in the upper
  // gallery. On C and D the stair lights sit behind the stone bays.
  function facade(x,z,y,dx,dz){
    const want=point(x,z,y),start=point(x+dx,z+dz,y);
    const hit=ray(start,want.clone().sub(start).normalize());
    assert.ok(hit.distanceTo(want)<.02,'facade at '+[site.index,x,z,y]);
  }
  if(a||b){
    const dx=a?3:-3,z=a?2.63:2.91;
    facade(a?19.304:-20.786,z,65,dx,0);
    facade(a?19.222:-20.704,z,h-15,dx,0);
  }else{
    facade(c?1.107:-.921,c?-17.389:-15.168,41,0,-3);
    facade(c?-10.656:-12.777,c?-17.451:-15.2,41,0,-3);
  }
  if(a){
    // Check both sides of the loop where the tiles drop over three
    // metres. Its surface must stay just above the actual ground.
    const down=new Vector3(0,-1,0);
    for(let j=0;j<96;j++)for(const r of [15.58,15.81,17.68,17.93]){
      const angle=j*Math.PI/48;
      const p=point(-20.4+r*Math.cos(angle),48.7+r*Math.sin(angle));
      const y=heightAt(p.x,p.z);
      const gap=ray(p.clone().setY(y+2.21),down).y-y;
      assert.ok(gap>.019 && gap<.109,'court offset '+gap);
      assert.ok(!coll.push(p,.35,y+1.5),'blocked court');
    }
    // Both quality settings should keep a planted verge, a continuous
    // clear walk and an actual trunk where each collision box stands.
    for(const [x,z] of [[-46,45],[-42,54],[-37,65],[-31,69],[-20,70],[-12,68],
      [1,59],[2,53],[.41,42],[-10,28],[-35,32],[-2,63]]){
      const p=point(x,z),y=heightAt(p.x,p.z);
      const start=point(x-.85,z).setY(y+1.26);
      const hit=ray(start,p.clone().setY(start.y).sub(start).normalize());
      const reach=start.distanceTo(hit);
      assert.ok(reach>.52&&reach<.85,'stem at '+[x,z,reach]);
      const crown=ray(p.clone().setY(y+12),down).y-y;
      assert.ok(crown>6&&crown<10.6,'crown at '+[x,z,crown]);
      assert.ok(coll.push(p,.31,y+1.26),'missing tree collision');
    }
    for(const [deg,r] of [[18,22.7],[69,21.7],[123,23.2],[162,22.8],[296,23.3]]){
      const a=deg*Math.PI/180;
      const p=point(-20.4+r*Math.cos(a),48.7+r*Math.sin(a));
      const y=heightAt(p.x,p.z),rise=ray(p.setY(y+1.14),down).y-y;
      assert.ok(rise>.13&&rise<.82,'planting at '+[deg,rise]);
    }
    for(const [x,z] of [[-27,68],[-17,68],[-17,29],[-41.2,49]]){
      const p=point(x,z),y=heightAt(p.x,p.z);
      // Locate each plank and peer down the joints at the bearer below.
      for(let j=0;j<4;j++){
        const offset=z-.263+j*.17;
        const top=ray(point(x,offset).setY(y+.93),down);
        assert.ok(Math.abs(top.y-y-.55)<.007,'bench top');
        if(j===3)continue;
        const bearer=ray(point(x+1.14,offset+.085).setY(y+.93),down);
        assert.ok(Math.abs(bearer.y-y-.465)<.007,'open bench joint');
      }
      assert.ok(coll.push(p,.31,y+.47),'missing seat collision');
    }
  }
  if(a||b){
    // At the tip, outside the clipped diagonal, a rectangular substitute
    // would trap the player or leave an invisible floor above the court.
    const outside=point(a?-19:19,-17);
    assert.ok(coll.roofAt(outside.x,outside.z,Infinity)<outside.y+10);
  }else{
    roof(site.index===15?8:-8,10,h-7.06);
  }
});
console.log('[PASS] Seocho: four rooftop pads, five doors, one retail wing at street scale');
