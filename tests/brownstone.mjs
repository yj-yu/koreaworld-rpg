// Two addresses share a podium. Neither the street pin nor a lift at
// the shorter building should send a visitor to the taller roof.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector3} from 'three';
import {roofStop} from '../public/interact/city-interact.js';
import {heightAt} from '../scripts/bake-props.mjs';
import {checkFittedTowers} from './helpers/fitted-towers.mjs';

const read=p=>JSON.parse(readFileSync('public/'+p));
const pins=read('chunks/manifest.json').namedBuildings;
const en=read('i18n/en.json');
const rows=read('data/apt-dong-numbers.json');
const name='브라운스톤 서울';
for(const [n,cx,cz,h] of [[101,-876,592,154],[102,-851,665,139]]){
  const label=name+' '+n+'동';
  const near=pins.filter(([x,z])=>x===cx&&z===cz);
  assert.equal(near.length,1);
  assert.deepEqual(near[0].slice(0,4),[cx,cz,h,label]);
  assert.equal(en[label],'Brownstone Seoul '+n);
  assert.ok(!rows.some(([x,z])=>Math.hypot(x-cx,z-cz)<3),'old floating number '+n);
}
const sites=new Map([['jungnim-brownstone',{
  detail:true,tile:'-2_1',index:255,center:[-859.393,637.672],address:[-876,592],
  pinName:name+' 101동',inward:[-1,0],landing:[.8,-46.7,154.4],floors:39,
}]]);
await checkFittedTowers(sites,'-1_0',({point,coll,close,roof,ray,checkProbes})=>{
  const [,,,,x,z]=pins.find(p=>p[3]===name+' 102동');
  const stop=point(-.58,28.6,138.6);
  for(const dx of [-4,0,4])for(const dz of [-4,0,4])roof(-.58+dx,28.6+dz,138.6);
  const dir=point(-1,0).sub(point(0,0)).normalize();
  const centre=point(14.44,29);
  close(centre.x,x,.01);
  close(centre.z,z,.01);
  for(const shift of [-1,0,1]){
    const p=point(14.44,29+shift);
    p.y=heightAt(p.x,p.z)+1.55;
    const ride=roofStop(coll,p.x,p.z,p.y);
    assert.equal(ride?.n,35);
    close(ride.x,stop.x);
    close(ride.z,stop.z);
    close(ride.top,stop.y);
    checkProbes(coll,p,dir,ride);
    const top=heightAt(x,z)+4.27;
    close(ray(p.clone().setY(top+.8),new Vector3(0,-1,0)).y,top,.08);
    for(let i=-12;i<=2;i++)assert.ok(!coll.push(p.clone().addScaledVector(dir,i/4),.35,p.y));
  }
  // Preserve the view between the towers above the arcade.
  for(const v of [-22,-5,8]){
    roof(5,v,29.6);
    roof(.42,v,31.86);
    const q=point(0,v,35);
    assert.ok(!coll.push(q,.32,q.y));
    assert.ok(!roofStop(coll,q.x,q.z,q.y));
  }
});
console.log('[PASS] Brownstone Seoul, two map entries, doors and roof heights on one parcel');
