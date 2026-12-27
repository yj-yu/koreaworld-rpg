import {checkCivic} from './helpers/civic-landmark.mjs';
await checkCivic({
  id:'naju-kepco',x:-17075,z:281817,ry:.1131,h:154,dem:37.22,
  entry:[13,14.52],fallback:28.7,hidden:[4],clearance:68,pathClearance:68,
  check({wall,floor,roof,walk,sight}){
    // A person can approach from the south under the canopy. The door and
    // the four piers are solid. The service entry on the north has a soffit.
    walk([[13,15],[13,28],[13,92],[13,118.5]],(_,v)=>v<28?.46:v<92?.18+.01*v:1.1-(v-92)*.099);
    if(sight) {
      // A close door frame, both sides of the columns, the open forecourt.
      for(const [u,v] of [[13,15],[13,16.1],[3.91,17],[22.15,22.5]])
        for(let i=0;i<8;i++)sight(u,v,.46,i*Math.PI/4);
      if(sight(13,19,.46,0,1.05)>5.1)throw Error('camera above the portico');
      if(sight(13,15,.46,0)<6.99)throw Error('forecourt view blocked');
    }
    wall(13,14.04,1.89,true);
    wall(13,23,6.82,true);
    wall(3.03,23.52,2.13,true);
    wall(22.92,16.05,4.61,true);
    wall(6,-32,1.6,false);
    wall(6,-32,5.48,true);
    wall(6,-28,1.6,true);
    wall(-62,-13,7,true);
    wall(67,1,7,true);
    wall(68,3,30,false);
    wall(12,4,100,true);
    wall(-6,-14,144,false);
    wall(31,-14,144,true);
    wall(29,-17,151,true);
    wall(64.41,87.34,8,true);
    wall(72,87.34,8,false);
    wall(44.53,101.36,1.74,true);
    for(const [u,v,h] of [[27,78,.96],[39.43,76.14,1.0064],[45,83,1.01],[50,69,.87]]){
      wall(u,v,h+1.62,false);
      floor?.(u,v,h);
      roof?.(u,v,h,.12);
    }
    // Approach the circular landing from its north and south edges.
    // The paving and the walk should agree to within the raised inlay.
    walk([[39.43,65],[39.43,87]],(_,v)=>(v<67.34||v>84.94?.18:.245)+v*.01);
    walk([[25,76.14],[51,76.14]],u=>Math.abs(u-39.43)<8.85?1.0064:.9414);
    for(const v of [66.9,67.6,71.3,80.2,84.69,85.27]){
      const h=(v<67.3||v>84.99?.18:.245)+v*.01;
      floor?.(39.43,v,h);
      roof?.(39.43,v,h,.035);
      wall(39.43,v,h+1.6,false);
    }
    for(const v of [28.5,44.5,62.5,77.5,88.5])roof?.(13,v,.18+.01*v,.08);
    roof?.(13,20,7,.22);
    roof?.(21,2,138.89+34.58*.203,.1);
    roof?.(-6,-23,138.89+7.58*.203,.1);
    roof?.(29.2,-15.72,154);
    roof?.(64.41,87.34,10.92);
    roof?.(44.53,101.36,1.86);
  },
});
