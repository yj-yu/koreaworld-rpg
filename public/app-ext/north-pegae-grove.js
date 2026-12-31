import {fir} from './north-pegae-pines.js';
import {seat} from './north-pegae-street.js';
import {shaft} from './north-pegae-tube.js';

const forest=[
  [-767.728,-24.532,4.91],[-766.518,-22.382,3.937],[-764.478,-19.737,5.891],
  [-761.655,-16.128,4.672],[-758.632,-13.302,4.814],[-759.491,-14.44,3.217],
  [-752.649,-14.049,4.683],[-748.801,-14.18,5.019],
  [-806.322,16.38,4.92],[-811.388,13.259,5.531],[-824.611,13.618,5.347],
  [-825.219,-8.738,4.966],[-824.036,-5.01,3.551],[-842.19,-7.216,4.687],
  [-806.661,42.328,5.617],[-790.235,48.364,5.663]
];

export function* uphill(k,ground,block){
  for(const [j,[u,v,h]]of forest.entries()){
    const y=ground(u,v);
    k.place(u,y,v,0);fir(k,h,j);
    block(u,y-.14,v,.276,.276,h,0);yield;
  }
  for(const [u,v,b]of [[-809.13,8.862,-83],[-808.878,5.959,-83],
    [-819.953,-7.661,8],[-799.453,12.461,178],[-767.792,-27.66,37]]){
    const y=ground(u,v);
    k.place(u,y,v,b);seat(k);
    block(u,y-.14,v,2.036,.592,1.213,b);
  }
  for(const [x,z,X,Z]of [[-799.964,15.395,-810.919,14.143],[-810.919,14.143,-823.97,12.659],
    [-831.116,12.302,-845.763,11.864],[-817.313,-10.663,-806.346,-11.475]]){
    const d=Math.hypot(X-x,Z-z),n=Math.ceil(d/2.446);
    const b=Math.atan2(Z-z,X-x)*180/Math.PI;
    k.place(0,0,0,0);
    let prev;
    for(let j=0;j<=n;j++){
      const u=x+j*(X-x)/n,v=z+j*(Z-z)/n,h=ground(u,v);
      k.box(u,h+.411,v,.139,1.419,.139,0x77412d);
      k.box(u,h+1.117,v,.169,.068,.17,0xb28659);
      if(prev){
        const [l,y,r]=prev;
        for(const at of [.381,.911])shaft(k,[l,y+at,r],[u,h+at,v],.094,0xa76a39);
        block((l+u)/2,Math.min(h,y)-.12,(v+r)/2,d/n+.125,.16,1.286+Math.abs(h-y),b);
      }
      prev=[u,h,v];
    }
    yield;
  }
}
