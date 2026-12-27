import {checkCivic} from './helpers/civic-landmark.mjs';
await checkCivic({
  id:'ulsan-knoc',x:205680,z:222066,ry:.2244,h:116.3,dem:51.08,
  entry:[3,16.25],fallback:46.276,hidden:[14],clearance:52,pathClearance:47.49,
  check({wall,roof,floor}){
    for(let v=84;v>=17;v--)wall(3,v,1.7,false);
    wall(3,15,1.7,true);
    wall(3,19,5,true);
    wall(3,26,5,false);
    wall(72,23,14,false);
    wall(72,23,17,true);
    wall(-80,4,14,false);
    wall(-80,4,20,true);
    for(let v=31;v<=63;v++){
      const edge=-53+31.4*(v-29.7)/33.8;
      wall(edge-1.5,v,-1.1,false);
      wall(edge+.5,v,-1.1,true);
    }
    wall(-43,31,1,true);
    wall(-43,31,2,false);
    wall(-31,2,17,true);
    wall(22,1,46,true);
    for(const v of [19,26.5,39,46,50,54,60,68]){
      const y=v<47?.32:3.14-.06*v;
      floor?.(3,v,y);
      if(v>=23)roof?.(3,v,y,.05);
    }
    roof?.(1.5,19,5.28);
    roof?.(3,19,6.59); // central stay above the canopy
    roof?.(-43,31,2.52-31*.034,.22);
    roof?.(-78,4,21.88);
    roof?.(74,23,22.17);
    roof?.(71,23,22.53);
    for(const u of [-16,0,18])roof?.(u,9,116.3-(24.65-u)*.112);
  },
});
