// Keep the original map addresses, including the offset pins of 103 and
// 104. Check the five doors, the roof deck and the return lift separately.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector3} from 'three';
import {heightAt} from '../scripts/bake-props.mjs';
import {roofStop} from '../public/interact/city-interact.js';
import {checkFittedTowers} from './helpers/fitted-towers.mjs';

const sites=new Map([
  ['yongsan-central-101',{
    detail:true,tile:'-2_9',index:191,center:[-944.209,4524.623],floors:39,
    address:[-944,4525],inward:[-0.003,-1],landing:[-2.498,-1.533,137],
  }],
  ['yongsan-central-102',{
    detail:true,tile:'-2_9',index:192,center:[-884.895,4565.118],floors:39,
    address:[-885,4565],inward:[-0.015,1],landing:[-2.199,-1.029,137],
  }],
  ['yongsan-central-103',{
    detail:true,tile:'-2_9',index:193,center:[-849.187,4522.296],floors:43,
    address:[-841,4513],inward:[0,-1],landing:[-11.078,7.59,149.9],
  }],
  ['yongsan-central-104',{
    detail:true,tile:'-2_8',index:205,center:[-907.204,4477.725],floors:43,
    address:[-901,4473],inward:[0,-1],landing:[-8.8,3.159,149.9],
  }],
  ['yongsan-central-105',{
    detail:true,tile:'-2_8',index:202,center:[-950.559,4433.627],floors:31,
    address:[-951,4434],inward:[0.001,-1],landing:[-1.848,-1.51,112],
  }],
]);

const pins=JSON.parse(readFileSync('public/chunks/manifest.json')).namedBuildings;
for(const {address:[x,z]} of sites.values()){
  const rows=pins.filter(t=>t[0]===x && t[1]===z);
  assert.equal(rows.length,1);
  assert.match(rows[0][3],/^용산 센트럴파크 해링턴 스퀘어 10[1-5]동$/);
}
function avenue(u,v,y=0){
  return new Vector3(-944+u*.8-v*.6,y,4525+u*.6+v*.8);
}

function checkGarden({coll,ray,close,checkProbes}){
  const up=new Vector3(0,1,0),inward=new Vector3(.6,0,-.8);
  const stop=avenue(-27,13.47,29.475);
  for(const u of [-28,-27,-26]){
    const p=avenue(u,25.85);
    const h=heightAt(p.x,p.z);
    p.y=h+1.55;
    const ride=roofStop(coll,p.x,p.z,p.y);
    assert.equal(ride?.n,4);
    checkProbes(coll,p,inward,ride);
    close(ride.x,stop.x);
    close(ride.z,stop.z);
    close(ride.top,stop.y);
    close(ray(p.clone().setY(h+5.07),up.clone().negate()).y,h+4.27,.105);
    for(let i=-14;i<=2;i++)assert.ok(!coll.push(p.clone().addScaledVector(inward,i/4),.35,h+.98));
  }
  // The public passage stays clear under the link, including the
  // sight line up from the pavement. Its underside is a collision too.
  for(let v=-14;v<33;v+=.5){
    const p=avenue(40,v);
    const ground=heightAt(p.x,p.z);
    assert.ok(!coll.push(p,.35,ground+1.5));
    assert.ok(!coll.push(p,.35,ground+4.42));
  }
  // The painted landing above the public space is not a street entrance.
  const below=avenue(-27,13.47);
  assert.equal(roofStop(coll,below.x,below.z,heightAt(below.x,below.z)),undefined);
  assert.equal(roofStop({roofAt:()=>12},0,0,0),undefined);
  const under=avenue(40,5.1,20);
  close(ray(under,up).y,23.277,.03);
  assert.ok(coll.push(under.clone(),.35,23.54));
  // Walk from the garden stop through both rail openings and back.
  const path=[[-27,13.47],[-27,23.75],[8,23.75],[8,21.72],
    [26.25,21.72],[26.25,5.1],[50.1,5.1],[50.1,17.58],[68,17.58],[74,19.93]];
  for(const route of [path,[...path].reverse()]){
    let y=stop.y;
    for(let j=1;j<route.length;j++){
      const a=avenue(...route[j-1]),b=avenue(...route[j]);
      const n=Math.ceil(a.distanceTo(b)*4);
      for(let i=0;i<=n;i++){
        const p=a.clone().lerp(b,i/n);
        const top=coll.roofAt(p.x,p.z,y);
        assert.ok(Math.abs(top-29.417)<.095,'discontinuous garden at '+p.toArray()+' height '+top);
        assert.ok(!coll.push(p,.35,top+.65),'blocked garden at '+p.toArray());
        y=top;
      }
    }
  }
}

await checkFittedTowers(sites,'-1_4',state=>{
  const {site,u,v,h,roof}=state;
  if(site.index===191)checkGarden(state);
  roof(u-6,v,h);
  for(const x of [-9,3,12])roof(u+x,v-12.67,h-.82);
  roof(u+20.3,v+1.15,h-8.6);
  roof(u-15.7,v+1.15,h-8.6);
});
console.log('[PASS] Yongsan Central Park, five map addresses, five roofs, six lifts, planted decks and the public passage');
