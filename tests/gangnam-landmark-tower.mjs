import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {Vector3} from 'three';
import {heightAt} from '../scripts/bake-props.mjs';
import {checkFittedTowers} from './helpers/fitted-towers.mjs';
import {checkRoofStairs} from './helpers/roof-stairs.mjs';

const id='gangnam-landmark-tower';
const site={
  tile:'9_16',index:235,surveyHeight:112.1,center:[4741.8,8417.25],
  address:[4742,8417],landing:[5.38,.03,112.1],inward:[1,-.000769],
  floors:23,detail:true,
};
const bytes=readFileSync('public/models/heroes/'+id+'.glb');
assert.ok(gzipSync(bytes).length<196*1024);
const down=new Vector3(0,-1,0),up=new Vector3(0,1,0);

function street({site,point,ray,close,coll}){
  assert.deepEqual(site.pin,[4742,8417,112,'랜드마크타워',4717.533,8418.561]);
  // Keep all eleven original businesses, the name plaque and the
  // five projecting signs when the bank switches to a wider board.
  const shops=['다날에프앤비','플라워룩소','오비에프산업','알플러스오피스리미티드','대주회계사무소',
    '이노션','성진회계사무소','밸런스택스컨설팅그룹','라인볼링장','우리은행','휴레이포지티브'];
  const blades=['다날에프앤비','플라워룩소','오비에프산업','성진회계사무소','라인볼링장'];
  for(const plan of [site.signs,site.brandedSigns]){
    const labels=floor=>plan.filter(row=>row[6]===floor).map(row=>row[8]).sort();
    assert.deepEqual(labels(1),shops.slice().sort());
    assert.deepEqual(labels(5),blades.slice().sort());
    assert.deepEqual(labels(7),['랜드마크타워']);
  }

  const [,,,,x,z]=site.pin;
  const grade=heightAt(x,z);
  const east=point(1,0).sub(point(0,0)).normalize();
  // The bank-side aisle stays open beside all six arcade columns.
  for(let t=-16;t<=16;t+=.25){
    const p=point(-26.36,t);
    assert.ok(!coll.push(p,.35,heightAt(p.x,p.z)+.5));
  }
  // Each door leaf is a real surface. Check the back of the canopy,
  // the two nosings and their bearing levels at each approach.
  for(const offset of [-1.935,-.645,.645,1.935]){
    const v=-7.208+offset,wall=-22.214+.000769*(v-17.142);
    const p=point(-27,v).setY(grade+1.55);
    const pane=point(wall-.264,v).setY(p.y);
    close(ray(p,east).distanceTo(pane),0,.012);
    close(ray(point(wall-1.2,v).setY(p.y),up).y,grade+3.507,.027);
    for(const [d,rise] of [[.887,.102],[.535,.204]]){
      const tread=point(wall-d,v).setY(grade+.53);
      close(ray(tread,down).y,grade+rise,.014);
      close(coll.roofAt(tread.x,tread.z,tread.y),grade+rise,.006);
    }
  }
}

function profile({point,ray,close,roof,coll}){
  const east=point(1,0).sub(point(0,0)).normalize();
  const west=point(-1,0).sub(point(0,0)).normalize();
  const bow=i=>-19.788-1.58*i*(8-i)/16;
  // Follow each chord from the street. Sample between the uprights.
  for(let i=0;i<8;i++){
    const v=16.3-32.19*(i+.44)/8;
    const x=.56*bow(i)+.44*bow(i+1);
    close(ray(point(-29,v,45.26),east).distanceTo(point(x,v,45.26)),0,.024);
  }
  close(ray(point(-29,1.17,8.36),east).distanceTo(point(-19.303,1.17,8.36)),0,.024);
  close(ray(point(28,7.32,35.65),west).distanceTo(point(20.859,7.32,35.65)),0,.024);

  // Check the open bay through all three reduced plates. The slab
  // above it must not turn into the floor when walking in the recess.
  for(const z of [-1.29,.145,1.38]){
    const p=point(19.19,z,82.8),floor=point(19.19,z,79.954);
    close(ray(p,down).y,floor.y,.024);
    close(ray(p,up).y,point(19.19,z,93.727).y,.024);
    close(coll.roofAt(p.x,p.z,p.y),floor.y);
    assert.ok(!coll.push(p,.35,p.y));
    for(const y of [82.8,86.66,91.4]){
      const rear=y===82.8?17.554:17.53;
      close(ray(point(19.19,z,y),west).distanceTo(point(rear,z,y)),0,.024);
    }
  }
  for(const z of [-9,0,9])roof(18.75,z,102.909);
}

function inspect(ctx){
  const {u,v,h,point,close,coll,roof}=ctx;
  street(ctx);
  profile(ctx);
  const deck=107.5;
  checkRoofStairs(ctx,[-2.4,4.82],[-1,0],deck);
  for(const z of [-11.78,11.78])roof(5,z,109.67);
  // Connect the lift to the first tread, then the last tread to
  // the outlook. The coping on the curved edge must stop a walker.
  for(const [x,z,X,Z,y] of [
    [u,v,u,4.82,h],[u,4.82,-1.86,4.82,h],
    [-13.51,4.82,-18.91,4.82,deck],[-18.91,4.82,-18.91,-9.33,deck],
  ]){
    const n=Math.ceil(Math.hypot(X-x,Z-z)/.21);
    for(let i=0;i<=n;i++){
      const p=point(x+i*(X-x)/n,z+i*(Z-z)/n,y);
      close(coll.roofAt(p.x,p.z,Infinity),p.y);
      assert.ok(!coll.push(p,.35,p.y+.5));
    }
    roof(X,Z,y);
  }
  const edge=point(-20.96,.205,deck);
  assert.ok(coll.push(edge,.35,edge.y+.5));
}

await checkFittedTowers(new Map([[id,site]]),'4_8',inspect);
