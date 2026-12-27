import {checkCivic} from './helpers/civic-landmark.mjs';
await checkCivic({
  id:'wonju-nhis',x:88982,z:26836,ry:1.4101,h:115,dem:176,
  hidden:[4,4,13],clearance:18,pathClearance:14.24,
  check({wall,roof,floor}){
    for(let z=65;z>=26;z--)wall(-2,z,1.48,false);
    wall(0,24,1.7,true);
    wall(0,29,1.7,false);
    wall(0,29,5.1,true);
    for(let z=60;z>=-32;z--)wall(-27,z,1.7,false);
    wall(-27,-21,14,true);
    wall(24,22,2,false);
    wall(24,22,11,true);
    wall(-43,49,2,true);
    wall(-52,49,2,false);
    wall(-71,0,9,true);
    wall(-71,0,12,false);
    for(const [u,v] of [[-49,55],[-32,38],[-2,28],[-2,62]]){
      const grade=.09+v*.0179-u*.0004;
      floor?.(u,v,grade);
      if(v>=36)roof?.(u,v,grade,.05);
    }
    floor?.(-2,26,.7);
    roof?.(0,-10,115);
    roof?.(-27,-21,19.87);
    roof?.(-71,0,10.31,.25);
    roof?.(47,22,21.63);
    roof?.(-43,49,6.15);
  },
});
