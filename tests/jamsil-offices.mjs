// Compare the two fitted parcels against the streamed shops and terrain.
// Run in one world so each entrance has to resolve its own landing.
import assert from 'node:assert/strict';
import {checkRoofStairs} from './helpers/roof-stairs.mjs';
import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {Vector3} from 'three';
import {heightAt} from '../scripts/bake-props.mjs';
import {roofStop} from '../public/interact/city-interact.js';
import {signMount} from '../src/signs.js';
import {checkFittedTowers} from './helpers/fitted-towers.mjs';

const sites=new Map([
  ['jamsil-sds-west',{
    index:6,address:[10807,5573],center:[10807.45,5573.05],base:18.8,
    landing:[8.53,-.15,129.7],floors:30,inward:[.040842081448,.99916561409],
    porch:[10799.105,5551.457,3.2],first:[10771,5565.5],
    old:[10806.9,5572.6,'향군타워'],
    shops:[['MG삼성SDS새마을금',2,37.604,2.4]],
  }],
  ['jamsil-tower-730',{
    index:24,address:[10679,5625],center:[10679.075,5624.98],base:19.19,
    landing:[3.65,.9,120],floors:27,inward:[.9999743736,-.00715906],
    porch:[10658.519,5637.721,3.2],first:[10713.5,5653.3],
    old:[10681,5628.2,'타워730'],
    shops:[['파파낙지',7,12.775,1.35,14.625],['송추가마골',7,6.523,1.55,8.573],
      ['바스버거',1,7.787,1.35,5.937]],
  }],
]);
const labels=JSON.parse(readFileSync('public/data/tower-names.json'));
for(const [id,site] of sites){
  site.tile='21_11';
  site.surveyHeight=site.landing[2];
  site.detail=true;
  const [x,z,name]=site.old;
  assert.ok(!labels.some(r=>r[7]===name && Math.hypot(r[0]-x,r[1]-z)<.2));
  assert.ok(gzipSync(readFileSync('public/models/heroes/'+id+'.glb')).length<196*1024,id);
}

const up=new Vector3(0,1,0),down=new Vector3(0,-1,0);
const bands=new Map();
await checkFittedTowers(sites,'10_5',ctx=>{
  const {site,point,coll,roof,ray,close}=ctx;
  const sds=site.index===6;
  if(sds)checkRoofStairs(ctx,[-.26,0],[-1,0],126.2);
  else checkRoofStairs(ctx,[-4.5,.4],[-1,0],117.51);
  const [,,,,X,Z]=site.pin;
  assert.deepEqual([X,Z],site.porch.slice(0,2));
  const walk=heightAt(X,Z);
  close(point(0,0).y,site.base,.008);
  // Keep the existing wall, search destination and sign category in
  // both atlas modes. Test that a pedestrian can stand by every tenant.
  for(const slots of [site.signs,site.brandedSigns]){
    assert.equal(slots.length,sds?1:6);
    for(const [name,edge,t,w,blade] of site.shops){
      for(const fl of blade?[1,5]:[1]){
        const it=slots.find(r=>r[8]===name && r[6]===fl);
        assert.ok(it,name);
        const [f,u,hw,,lo,hi,,category]=it;
        const {pts,porch}=f[11];
        assert.deepEqual(porch,site.porch);
        for(let k=0;k<2;k++){
          close(pts[k],site.first[k]);
          close(f[k],pts[2*edge+k]);
        }
        assert.equal(category,sds?5:0);
        close(u,fl===5?blade:t);
        close(hw,fl===5?.3:w);
        close(signMount(it),sds?0:fl===5?.05:.08);
        if(fl===5){
          assert.ok(hi+.5<=f[5]+f[21],name);
          continue;
        }
        const x=f[0]+f[8]*u+f[6]*1.27,z=f[1]+f[9]*u+f[7]*1.27;
        const ground=heightAt(x,z);
        assert.ok(lo-ground>1.8 && lo-ground<7,name);
        assert.ok(!coll.push({x,z},.34,ground+.6),name);
      }
    }
  }

  const inward=point(...site.inward).sub(point(0,0)).normalize();
  const side=new Vector3(inward.z,0,-inward.x);
  const at=(a,d,y)=>new Vector3(X,y,Z).addScaledVector(inward,d).addScaledVector(side,a);
  const grade=p=>heightAt(p.x,p.z);
  const sill=grade(at(0,.9,0)),width=sds?1.054:1.124;
  // Six sloping thresholds. Probe just outside the kick plate and
  // between each pull and the glass, including the two outer leaves.
  const marks=[];
  for(let i=-3;i<3;i++){
    const a=(i+.5)*width;
    for(let d=-4;d<=.5;d+=.25){
      const p=at(a,d,walk);
      assert.ok(!coll.push(p,.34,grade(p)+.6),'blocked approach '+a);
    }
    const step=at(a,.9,sill+.5);
    close(ray(step,down).y,grade(step)+.072,.012);
    const depth=h=>{
      const p=at(a,0,sill+h);
      return ray(p,inward).distanceTo(p);
    };
    const glass=depth(1.4);
    close(glass,.94,.009);
    close(glass-depth(1.2),.014,.007);
    marks.push(glass-depth(1.25));
    const grip=i%2===0?(i+1)*width-.143:i*width+.143;
    let span=.16;
    for(const sign of [-1,1]){
      const p=at(grip+sign*.08,.855,sill+1.51);
      span-=ray(p,side.clone().multiplyScalar(-sign)).distanceTo(p);
    }
    close(span,.052,.009);
  }
  // The second etched band belongs to the detailed draw range only.
  if(!bands.has(site))bands.set(site,[]);
  bands.get(site).push(marks);
  const low=walk+(sds?3.83:4);
  for(const a of [-3,0,3]){
    const p=at(a,0,walk+2);
    close(ray(p,up).y,low+.028,.018);
    assert.ok(!coll.push(p,.31,low-.08));
    assert.ok(coll.push(p,.31,low+.08));
  }
  const distance=(a,b)=>ray(a,b.sub(a).normalize()).distanceTo(a);

  if(sds){
    // The stone ribbons cross six panes and leave the seventh open.
    // Follow the moving gap on the east wall up to the garden.
    const east=(bay,y)=>{
      const z=-19+bay*38.13/25;
      return distance(point(30,z,y),point(29,z,y));
    };
    for(let j=1;j<=23;j++){
      const y=10+4.15*j-.72;
      close(east(6.5-j%3,y)-east(2.4,y),.46,.012);
    }
    // A finite ceiling on roofAt selects the terrace below the lid.
    // Pass behind the planter and stop against the trunk and the rail.
    const garden=105.45;
    for(let x=-27;x<=-13;x+=.5){
      const p=point(x,8,garden+.67);
      const top=point(0,0,garden+(x< -26.31?0:.146)).y;
      close(coll.roofAt(p.x,p.z,p.y),top);
      close(ray(p,down).y,top,.011);
      assert.ok(!coll.push(p,.34,p.y));
    }
    const tree=point(-20.18,-1.54,garden+2);
    const trunk=point(-22.18,-1.54,garden+2);
    close(distance(trunk,tree.clone()),1.69,.035);
    assert.ok(coll.push(tree,.34,tree.y));
    for(const dx of [-3,3]){
      const p=point(-20.18+dx,-1.54,garden+3);
      const gap=ray(p,up).distanceTo(p);
      assert.ok(gap>2 && gap<4);
      assert.ok(!coll.push(p,.34,p.y));
    }
    const rail=point(-28.94,6,garden+.7);
    assert.ok(coll.push(rail,.34,rail.y));
    const clear=point(-27,8,garden+2);
    assert.equal(roofStop(coll,clear.x,clear.z,clear.y),undefined);
    close(ray(clear,up).y,point(0,0,125.147).y,.012);
    for(const z of [-10.47,0,10.47])roof(-17.8,z,128.51);
    for(const z of [-13,13])roof(3,z,126.61);
    roof(-7.5,5,126.2);
    return;
  }

  // West fins alternate their projection every five floors. The east
  // elevation keeps the same glass grid with a shallower folded return.
  const deck=117.51;
  for(let j=0;j<5;j++)for(const west of [true,false]){
    const x=west?-17:25,y=10.5+21.75*j;
    const bay=k=>{
      const z=west?30.58-k*55.29/30:-24.71+k*55.29/30;
      return distance(point(x,z,y),point(0,z,y));
    };
    close(bay(2.32)-bay(2),(west?.67:.26)-(j%2?.074:0),.012);
  }
  // The trellis has solid posts but no wall between its two benches.
  // Test the top, underside and walk surface independently.
  for(let x=-12;x<=9;x+=.5)for(const z of [13.7,15.7]){
    const p=point(x,z,deck+1.91);
    close(coll.roofAt(p.x,p.z,p.y,.1),point(0,0,deck+.124).y);
    assert.ok(!coll.push(p,.34,p.y));
    close(ray(p,down).y,point(0,0,deck+.13).y,.024);
  }
  for(let i=0;i<28;i+=3){
    const x=-12.51+i*.819;
    const p=point(x,14.5,deck+1.8);
    close(ray(p,up).y,point(0,0,deck+2.32).y,.012);
    assert.ok(coll.push(p,.31,point(0,0,deck+2.37).y));
    roof(x,14.5,deck+2.43);
    const gap=point(x+.4095,14.5,deck+3);
    close(ray(gap,down).y,point(0,0,deck+.13).y,.024);
  }
  const path=point(0,15,deck+.6);
  assert.equal(roofStop(coll,path.x,path.z,path.y),undefined);
  for(const x of [-12.12,-5,2.12,9.24])for(const z of [10.92,18.54]){
    const p=point(x,z,deck+1.35);
    assert.ok(coll.push(p,.34,p.y));
  }
  for(const x of [-8.9,16.8])roof(x,-14.8,deck+1.75);
  roof(2,-12,119.76);
  roof(0,22,deck);
});
for(const site of sites.values()){
  const sets=bands.get(site);
  assert.ok(sets.some(a=>a.every(v=>Math.abs(v)<.004)));
  assert.ok(sets.some(a=>a.every(v=>Math.abs(v-.014)<.007)));
}
console.log('[PASS] Jamsil office entrances, shops, stone ribbons, fins and terraces');
