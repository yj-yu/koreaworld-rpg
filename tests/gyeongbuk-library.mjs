import assert from 'node:assert/strict';
import {checkCivic} from './helpers/civic-landmark.mjs';

await checkCivic({
  id:'gyeongbuk-library',x:133237,z:110071,ry:-.194,h:24.78,dem:106.09,
  entry:[-2.2,-18.45],fallback:108.775,hidden:[4],excludeYards:true,
  clearance:13.89,pathClearance:3.47,meshClearance:3.47,
  clearWalk:[[-15.18,-36.32],[-2.2,-41.58],[6.16,-27.23],[-6.75,-19.21]],
  check({wall,walk,roof,sight}){
    for(const u of [-5.46,-2.2,1.06]){
      wall(u,-18.47,2.49,true);
      walk([[u,-19.18,1.18],[u,-24.71,1.18],[u,-36.21,1.18],[u,-44.21,1.18-8*.203]]);
      if(!sight)continue;
      for(const x of [u-.73,u+.73]){
        assert.ok(sight(x,-23,2.58,x,-18.504).map,'glass on both leaves');
        assert.equal(sight(x,-23,2.241,x,-18.587).map,null,'metal rail');
      }
      roof(u,-19.32,1.18,.047,2.1);
      roof(u,-19.32,5.86,.035,7.42);
    }
    // The turn along the upper gallery crosses the lower approach.
    // Both remain usable in either direction, including beside the rails.
    const grade=(u,v)=>1.18+2.34*[-35.45,-29.319].reduce((s,t)=>s+Math.min(1,Math.max(0,(v-t)/4.511)),0);
    for(const u of [-16.76,-15.22,-13.64])
      walk([[u,-36],[u,-30.39],[u,-20.27],[-2.2,-20.27],[-2.2,-19.23]],grade);
    walk([[-17.41,-20.27,1.18],[8.75,-20.27,1.18]]);
    walk([[-17.41,-20.27,5.86],[8.75,-20.27,5.86]]);
    for(const a of [-18.88,-11.16,6.73])wall(a,-24.07,3.2,true);
    for(const p of [[14,-18],[-23,-23],[-19,6],[21,8],[4,21]])wall(...p,2,true);
    for(const p of [[1,-21],[26.99,3],[-27.11,14],[-3,29.62],[0,0]])wall(...p,2,false);
    if(!sight)return;
    for(const a of [-16.22,-13.82])for(const x of [a-.57,a+.57]){
      assert.ok(sight(x,-21.16,7.46,x,-18.508).map,'upper entrance');
      assert.equal(sight(x,-21.16,6.98,x,-18.579).map,null,'upper door rail');
    }
    roof(0,0,1.18,.03);
    roof(-11,-2,24.57);
    // Trace all three recesses on every bay facing the street.
    for(const y of [12.34,17.43])for(let i=0;i<12;i++)for(const dx of [-1.2,0,1.2]){
      const u=(i-5.5)*4.18+dx;
      assert.ok(sight(u,-35,y,u,-26.32).map,'street windows at '+[u,y]);
    }
  },
});
