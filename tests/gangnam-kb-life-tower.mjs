import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {Vector3} from 'three';
import {heightAt} from '../scripts/bake-props.mjs';
import {checkFittedTowers} from './helpers/fitted-towers.mjs';
import {checkRoofStairs} from './helpers/roof-stairs.mjs';

const id='gangnam-kb-life-tower';
const site={
  tile:'9_16',index:236,surveyHeight:99.4,center:[4771.1933,8487.3423],
  address:[4771,8487],landing:[-10.11,-3.93,99.4],inward:[1,-1],
  floors:22,detail:true,
};
const bytes=readFileSync('public/models/heroes/'+id+'.glb');
assert.ok(gzipSync(bytes).length<196*1024);
const down=new Vector3(0,-1,0),up=new Vector3(0,1,0);

function entrance({site,point,ray,close,coll}){
  assert.deepEqual(site.pin,[4771,8487,99,'KB라이프타워',4754.658,8499.106]);
  for(const signs of [site.signs,site.brandedSigns]){
    assert.equal(signs.length,4);
    const labels=f=>signs.filter(row=>row[6]===f).map(row=>row[8]).sort();
    assert.deepEqual(labels(1),['아티제','한국시세이도']);
    assert.deepEqual(labels(7),['푸르덴셜타워']);
    assert.deepEqual(labels(5),['한국시세이도']);
  }
  const [,,,,x,z]=site.pin,grade=heightAt(x,z);
  const dir=point(1,-1).sub(point(0,0)).normalize();
  const at=(t,d,h)=>point(-10.11-(12.02+d+t)*Math.SQRT1_2,
    -3.93+(12.02+d-t)*Math.SQRT1_2).setY(grade+h);
  for(const t of [-1.761,-.587,.587,1.761]){
    close(ray(at(t,5,1.55),dir).distanceTo(at(t,.232,1.55)),0,.011);
    close(ray(at(t,1.36,1.55),up).y,grade+3.77,.046);
    for(const [d,y] of [[1.587,.092],[1.053,.184],[.57,.276]]){
      const p=at(t,d,.58);
      close(ray(p,down).y,grade+y,.008);
      close(coll.roofAt(p.x,p.z,p.y),grade+y);
    }
  }
  for(const t of [-3.59,3.59]){
    const p=at(t,1.97,1.33);
    assert.ok(coll.push(p,.35,p.y));
    close(ray(at(t,4,1.33),dir).distanceTo(at(t,2.216,1.33)),0,.012);
  }
  // Reach the door across the seam with 9_17. These starts follow
  // the inside edges of NGII footways A4234B525033 and A4242B150012.
  for(const [a,b] of [[-17.51,14.154],[-19.505,14.169]]){
    const target=at(0,1.52,0);
    for(let i=0;i<=64;i++){
      const p=point(a,b).lerp(target,i/64);
      assert.ok(!coll.push(p,.35,heightAt(p.x,p.z)+.5));
    }
  }
}

function elevations({point,ray,close}){
  // Check each exposed chord of the cylinder at the three setbacks.
  for(const [y,r] of [[13.32,11.78],[45,11.36],[88.66,10.09]]){
    const d=r*Math.cos(Math.PI/28);
    for(let i=0;i<7;i++){
      const a=Math.PI/2+(i+.5)*Math.PI/14,x=Math.cos(a),z=Math.sin(a);
      const at=q=>point(-10.11+q*x,-3.93+q*z,y);
      close(ray(at(d+4),at(0).sub(at(d)).normalize()).distanceTo(at(d)),0,.029);
    }
  }
  const north=point(0,-1).sub(point(0,0)).normalize();
  for(const [x,z] of [[-7,9.09],[7,11.15],[17,11.57],[28,11.06],[32,10.63]]){
    const panel=ray(point(x,20,45),north),fin=ray(point(x,20,48.243),north);
    close(panel.distanceTo(point(x,z,45)),0,.03);
    close(fin.distanceTo(point(x,z+.325,48.243)),0,.018);
  }
}

function inspect(ctx){
  const {u,v,h,point,close,coll,roof}=ctx;
  entrance(ctx);
  elevations(ctx);
  const deck=90.64;
  checkRoofStairs(ctx,[-2.149,-1.608],[.96,.28],deck);
  for(const x of [15.3,27.3])roof(x,-5.54,98.8);
  // Walk from the circular landing to the top nosing. At the foot,
  // reach the south parapet and both seating bays without jumping.
  for(const [x,z,X,Z,y] of [
    [u,v,-2.32,-1.658,h],[17.72,4.187,19,8.932,deck],
    [19,8.932,5,8.68,deck],[19,8.932,28.1,8.86,deck],
  ]){
    for(let j=0;j<=80;j++){
      const p=point(x+j*(X-x)/80,z+j*(Z-z)/80,y);
      close(coll.roofAt(p.x,p.z,Infinity),p.y);
      assert.ok(!coll.push(p,.35,p.y+.5));
    }
    roof(X,Z,y);
  }
  const rim=point(17,10.29,deck);
  assert.ok(coll.push(rim,.35,rim.y+.5));
}

await checkFittedTowers(new Map([[id,site]]),'4_8',inspect);
