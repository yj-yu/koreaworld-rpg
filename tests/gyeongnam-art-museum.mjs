import assert from 'node:assert/strict';
import {checkCivic} from './helpers/civic-landmark.mjs';

await checkCivic({
  id:'gyeongnam-art-museum',x:151140,z:258184,ry:-.619,h:26.13,dem:64.86,
  entry:[-6.75,7.65],fallback:65.838,hidden:[9],excludeYards:true,
  clearance:34.52,pathClearance:15.95,meshClearance:15.95,
  clearWalk:[[-10.78,8.32],[-2.72,8.32],[-13.67,36.22],[-6.75,41.24],[1.38,41.27]],
  check({wall,walk,roof,sight}){
    // The four flights have separate landings. Do not interpolate
    // directly between the door and the bottom tread.
    const grade=(u,v)=>1.14-2.301*[20.01,26.167,32.324,38.481].reduce((s,t)=>
      s+Math.min(1,Math.max(0,(v-t)/4.667)),0);
    for(const u of [-10.04,-6.75,-3.46]){
      wall(u,7.63,2.3,true);
      for(const x of [u-.738,u+.738]){
        walk([[x,8.26],[x,20.01],[x,24.18],[x,32],[x,43.14]],grade);
        if(!sight)continue;
        assert.ok(sight(x,14.21,2.56,x,7.698).map,'glass on both leaves');
        assert.equal(sight(x,14.21,2.24,x,7.763).map,null,'metal rail');
        roof(x,8.21,1.14,.052,2.21);
      }
    }
    walk([[-6.75,8.29],[-6.75,14.1],[-24.79,14.1],[-46.97,14.1]],
      u=>1.14+.464*Math.min(0,u+24.79));
    // Walk around the lantern in both directions beside the top rail.
    for(const v of [17.41,18.23,19.45])
      walk([[-6.75,8.29],[-6.75,14.1],[.91,14.1],[.91,v],[21.77,v],[39.64,v]],
        u=>1.14-.398*Math.max(0,u-21.77));
    // Cross the diagonal on each return. A correct approach along
    // either axis alone can conceal an abrupt ledge at the corner.
    const west=(u,v)=>1.14-Math.max(0,.513*(v-20.01),-.464*(u+24.79));
    const east=(u,v)=>1.14-Math.max(0,.487*(v-20.01),.398*(u-21.77));
    walk([[-22.22,14],[-22.22,33.41],[-46.95,33.41],[-46.95,42.55]],west);
    walk([[20.69,18.21],[20.69,32.74],[39.61,32.74],[39.61,14.1]],east);
    walk([[11.54,31.9],[10.87,18.81],[1.32,18.67]],east);
    for(const p of [[7.11,22.42],[7.2,27.13]])wall(...p,.32,true);
    if(roof){
      for(const u of [-44.76,-32.3])roof(u,33.41,west(u,33.41),.045);
      for(const u of [28.93,38.8])roof(u,32.74,east(u,32.74),.045);
    }
    for(const p of [[-29,3],[-58,-2],[-18,9],[-4,-4],[11,14],[45,8],[64,6]])wall(...p,2.45,true);
    // Walking through the garden portal must remain possible.
    for(const u of [48.67,55,61.91]){
      for(const v of [-2,4.72,6.84,10.34])wall(u,v,2.2,false);
      wall(u,6,15,true);
      if(sight)roof(u,6,16.16);
    }
    if(!sight)return;
    roof(-19.35,3.4,26.13);
    roof(-10.04,10.73,5.394);
    roof(-6.75,24.384,1.14-12*.177,.043);
    roof(-8.83,25.22,1.14-13*.177,.043);
    roof(-31.47,12.45,1.14-.464*6.68,.04);
  },
});
