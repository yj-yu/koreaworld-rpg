// Exposed rafters, a small slatted gable vent, iron hinges and a
// stovepipe. Fittings on the two unseen elevations are inferred.
import {boards,clay} from './north-pochon-print.js';
export function* trim(k,w,d,h,pale){
  const timber=pale?0xa36b44:0x543927;
  for(const s of [-1,1]){
    const x=s*(w*.5+.041);
    k.box(x,h+.392,0,.135,.374,1.291,0x392b21);
    for(let i=-1;i<2;i++)k.box(x+.1*s,h+.403+.124*i,0,.095,.058,1.221,timber);
    for(const t of [-1,1]){
      k.box(x+.054*s,.358,t*(d*.5-.116),.11,.314,.159,0x433d39);
      k.box(x+.112*s,.456,t*(d*.5-.116),.014,.047,.047,0x90816c);
    }
    // A low timber rail is broken by five uprights.
    k.box(x,h*.848,0,.13,.103,d,timber);
    for(let i=-2;i<=2;i++)k.box(x,h*.915,i*d*.18,.144,.414,.096,timber,boards);
    k.box(0,.199,s*(d*.5+.083),w+.07,.037,.069,0x251d15);
  }
  const u=pale?-4.1:3.981;
  k.box(u,h+1.816,-1.42,.392,1.788,.391,0x7c6858,clay);
  k.box(u,h+2.563,-1.42,.472,.104,.472,0xa59883);
  k.box(u,h+2.765,-1.42,.361,.347,.367,0x403d37);
  for(let i of [-1,1])k.box(u+.202*i,h+2.78,-1.42,.083,.31,.39,0x77624e);
  k.box(u,h+2.99,-1.42,.616,.133,.571,0x94816f);
  yield;
}
