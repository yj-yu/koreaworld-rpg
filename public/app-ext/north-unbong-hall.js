import {windowBay} from './north-unbong-frames.js';
import {panel} from './north-unbong-relief.js';
import {doorway,landing} from './north-unbong-door.js';

const white=0xf6f2e6,band=0xe1ddce,green=0x47765b,dark=0x315348;
const sides=[-1,1];

function end(k){
  k.front(0,2.248,14.016,11.884,4.224,green);
  k.box(0,2.246,14.029,2.146,4.236,.098,white);
  for(const s of sides){
    k.box(5.914*s,2.231,14.083,.349,4.276,.194,band);
    k.box(1.077*s,2.263,14.101,.129,4.286,.103,band);
  }
  windowBay(k,0,2.629,14.102,1.298,1.873,2);
}

function cap(k){
  for(const s of sides){
    k.box(0,4.751,6.192*s,28.494,.561,.241,white);
    k.box(0,5.013,6.192*s,28.552,.087,.272,band);
    k.box(14.116*s,4.741,0,.266,.599,12.361,white);
    k.box(14.117*s,5.011,0,.292,.087,12.379,band);
  }
  for(const x of [-10.571,9.601]){
    k.box(x,4.827,-3.816,.627,.54,.647,band);
    k.box(x,5.121,-3.816,.716,.146,.731,white);
    k.box(x,5.214,-3.816,.424,.047,.477,0x655f52);
  }
}

function pipe(k,x){
  k.box(x,2.099,6.475,.115,4.914,.133,band);
  for(const h of [.291,2.491,4.276])k.box(x,h,6.446,.163,.066,.229,dark);
  k.box(x,4.54,6.42,.289,.317,.279,white);
  k.box(x,-.134,6.578,.133,.121,.239,band);
}

// The bright patch across the road is broad enough for a flat roof.
// This interprets the green gable walls, white piers and painted front
// in the village panorama. Its use and exact position are unknown.
export function* hall(k,land,steps){
  const x=-9.472,z=53.274,h=-.811;
  land.block(x,z,28.197,12.737,h+5.1,h-1.478);
  k.place(x,h,z,180);
  k.box(0,-.584,0,28.134,1.423,12.467,0x999286);
  k.box(0,2.323,0,28,4.411,12.38,white);
  k.box(0,4.483,0,28.352,.243,12.608,band);
  cap(k);
  doorway(k);
  landing(k,land,steps,x,z,h);
  yield;
  for(const s of sides){
    k.front(5.163*s,2.271,6.202,5.127,4.163,green);
    for(const a of [2.655,5.162,7.714,8.258,11.938,13.769]){
      k.box(a*s,2.276,6.25,.197,4.179,.197,band);
    }
    for(const u of [3.904,6.418,12.967]){
      windowBay(k,s*u,2.171,6.209,u>12?1.284:1.771,2.393,s+1);
    }
    panel(k,s*9.866,s);
    pipe(k,s*13.717);
    yield;
  }
  k.place(x,h,z,0);
  for(const s of sides){
    pipe(k,s*12.82);
    for(let j=0;j<4;j++){
      const u=1.793+j*3.434;
      windowBay(k,u*s,2.544,6.204,2.11,1.347,j);
    }
    k.box(7.427*s,.319,6.233,12.682,.347,.179,green);
    yield;
  }
  for(const s of sides){
    k.place(x,h,z,s*90);
    end(k);
  }
  k.place(0,0,0,0);
}
