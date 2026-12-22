// Both helipads share the same datum. Check the upper roof and each
// step of the wings from the collision world and from the rendered GLB.
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {heightAt} from '../scripts/bake-props.mjs';
import {checkFittedTowers} from './helpers/fitted-towers.mjs';
import {retailMesh} from '../scripts/lib/myeong-retail.mjs';
import {signStrips} from '../scripts/lib/sign-strokes.mjs';

// At every corner of the 0, adjacent illuminated strokes share both
// vertices. An extended square on every strip left spikes on the sign.
assert.deepEqual(signStrips('',.54),[]);
assert.throws(()=>signStrips('21',.54),/invalid sign stroke/);
assert.throws(()=>signStrips('21 zz',.54),/invalid sign stroke/);
assert.throws(()=>signStrips('11 19',0),/invalid stroke radius/);
assert.throws(()=>signStrips('27 87 88 28 2a 8a',.54),/fold in sign stroke/);
assert.equal(signStrips('27 87 88 28 2a 8a',.435).length,5);
const loop=signStrips('31 71 82 89 7a 3a 29 22 31',.54);
assert.equal(loop.length,8);
for(const [j,[a,b,c,d]] of loop.entries()){
  const next=loop[(j+1)%loop.length];
  assert.deepEqual(b,next[0]);
  assert.deepEqual(c,next[3]);
  const length=Math.hypot(b[1]-a[1],b[0]-a[0]);
  const area=(b[0]-a[0])*(d[1]-a[1])-(b[1]-a[1])*(d[0]-a[0]);
  assert.ok(Math.abs(area/length-1.08)<1e-6);
}
assert.throws(()=>signStrips('21 21',.52),/empty sign stroke/);

// A configured clear pane without any faces used to write a zero-count
// accessor, which cannot be read by strict glTF importers.
const blank=retailMesh('empty',0,0,{panelOpacity:.26,meshopt:false});
const triangle=[[0,0,0],[0,1,0],[1,1,0]];
blank.face(triangle,0xffffff);
blank.face(triangle,[[0,0],[0,1],[1,1]]);
await assert.rejects(blank.finish(new Uint8Array()),/empty material batch empty-panes/);


const pair={detail:true,meshes:2,floors:40,tile:'-5_4'};
const sites=new Map([
  ['gongdeok-president-101',{...pair,index:216,center:[-2446.048,2409.306],address:[-2446,2409],
    landing:[2.761,2.573,152.5],inward:[-1,-.013]}],
  ['gongdeok-president-102',{...pair,index:214,center:[-2393.692,2375.171],address:[-2394,2375],
    landing:[0.979,0.393,148.56],inward:[.0064,-1]}],
]);
await checkFittedTowers(sites,'-3_2',({u,v,h,roof,dest,close,site,point,ray})=>{
  // Look at the rendered trim under each leaf, not just the search pin.
  // The pavement used to miss the lower end by more than 1.6 metres.
  const [,,,,x,z]=site.pin;
  const inward=point(...site.inward).sub(point(0,0)).normalize();
  const side=new Vector3(-inward.z,0,inward.x);
  const door=new Vector3(x,heightAt(x,z)+.77,z);
  const down=new Vector3(0,-1,0);
  for(let j=-2.5;j<3;j++){
    const pane=ray(door.clone().addScaledVector(side,.94*j),inward);
    const sill=ray(pane.addScaledVector(inward,-.015),down);
    close(sill.y,heightAt(sill.x,sill.z)+.121,.047);
  }
  close(dest.y,163.5);
  for(const sign of [-1,1]){
    for(const [radius,top] of [[22,43.1+25*(163.5-6.7-43.1)/32],
      [18,43.1+29*(163.5-6.7-43.1)/32],[15,156.8],[11,162.48]]){
      roof(u+sign*radius,v,h+top-163.5);
      roof(u,v+sign*radius,h+top-163.5);
    }
  }
  assert.equal(dest.y.toFixed(1),'163.5');
});
console.log('[PASS] Gongdeok: two entrances and a level pair of crowns');
