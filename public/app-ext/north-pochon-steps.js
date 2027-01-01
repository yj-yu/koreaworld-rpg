import {granite,rock} from './north-pochon-print.js';

// Runs step down toward the street. The rear returns rest on a
// higher part of the hill and have no door onto the front pavement.
const flights=[
  [4.326,11.684,2.71,.394,6],
  [-11.671,14.278,2.406,-.148,4]
];

export function* steps(k,treads,block){
  for(const [x,z,w,top,n] of flights){
    let edge=z;
    for(let j=0;j<n;j++){
      const d=j===0?.532:.416,y=top-.163*j;
      const h=w+.024*j;
      k.box(x,y-.157,edge-d/2,h,.199,d,0x938678,rock);
      k.box(x,y-.034,edge-d/2-.014,h+.044,.068,d+.035,0xbdb3a5,granite);
      treads.push({x,z:edge-d/2,w:h*.5+.023,d:d*.5+.018,top:y});
      block(x,edge-d/2,h+.044,d,y);
      edge-=d;
    }
    yield;
  }
}
