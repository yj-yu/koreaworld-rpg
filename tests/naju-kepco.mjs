import {checkCivic} from './helpers/civic-landmark.mjs';
await checkCivic({
  excludeYards:true,
  id:'naju-kepco',x:-17075,z:281817,ry:.1131,h:154,dem:37.22,
  entry:[13,14.52],fallback:28.7,hidden:[4],clearance:68,pathClearance:68,
  check({wall,floor,roof,walk}){
    // A person can approach from the south under the canopy. The door and
    // the four piers are solid. The service entry on the north has a soffit.
    walk([[13,15],[13,28],[13,92],[13,118.5]],(_,v)=>v<28?.46:v<92?.18+.01*v:1.1-(v-92)*.099);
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
    // The diagonal exit runs past a raised planter. Test the actual
    // crossing, including where it leaves the 30-sided paving edge.
    const plaza=(u,v)=>{
      const x=u-39.43,z=v-76.14;
      const half=Math.PI/30;
      const angle=Math.atan2(z,x);
      const normal=half*(2*Math.floor(angle/(2*half))+1);
      const inside=x*Math.cos(normal)+z*Math.sin(normal)<8.85*Math.cos(half);
      return (inside ? .245 : .18)+v*.01;
    };
    walk([[12,68],[26,72],[39.43,76.14],[50,69],[53,63]],plaza);
    // The marker height follows the grade. Keep the walking plane
    // below the inset ring, including at its uphill and downhill ends.
    for(let i=0;i<30;i+=2){
      const angle=(i+.5)*Math.PI/15;
      const u=39.43+8.5*Math.cos(angle),v=76.14+8.5*Math.sin(angle);
      floor?.(u,v,.245+v*.01);
      roof?.(u,v,.274+v*.01,.004);
    }
    wall(55.23,66.81,1.53,true);
    for(const offset of [-.55,.55])walk([[50+offset,69],[53+offset,63]],plaza);
    for(const v of [66.9,67.6,71.3,80.2,84.69,85.27]){
      const h=(v<67.3||v>84.99?.18:.245)+v*.01;
      floor?.(39.43,v,h);
      roof?.(39.43,v,h,.035);
      wall(39.43,v,h+1.6,false);
    }
    for(const v of [28.5,44.5,62.5,77.5,88.5])roof?.(13,v,.18+.01*v,.08);
    // The tapered approach is open down to the verge. Its stone
    // surface and the player plane meet along every transverse joint.
    for(let row=0;row<11;row++){
      for(const v of [92.03+row*27/11,93.21+row*27/11]){
        const h=1.1-(v-92)*.099;
        for(const u of [2.1,9.14,16.84]){
          floor?.(u,v,h,h+.08);
          roof?.(u,v,h,.01);
        }
      }
    }
    roof?.(13,20,7,.22);
    roof?.(21,2,138.89+34.58*.203,.1);
    roof?.(-6,-23,138.89+7.58*.203,.1);
    roof?.(29.2,-15.72,154);
    roof?.(64.41,87.34,10.92);
    roof?.(44.53,101.36,1.86);
  },
});
