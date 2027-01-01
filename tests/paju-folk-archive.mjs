import assert from 'node:assert/strict';
import {checkCivic} from './helpers/civic-landmark.mjs';

await checkCivic({
  id:'paju-folk-archive',x:-25071,z:-24437,ry:-2.2991,h:19.53,dem:19.25,
  entry:[2.39,20.91],fallback:48.2,hidden:[12],excludeYards:true,
  clearance:53.39,pathClearance:47.19,meshClearance:47.19,
  clearWalk:[[-6.04,26.41],[10.87,26.41],[-6.04,39.91],[10.87,39.91]],
  check({wall,walk,roof,sight}){
    const mid=2.39,step=2.33,foot=1.28;
    const stair=(_,v)=>v>33.83?foot-3.07*(v-33.83)/6.3:
      step-.175*Math.min(6,Math.max(0,Math.ceil((v-29.59)/.43-1e-8)-1));
    for(const k of [-1,0,1]){
      const u=mid+k*4.29;
      for(const m of [u-.82,u+.82]){
        wall(m,20.887,step+1.6,true);
        walk([[m,21.71],[m,28.83]],()=>step);
        if(!sight)continue;
        assert.ok(sight(m,25.28,step+1.68,m,21.112).map,'sliding leaf');
        assert.equal(sight(m,25.28,step+1.059,m,21.131).map,null,'safety strip');
        roof(m,22.47,step,.04,step+1.48);
      }
      const axis=mid+k*6;
      for(const q of [axis-1.14,axis,axis+1.14]){
        walk([[q,22.02],[q,29.412],[q,32.59],[q,33.83],[q,40.04]],stair);
        if(!roof)continue;
        for(let j=0;j<=6;j++)roof(q,29.786+.43*j,step-.175*j,.028);
        roof(q,38.41,stair(q,38.41),.029);
      }
    }
    // Turn from the doors onto both cross ramps. Check the lips from
    // both sides so a gap between the slab and the mesh cannot hide.
    const ramp=u=>step-1.05*Math.max(0,Math.min(1,(Math.abs(u-mid)-12.01)/14.22));
    for(const sign of [-1,1]){
      const u=k=>mid+k*sign;
      for(const v of [30.07,31.24]){
        walk([[mid,27.48],[u(10.66),27.48],[u(10.66),v],[u(27.31),v],[u(27.31),33.24]],ramp);
        if(roof)for(const k of [10.489,13.018,19.884,24.62,27.31])roof(u(k),v,ramp(u(k)),.034);
      }
      wall(u(9.12),26.264,step+1.59,true);
      wall(u(18.94),32.106,foot+.451,true);
      wall(u(3),30.774,foot+.498,true);
      wall(u(19.35),28.721,step+3.01,true);
      wall(u(27.71),12.62,step+2.01,true);
      wall(u(41.28),4.726,step+.73,true);
      for(const k of [43.08,49.632,57.16]){
        wall(u(k),25.461,foot+.5,true);
        wall(u(k),24.538,foot+.977,true);
        wall(u(k),25.961,foot+.5,false);
      }
      walk([[u(37.44),26.18],[u(60.56),26.18]],()=>foot);
      const lane=(_,v)=>sign<0?foot:foot+.71*Math.max(0,(18.71-v)/14.07);
      walk([[u(27.31),31.07],[u(40.87),31.07],[u(40.87),6.32],[u(55.04),6.32]],lane);
    }
    walk([[-58.61,33.32],[61.88,33.32]],()=>foot);
    wall(mid,24.62,step+1.62,false);
    wall(mid,24.62,7.21,true);
    if(!roof)return;
    roof(mid,24.55,7.5);
    roof(mid,15.57,18.437);
    roof(27,16.77,18.553);
    roof(-37.06,-1.39,14.06);
    // Look inside the three vitrine bays rather than hitting the frame.
    for(const a of [-4.61,.72,4.61])
      assert.ok(sight(mid+a,24.43,step+7.27,mid+a,20.965).map,'lantern display');
    for(const a of [-23.46,28.24])
      assert.ok(sight(a,35.04,14.21,a,28.849).map,'stack glazing');
  },
});
