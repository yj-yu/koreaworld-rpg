// The existing three addresses keep their search positions and individual lifts.
import {Vector3} from 'three';
import {heightAt} from '../scripts/bake-props.mjs';
import {roofStop} from '../public/interact/city-interact.js';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {checkSills} from './helpers/door-sills.mjs';
import {checkFittedTowers} from './helpers/fitted-towers.mjs';

const sites=new Map([
  ['seoul-forest-sharp-101',{
    detail:true,tile:'10_2',index:333,center:[5479.884,1033.358],address:[5490,1035],
    landing:[-8,6,150],inward:[-0.978,-0.208],floors:42,
  }],
  ['seoul-forest-sharp-102',{
    detail:true,tile:'10_2',index:334,center:[5491.589,1106.184],address:[5498,1108],
    landing:[-5,4,147],inward:[-0.976,-0.217],floors:40,
  }],
  ['seoul-forest-sharp-103',{
    detail:true,tile:'10_2',index:338,center:[5496.411,1180.326],address:[5504,1182],
    landing:[-6,5,144],inward:[-0.978,-0.209],floors:38,
  }],
]);
const catalog=JSON.parse(readFileSync('public/data/landmarks-meta.json'));
for(const [id,site] of sites){
  const data=readFileSync('public/models/heroes/'+id+'.glb');
  assert.ok(data.length<=440000 && gzipSync(data).length<194*1024);
  const meta=catalog.meta.find(t=>t.id===id);
  const top=site.landing[2]-5.44;
  site.skin=meta.coll.find(t=>t.pts.length===19&&Math.abs(t.h-top)<.01).pts;
}
const data=JSON.parse(readFileSync('public/chunks/manifest.json'));
for(const [name,x,z,h] of [
  ['서울숲 더샵 101동',5490,1035,150],
  ['서울숲 더샵 102동',5498,1108,147],
  ['서울숲 더샵 103동',5504,1182,144],
]){
  const pins=data.namedBuildings.filter(row=>row[0]===x&&row[1]===z);
  assert.equal(pins.length,1);
  assert.deepEqual(pins[0].slice(0,4),[x,z,h,name]);
}
// A resident can cross both joins even though one end is over a
// 4.5 m higher lot. Each half has its own render and collision mesh.
await checkFittedTowers(sites,'5_1',({site,coll,close,checkProbes,ray,point,h})=>{
  checkSills(sites,site,point,ray,2);
  const y=37.82,down=new Vector3(0,-1,0);
  // Window reveals and curved cladding must stay close to the
  // original nineteen-sided body, including at reduced quality.
  function wall(side,t,Y){
    const [x,z]=site.skin[side],[u,v]=site.skin[side+1];
    const outward=point(v-z,x-u).sub(point(0,0)).normalize();
    const at=d=>point(x+t*(u-x),z+t*(v-z),Y).addScaledVector(outward,d);
    return {at,outward,length:Math.hypot(v-z,u-x)};
  }
  for(const [side,t,depth] of [[12,.237,-.098],[12,.642,0],[6,.31,-.13],[2,.375,null]]){
    const {at,outward,length}=wall(side,t,h-37);
    const p=at(1.2),d=depth??length*.104*.875;
    close(ray(p,outward.clone().negate()).distanceTo(p),1.2-d,.012);
    assert.ok(!coll.push(p,.35,p.y));
    assert.ok(coll.push(at(.069),.35,p.y));
  }
  // Both directions of the slope occur along the six entrances.
  // Check the paving from the threshold to the edge of the canopy.
  for(const [side,half] of [[13,3.08],[15,3.74]]){
    const {length}=wall(side,.5,0);
    for(let j=-4;j<=4;j++){
      const {at}=wall(side,.5+(half-.09)*j/(4*length),0);
      for(const d of [.62,1.17,1.76,2.49,3.35]){
        const p=at(d),ground=heightAt(p.x,p.z);
        const paving=ray(p.setY(ground+.45),down);
        close(paving.y,ground+.013,.005);
        if(d>=1.17&&Math.abs(j)<=3)assert.ok(!coll.push(p,.35,ground+.42));
      }
    }
  }
  // The service crown rises higher than the pale main front, both
  // below the existing lift landing. Neither changes its height.
  for(const [side,offset] of [[3,.16],[9,2.52]]){
    const {at}=wall(side,.314,h+1);
    const p=at(-.071);
    close(ray(p,down).y,p.y-1-offset,.009);
  }
  for(const side of [4,11,14]){
    const {at,outward,length}=wall(side,.375,h-5.44+.22);
    const p=at(1.2),radius=length*(side===11?.052:.104);
    close(ray(p,outward.negate()).distanceTo(p),1.2-radius*.875,.011);
  }
  const i=[333,334,338].indexOf(site.index);
  const [a,b,dx,dz,tx,tz]=[
    [5473.202,1053.912,.4204,-.9073,5497.8,1062],
    [5485.074,1126.772,.4116,-.9113,5506.04,1137],
    [5489.63,1200.852,.4294,-.9031,5510.12,1212.46],
  ][i];
  const origin=new Vector3(a,heightAt(a,b)+1.55,b);
  const ride=roofStop(coll,a,b,origin.y);
  assert.equal(ride?.n,4);
  close(ride.x,tx);
  close(ride.z,tz);
  close(ride.top,37.844);
  checkProbes(coll,origin,new Vector3(dx,0,dz),ride);
  // The terrace landing is in front of its own fourth floor door.
  const exit=new Vector3(tx-3.61,y,tz);
  close(coll.roofAt(exit.x,exit.z,y+4),y+3.62,.005);
  close(ray(exit.clone().setY(y+5),down).y,y+3.62,.006);
  assert.ok(coll.push(exit,.28,y+1.52));
  for(let j=0;j<=5;j++)assert.ok(!coll.push(new Vector3(tx-.88+j*.52,y,tz),.36,y+.57));
  // Follow the paved route from the terrace door to the eastern walk.
  const curb=[5513.684,5514.416,5511.696][i];
  for(const offset of [-.7,0,.7])for(let x=tx-1.32;x<curb+1.82;x+=.34){
    const p=new Vector3(x,y+.54,tz+offset);
    const surface=ray(p,down).y;
    assert.ok([.022,.032].some(d=>Math.abs(surface-y-d)<.004),'terrace doorway gap');
    assert.ok(!coll.push(p,.36,p.y));
  }
  // The following block owns the backing of each cross-lot joint.
  // Its upper and lower faces span the rounding error of both meshes.
  if(i>0){
    const [west,east,z]=i===1?[5457,5521.5,1070]:[5470,5520.7,1143.7];
    const up=new Vector3(0,1,0);
    for(let j=1;j<20;j++){
      const x=west+(east-west)*j/20;
      close(ray(new Vector3(x,y+.15,z-.01),down).y,y-.018,.005);
      close(ray(new Vector3(x,30.23,z-.01),up).y,30.34+.018,.005);
    }
  }
  // The south part of the mall crosses a street tile boundary.
  const path=[
    [[5497,1007],[5501,1015],[5509,1036],[5514,1053],[5516.8,1070]],
    [[5516.8,1070],[5519,1086],[5519,1102],[5517,1123],[5516,1143.7]],
    [[5516,1143.7],[5517,1159],[5518,1180],[5517,1195],[5515,1209],[5512,1215]],
  ][i];
  function deck(x,z){
    const p=new Vector3(x,y,z);
    // The walking surface, raised paving (22 mm) and joints (32 mm)
    // share a flat collision plane. Reject a missing strip of deck.
    const surface=ray(p.clone().setY(y+5),down).y;
    assert.ok([0,.022,.032].some(d=>Math.abs(surface-y-d)<.004),'unexpected finish at '+x+', '+z);
    close(coll.roofAt(x,z,y+.4),y,.006);
    assert.ok(!coll.push(p,.35,y+.4),'blocked deck '+x+', '+z);
    assert.ok(coll.push(p,.35,y-.12));
  }
  for(let j=1;j<path.length;j++){
    const [x,z]=path[j-1],[X,Z]=path[j];
    for(let v=z+.037;v<Z;v+=.51){
      const u=x+(X-x)*(v-z)/(Z-z);
      for(let off of [-.85,0,.85])deck(u+off,v);
      // Standing beneath a floor must not reveal a lift to that floor.
      assert.equal(roofStop(coll,u,v,heightAt(u,v)+1.55),undefined);
    }
    deck(X,Z-.025);
  }
},['5_0']);
console.log('[PASS] Haengdang, three roofs and a continuous shopping terrace');
