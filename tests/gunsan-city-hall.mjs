import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {toLocal} from '../scripts/lib/modern-kit.mjs';
import {createKoreaTiles} from '../scripts/lib/korea-tiles.mjs';
import {checkCivic} from './helpers/civic-landmark.mjs';

const x=-21277,z=177389,ry=-3.13848,deck=1.087,court=.427;
const atlas=JSON.parse(readFileSync('public/data/korea-atlas.json'));
const all=atlas.cfg.pads.filter(([i,j])=>i===-22&&j===177);
const datum=44*105+74;
const here=all.filter(([,,q])=>q===datum);
assert.equal(here.length,1);
const bench=here[0][3];
assert.equal(bench.length,131);
assert.equal(bench.find(([d])=>datum+d===38*105+74)[1],3);
assert.equal(bench.find(([d])=>datum+d===45*105+73)[1],0);
const K=createKoreaTiles('.');
K.around(x,z);
const roads=K.segsNear(x,z,239);
assert.ok(roads.length);
const changed=new Set();
for(const [d]of [[0],...bench]){
  const p=datum+d;
  assert.ok(!changed.has(p));
  changed.add(p);
  const a=-22000+(p%105-2)*10,b=177000+(Math.floor(p/105)-2)*10;
  for(const [u,v,s,t,w]of roads)
    assert.ok(K.segP(a,b,u,v,s,t)[0]>w+Math.SQRT2*10,'road above the pad');
}
for(const row of all){
  if(row===here[0])continue;
  const [,,ref,patch]=row;
  for(const [d]of [[0],...patch])assert.ok(!changed.has(ref+d),'shared terrain cell '+(ref+d));
}

await checkCivic({
  id:'gunsan-city-hall',x,z,ry,h:49.616,dem:7,fallback:6.4,
  entry:toLocal(-3,31,ry),hidden:[4,4],clearance:23,pathClearance:10,
  meshClearance:10,excludeYards:true,
  clearWalk:[[.426,-28.713,'남쪽 계단'],[-43.879,-1.957,'동관'],[.371,25.1,'후문']],
  check({wall,walk,roof,sight,nightBelow}){
    if(nightBelow){
      // The first row of lights reaches all four steps. The second
      // leaves a separate patch at the doors, beyond the top landing.
      const light=(v,h=deck)=>{
        const [r,g,b]=nightBelow(-.0675,v,h,.008,h+.54);
        assert.ok(r>g&&g>b&&b>3,'warm paving at '+v);
        return r;
      };
      for(let i=0;i<4;i++)light(-28.568+i*.449,court+.165*(1+i));
      const middle=light(-24.23);
      assert.ok(light(-26.641)>middle+15&&light(-21.903)>middle+15);
    }
    // Take the four 165 mm steps in both directions. Check each tread
    // under the canopy, then follow the gentler route on either side.
    const stairs=(_,v)=>court+.165*Math.min(4,Math.max(0,1+Math.floor((v+28.813)/.449)));
    for(let i=0;i<4;i++){
      const off=(i-1.5)*1.5625,u=.426+off;
      walk([[u,-37.923],[u,-28.877],[u,-27.223],[u,-19.94]],stairs);
      roof?.(u,-28.568+i*.449,court+.165*(1+i),.014,3.78);
      wall(u,-19.362,deck+1.551,true);
      wall(u,-19.927,deck+1.551,false);
      sight?.(u,-24.557,deck+1.554,u,-19.312);
      const a=.371+off,v=-1.957+off;
      walk([[a,30.184,deck],[a,21.818,deck]]);
      walk([[-49.845,v,deck],[-43.938,v,deck]]);
      wall(a,21.213,deck+1.544,true);
      wall(-43.396,v,deck+1.523,true);
      sight?.(a,26.726,deck+1.553,a,21.151);
      sight?.(-48.055,v,deck+1.562,-43.383,v);
    }
    for(const sign of [-1,1]){
      const u=.426+sign*6.825;
      walk([[u,-36.288,court],[u,-32.538,court],[u,-24.476,deck],
        [u,-22.671,deck],[.426,-22.671,deck],[.426,-19.942,deck]]);
      wall(.426+sign*4.974,-29.107,court+.5,true);
      wall(.426+sign*4.482,-25.454,deck+1.652,true);
    }
    // Go around the island on both sides. Crossing a pot, the oval kerb
    // or the planted strips beside the ramps must stop the walking avatar.
    for(const sign of [-1,1]){
      const u=.426+sign*18.845;
      walk([[u,-62.327,court],[u,-36.712,court],[.426,-36.712,court]]);
      wall(.426+sign*10.568,-30.725,1.109,true);
      wall(.426+sign*12.233,-30.752,1.988,true);
      wall(.426+sign*14.066,-27.536,1.382,true);
      wall(.426+sign*15.941,-53.764,court+.5,true);
      wall(.426+sign*17.084,-53.764,court+.5,false);
    }
    walk([[-46.42,-33.281,court],[48.592,-33.281,court]]);
    wall(.426,-44.918,court+.5,true);
    wall(.426,-44.163,court+.5,false);
    roof?.(.426,-44.692,court+.318,.018,1.023);
    wall(.426,-26.289,6.733,true);
    roof?.(.426,-26.289,8.202,.019);
    roof?.(.426,-28.364,8.271,.019);
    roof?.(-46.143,-2.247,6.1,.032);
    roof?.(2.128,25.822,6.214,.032);
    roof?.(-1.871,4.583,49.616,.025);
    for(let j=0;j<7;j++){
      const y=17.354+3.574*j;
      sight?.(1.227,-13.741,y,1.227,-6.833);
      sight?.(-19.384,-13.741,y,-19.384,-5.712);
      sight?.(16.637,-13.741,y,16.637,-5.712);
    }
  }
});
