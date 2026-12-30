import assert from 'node:assert/strict';
import {checkCivic} from './helpers/civic-landmark.mjs';
await checkCivic({
  id:'eumseong-kgs',x:50113,z:73082,ry:-.566,h:32,dem:99.33,excludeYards:true,
  entry:[-17.6,18.1],fallback:98.106,hidden:[4,4,4,11,13],
  pathClearance:20.74,meshClearance:20.74,
  clearance(pts){
    // Only the two narrow handrails along the lower stair reach the
    // end of the path. Keep the larger setback for the buildings.
    for(const v of [28.03,32.82]){
      if(pts.every(([x,z])=>x>=-69.41&&x<=-58.79&&Math.abs(z-v)<.09))return 20.75;
    }
    return 28;
  },
  clearWalk:[[-17.6,18.4],[-17.6,25.4],[-17.6,31.15],[-38,31.15],[-58.7,31.15],[-69.15,31.15]],
  check({wall,roof,floor,walk,sight}){
    if(sight){
      // Three pairs of glass doors with pulls, fanlights and lights in
      // the transoms. Look past the pulls from either side of the doorway.
      for(let i=0;i<3;i++){
        const x=-22.4085+4.6*i;
        for(const side of [-1,1]){
          const u=x+side*.189;
          assert.ok(!sight(u,19,2.091,u,18.464,.003).map);
          assert.ok(!sight(u,19,2.26,u,18.458,.003).map);
          assert.ok(sight(x+side*.53,19,2.091,x+side*.53,18.276,.005).map);
          assert.ok(sight(x+side*.53,19,3.476,x+side*.53,18.276,.005).map);
        }
        assert.ok(sight(x,19,3.853,x,18.409,.006).emissiveMap);
      }
      // The glass follows the inside corner of the six-sided east wing.
      assert.ok(sight(-6,-10,14.47,-5.18,-10).map);
      assert.ok(sight(13,-3.77,14.47,13,-3.93).map);
      assert.ok(sight(22.42,7.65,14.47,22.51,7.65).map);
      // Look across the drainage channels at the inner lip of the cap.
      for(const u of [-40.92,23.15])sight(0,19.81,31.94,u,19.81);
      for(const v of [-4.39,21.34])sight(-40.32,1,31.94,-40.32,v);
      // Each cover meets the support below it on all four sides.
      for(let i=0;i<6;i++)for(let j=0;j<3;j++){
        const x=-39.98+i*10.31,z=-3.13+j*7.46;
        roof(x+3.21,z+2.43,31.96,.005);
        for(const u of [x,x+9.8])sight(u+(u<x+1?-.17:.17),z+2.43,31.93,u,z+2.43);
        for(const v of [z,z+6.63])sight(x+3.21,v+(v<z+1?-.19:.19),31.93,x+3.21,v);
      }
    }
    // Both flights meet the landing, including the last tread buried
    // under the verge on the more detailed terrain.
    for(const [u,v] of [[-22.22,28.91],[-17.6,31.15],[-13.51,31.78]]){
      walk([[u,18.92,.6292],[u,27.8,1.162],[u,v,1.162],[-32.4,v,1.162],
        [-58.8,v,-.8444],[-63.42,v,-2.8844],[-64.78,v,-2.8844],[-69.36,v,-4.90674]]);
    }
    for(let i=0;i<2;i++)for(let j=0;j<12;j++){
      const u=-69.4+5.98*i+.385*j;
      const y=-4.9244+2.04*i+.17*(j+.5);
      roof?.(u+.2,30.4,y,.009);
      floor?.(u+.1925,30.4,y,y);
    }
    wall(-64.14,28.03,-2.19,true);
    wall(-64.14,32.82,-2.19,true);
    wall(-64.14,30.4,-2.19,false);
    for(const x of [-22.4085,-17.8085,-13.2085]){
      wall(x,18.68,2.18,true);
      wall(x,18.86,2.18,false);
    }
    // The portico, angled support and flagstone are separate from the
    // walls. Keep the court, the space under the upper storeys and the
    // service lane between the northern buildings clear.
    wall(-17.6,17.9,2.65,true);
    wall(-17.6,21,5.34,true);
    wall(-11.38,20.17,1.57,true);
    wall(-3.08,17.96,3.23,true);
    wall(6.2,17.96,2.4,false);
    wall(6.2,17.96,21.2,true);
    wall(-39.11,7,27.15,true);
    wall(-36,-27,3.12,false);
    wall(-63,-16,5.9,true);
    wall(-81,-63,9.4,true);
    wall(-74,-76.94,1.56,true);
    wall(-74,-80,3.65,false);
    wall(-18.07,37.32,1.52,true);
    roof?.(-17.6,21,32);
    roof?.(-17.6,22.15,5.66);
    roof?.(-17.6,26,1.054);
    roof?.(-38,31.15,.736);
    roof?.(11,1,32);
    roof?.(36,1,15.71);
    roof?.(-44,-57,16.74,.22);
    roof?.(-83,-54,16);
  },
});
