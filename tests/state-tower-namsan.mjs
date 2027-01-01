// Check the real worker fronts, both quality ranges and the roof walk
// at State Tower Namsan. The 9.6 m lobby keeps even the high rear sign.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {Vector3} from 'three';
import {heightAt} from '../scripts/bake-props.mjs';
import {signMount} from '../src/signs.js';
import {checkFittedTowers} from './helpers/fitted-towers.mjs';
import {checkRoofStairs} from './helpers/roof-stairs.mjs';

const id='state-tower-namsan';
const site={
  tile:'0_1',index:325,address:[430,700],center:[430,699.84284],
  surveyHeight:107,podium:9.6,hEst:0,detail:true,inward:[0,1],
  landing:[1.55,-1.5,107],floors:24,
};
const read=f=>readFileSync('public/'+f);
const en=JSON.parse(read('i18n/en.json'));
assert.equal(en['스테이트타워남산'],'State Tower Namsan');
assert.ok(gzipSync(read('models/heroes/'+id+'.glb')).length<196*1024);

// Original wall, distance along it and half-width. The two additional
// blade signs on Toegye-ro stay above their first-floor shop panels.
const displays=[
  ['에스씨케이컴퍼니',4,2.45,2.15],
  ['칸틴명동',4,6.3,1.35],
  ['카페죠샌드위치',4,9.95,1.95],
  ['헤이준쌀국수스테이트타',4,14.65,2.4],
  ['본우리반상명동스테이트',3,20.208,2.4],
  ['주유별장',1,27.776,1.35,29.626],
  ['그로브라운지',1,17.911,1.75,20.161],
  ['스테이트 타워 남산',1,22.411,2.4],
];
const down=new Vector3(0,-1,0);
await checkFittedTowers(new Map([[id,site]]),'0_0',ctx=>{
  const {point,coll,roof,close,ray}=ctx;
  const [,,,,X,Z]=site.pin;
  assert.deepEqual([X,Z],[450.003,677.791]);
  const walk=heightAt(X,Z);
  close(walk,48.7,.008);
  close(point(0,0).y,47.2,.008);
  for(const slots of [site.signs,site.brandedSigns]){
    assert.equal(slots.length,10);
    for(const [name,edge,t,width,blade] of displays){
      for(const floor of blade?[1,5]:[1]){
        const slot=slots.find(r=>r[8]===name && r[6]===floor);
        assert.ok(slot,name);
        const [f,u,w,,bottom,top,,cat]=slot;
        const {pts,porch}=f[11];
        assert.deepEqual(porch,[X,Z,3.2]);
        close(f[0],pts[2*edge]);
        close(f[1],pts[2*edge+1]);
        close(u,floor===5?blade:t);
        close(w,floor===5?.3:width);
        close(signMount(slot),edge===3 || floor===5 ? .08 : .11);
        assert.equal(cat,name==='스테이트 타워 남산'?4:0);
        if(floor===5){
          assert.ok(top+.5<=f[5],name);
          continue;
        }
        close(top,edge===4?54.767:edge===3?55.482:52.425,.012);
        const x=f[0]+f[8]*u+f[6]*.97,z=f[1]+f[9]*u+f[7]*.97;
        const y=heightAt(x,z);
        assert.ok(bottom-y>2.7 && bottom-y<3.8,name);
        assert.ok(!coll.push({x,z},.34,y+.55),name);
      }
    }
  }

  // The two leaves meet on the slope. Test the brass handles as well
  // as the glass and the two returns of the adjacent revolving door.
  const dir=point(0,1).sub(point(0,0)).normalize();
  const side=new Vector3(dir.z,0,-dir.x);
  const at=(a,d,h)=>new Vector3(X,walk+h,Z).addScaledVector(side,a).addScaledVector(dir,d);
  const projection=a=>{
    const p=at(a,-1.4,1.36);
    return 2.6-ray(p,dir).distanceTo(p);
  };
  for(const sign of [-1,1]){
    for(const a of [.19,.57,.94]){
      const p=at(a*sign,.9,.54);
      close(ray(p,down).y,heightAt(p.x,p.z)+.068,.012);
    }
    close(projection(.57*sign),.26,.012);
    close(projection(.19*sign),.401,.012);
    const p=at(2.7*sign,-.85,2.53);
    close(ray(p,new Vector3(0,1,0)).y,walk+4,.049);
  }
  close(projection(3.16),.5,.025);
  for(const x of [2.73,3.59])close(projection(x),1.34,.035);

  // The limestone screen is angled in plan. Unlit recessed glazing,
  // pier faces and the central media plane have different depths.
  const front=(a,h)=>{
    const p=point(a,-22,h);
    return 22-18.55-ray(p,dir).distanceTo(p);
  };
  for(const bay of [2,8,22,28]){
    const x=-16.65+1.55*bay;
    close(front(x,17.4),.338+.74*bay/30,.012);
    close(front(x+.775,17.4),0,.012);
  }
  close(front(7.375,10.65+(2+29/6)*4.15+.34),.08,.011);

  const deck=101.95;
  checkRoofStairs(ctx,[8.22,-1.5],[1,0],deck);
  for(const x of [-10.71,21.33])roof(x,-12.67,deck+1.78);
  roof(4,14.86,deck+.72);
  // The route beyond the last tread passes both fans and comes back
  // behind the landing. Neither a railing nor a planter may sever it.
  const path=[[19.94,-1.5],[24.71,-1.5],[24.71,7.66],[-11.94,7.66],
    [-11.94,-8.28],[24.71,-8.28],[24.71,-1.5]];
  for(let i=1;i<path.length;i++){
    const [a,b]=path[i-1],[x,z]=path[i],n=Math.ceil(Math.hypot(x-a,z-b)/.28);
    for(let j=0;j<=n;j++){
      const p=point(a+(x-a)*j/n,b+(z-b)*j/n,deck);
      close(coll.roofAt(p.x,p.z,Infinity),p.y);
      assert.ok(!coll.push(p,.35,p.y+.5),'blocked service walk');
    }
    roof(x,z,deck);
  }
});
