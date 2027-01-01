// Run after scripts/gen-hana-securities.mjs --write.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {Vector3} from 'three';
import {heightAt} from '../scripts/bake-props.mjs';
import {roofStop} from '../public/interact/city-interact.js';
import {signMount} from '../src/signs.js';
import {checkFittedTowers} from './helpers/fitted-towers.mjs';
import {checkRoofStairs} from './helpers/roof-stairs.mjs';

const id='hana-securities-yeouido';
const site={
  tile:'-10_9',index:39,address:[-4955,4862],center:[-4954.8571,4861.7072],
  detail:true,surveyHeight:110.6,floors:23,landing:[-2,1,110.6],
  inward:[-.9999931531,-.0037005046],porch:[-4929.24,4842.871,6.15],
};
const labels=JSON.parse(readFileSync('public/data/tower-names.json'));
assert.ok(!labels.some(r=>r[7]==='하나금용투자빌딩' && Math.hypot(r[0]+4955.8,r[1]-4864)<.2));
assert.ok(gzipSync(readFileSync('public/models/heroes/'+id+'.glb')).length<196*1024);

const up=new Vector3(0,1,0),down=new Vector3(0,-1,0),bands=[];
await checkFittedTowers(new Map([[id,site]]),'-5_4',ctx=>{
  const {coll,point,roof,ray,close}=ctx;
  const [,,,,X,Z]=site.pin;
  assert.deepEqual([X,Z],site.porch.slice(0,2));

  // Preserve the two street records including the spelling of the old
  // building plaque. Both are on edge six, separate from the main door.
  for(const slots of [site.signs,site.brandedSigns]){
    assert.equal(slots.length,2);
    for(const [label,floor,cat,t,w] of [
      ['갤러리 치과',1,2,31.098,1.75],['하나금용투자빌딩',7,5,21.118,1.85],
    ]){
      const it=slots.find(r=>r[6]===floor && r[8]===label);
      assert.ok(it,label);
      const [f,u,width,,lo]=it;
      assert.deepEqual(f[11].porch,site.porch);
      close(f[0],f[11].pts[12]);
      close(f[1],f[11].pts[13]);
      close(u,t);
      close(width,w);
      close(signMount(it),.10);
      assert.equal(it[7],cat);
      const x=f[0]+f[8]*u+f[6]*1.27,z=f[1]+f[9]*u+f[7]*1.27,y=heightAt(x,z);
      assert.ok(lo-y>1.8 && lo-y<7,label);
      assert.ok(!coll.push({x,z},.34,y+.6),label);
    }
  }
  const walk=heightAt(X,Z);
  close(point(0,0).y,17.16,.008);
  const inward=point(...site.inward).sub(point(0,0)).normalize();
  const side=new Vector3(inward.z,0,-inward.x);
  const at=(a,d,y)=>new Vector3(X,y,Z).addScaledVector(inward,d).addScaledVector(side,a);
  const grade=p=>heightAt(p.x,p.z);
  const sill=grade(at(0,.884,0)),marks=[];
  // From the sidewalk to each leaf. Check sloping sills, individual
  // pulls and the two etched bands without relying on a colour sample.
  for(let i=-3;i<3;i++){
    const a=(i+.5)*1.083;
    for(let j=-35;j<=2;j++){
      const p=at(a,j*.25,walk);
      assert.ok(!coll.push(p,.35,grade(p)+.6),'approach to door '+i);
    }
    const step=at(a,.9,sill+.44);
    close(ray(step,down).y,grade(step)+.07,.014);
    const depth=(s,h)=>{
      const p=at(s,0,sill+h);
      return ray(p,inward).distanceTo(p);
    };
    const glass=depth(a,1.5);
    close(glass,.932,.009);
    close(glass-depth(a,1.22),.02,.008);
    marks.push(glass-depth(a,1.295));
    const grip=i%2===0?(i+1)*1.083-.165:i*1.083+.165;
    close(depth(grip,1.51),.798,.009);
  }
  bands.push(marks);
  const low=walk+4.27-.494;
  for(const a of [-3,0,3]){
    const p=at(a,0,walk+2);
    close(ray(p,up).y,low+.044,.012);
    assert.ok(!coll.push(p,.31,low-.08));
    assert.ok(coll.push(p,.31,low+.08));
  }
  const lip=at(.353,-2.18,low+.017);
  close(ray(lip,inward.clone().multiplyScalar(-1)).distanceTo(lip),.24,.009);
  // At eye height on path 46 the bottom of the entire nameplate
  // must be visible over the canopy. A lower mount hides the text.
  for(const a of [-1.82,0,1.82]){
    const eye=at(a,-8.8,0);
    eye.y=grade(eye)+1.55;
    const target=at(a,.854,walk+4.27+2.33);
    const hit=ray(eye,target.clone().sub(eye).normalize());
    assert.ok(hit.distanceTo(target)<.012,'canopy hides sign');
  }

  // Paired discs, recessed centres and the continuity of twenty
  // horizontal bands on the northeast elevation.
  const front=(z,y)=>{
    const p=point(36,z,y);
    return ray(p,point(35,z,y).sub(p).normalize()).distanceTo(p);
  };
  for(const z of [-11.285,13.175]){
    close(front(z,99.69),4.98,.009);
    for(const dz of [-2.6,2.6])close(front(z+dz,99.69),4.88,.009);
  }
  for(let i=1;i<=20;i++){
    const y=11.36+i*(104.6-11.36)/21;
    close(front(3.92,y+1.3)-front(3.92,y),.147,.009);
  }
  checkRoofStairs(ctx,[6.16,1],[1,0],104.6);
  for(const z of [-13.1,15.2])roof(-2.3,z,108.35);
  for(const z of [-9.8,11.7])roof(-21.18,z,106.46);
  for(const x of [-25,-16,22]){
    roof(x,1,104.6);
    const p=point(x,1,105.3);
    assert.equal(roofStop(coll,p.x,p.z,p.y),undefined);
  }
});
assert.ok(bands.some(row=>row.every(n=>Math.abs(n)<.004)));
assert.ok(bands.some(row=>row.every(n=>Math.abs(n-.02)<.008)));
console.log('[PASS] Hana Securities Building, shops, six doors, roundels and roof access');
