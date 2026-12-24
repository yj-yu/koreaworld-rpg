// Keep A's survey and pin independent of the Samsung SDS west lobby.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {Vector3} from 'three';
import {heightAt} from '../scripts/bake-props.mjs';
import {checkFittedTowers} from './helpers/fitted-towers.mjs';
import {checkRoofStairs} from './helpers/roof-stairs.mjs';

const id='jamsil-sds-east';
const site={
  tile:'21_11',index:29,surveyHeight:105,address:[10887,5548],
  center:[10878.88,5536.41],landing:[-23.5,-13.9,129.8],
  inward:[1,.001966],floors:30,detail:true,
};
assert.ok(gzipSync(readFileSync('public/models/heroes/'+id+'.glb')).length<196*1024);

function inspect(ctx){
  const {site,roof,point,coll,close,ray}=ctx;
  const down=new Vector3(0,-1,0),up=new Vector3(0,1,0);
  assert.deepEqual(site.pin,[10887,5548,130,'향군타워',10845.045,5550.817]);
  assert.equal(site.signs.length,0);
  assert.equal(site.brandedSigns.length,0);

  // Keep the public path open past both pools and all four piers.
  for(let z=-33;z<=5;z++){
    const p=point(-41.5,z);
    assert.ok(!coll.push(p,.35,heightAt(p.x,p.z)+.5),'arcade at '+z);
  }
  for(const [z,h] of [[-25.12,3.09],[-2.56,2.78]]){
    const p=point(-39.31,z,h);
    close(ray(point(-39.31,z,5),down).y,p.y,.04);
    assert.ok(p.y>heightAt(p.x,p.z)+.23);
  }
  const east=point(1,0).sub(point(0,0)).normalize();
  const west=point(-1,0).sub(point(0,0)).normalize();
  for(const [h,x] of [[12.1,-38.545],[15.4,-38.316]]){
    const q=ray(point(-43,2.93,h),east);
    close(q.distanceTo(point(x,2.93,h)),0,.02);
  }

  // All four floors look into the garden. The ground floor of the
  // opening has a projecting lounge, with offices above it.
  for(const h of [111,114.8,118.6,122.6]){
    const x=h===111?-6.39:-6.68;
    close(ray(point(11,-14.5,h),west).distanceTo(point(x,-14.5,h)),0,.03);
  }
  for(const x of [-4,2,8,14]){
    const p=point(x,-14.5,109.15);
    close(ray(point(x,-14.5,120),down).y,p.y,.03);
    close(coll.roofAt(p.x,p.z,p.y),p.y);
    assert.ok(!coll.push(p,.35,p.y+.5));
    close(ray(point(x,-14.5,120),up).y,point(x,-14.5,124.35).y,.05);
  }

  checkRoofStairs(ctx,[-14.33,-19.2],[1,0],125.4);
  for(const x of [-2.99,10.21])roof(x,-13.9,127.74);
  for(const x of [1,14])roof(x,-18.2,125.4);
  // The four sloping arrays each have four distinct support heights.
  for(const x of [-25,5])for(const z of [-30.54,-1.69])for(let j=0;j<4;j++){
    const t=z+1.09*(j+.5);
    roof(x,t,126.218-j*.16);
  }
}

await checkFittedTowers(new Map([[id,site]]),'10_5',inspect);
