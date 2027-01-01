import {rod} from './north-moorings.js';
import {door,numeral,louvre,brick,globe} from './north-eojeok-print.js';
const cream=0xe8e6de,concrete=0xbdbeb5,cap=0xf4f2ea,shadow=0x51545d;
const sides=[-1,1];
const pass=2.918;

export function columns(k,h){
  const {a,b,footing:f}=h;
  const low=f-.28;
  // The slab is a ceiling over the open bays. The stair cores stand
  // on the ground. All contacts below use the same transforms.
  h.touch(0,0,2*a+.268,2*b+.213,h.eave+h.rise,low);
  k.box(0,f-.248,0,2*a+.064,.117,2*b+.117,0x8e8882);
  k.box(0,.045,0,2*a+2.92,.154,2*b+2.14,0xb0ac9e);
  for(const sign of sides){
    const x=sign*a*.486;
    k.box(x,1.352,0,4.511,3.225,2*b+1.508,0xa7b2ac);
    k.box(x,.441,0,4.652,.922,2*b+1.58,0x828e8a);
    h.touch(x,0,4.606,2*b+1.654,f);
  }
  for(const z of [-b+.341,0,b-.341]){
    for(const sign of sides){
      for(const t of [a-.403,.732*a,pass]){
        const x=t*sign;
        k.box(x,1.443,z,.512,3.182,.531,cream);
        h.touch(x,z,.588,.601,f);
      }
    }
    k.box(0,f-.365,z,2*a-.119,.391,.571,concrete);
  }
}

// Both footpaths meet the raised landings. Keep a single flight of
// shallow treads between each door and the path.
export function* entries(k,h){
  const {u,v,a,b,index}=h;
  for(const side of sides){
    k.place(u,0,v,h.yaw+(side<0?180:0));
    for(const sign of sides){
      const x=sign*a*.486;
      const hi=.931,z=b+.834;
      k.front(x,1.917,z,3.871,1.96,0xefe8dc,brick);
      k.box(x,1.799,z+.075,1.88,1.986,.257,cream);
      k.front(x,1.811,z+.217,1.63,1.827,0xffffff,door(index));
      h.touch(side*x,side*(z+.094),1.893,.243,2.789);
      k.front(x+1.416,2.113,z+.023,.427,.518,0xffffff,numeral(index));
      k.front(x-1.419,1.667,z+.018,.717,.587,0xccc7bd,louvre);
      k.box(x,2.822,z+.616,3.61,.112,1.605,shadow);
      k.box(x,2.908,z+.616,3.728,.088,1.721,cap);
      k.box(x,2.728,z+.812,.464,.092,.271,0xfff4db,globe);
      k.box(x,.518,z+.721,3.381,.818,1.344,concrete);
      for(const f of [-1,1]){
        k.box(x+f*1.558,1.343,z+1.173,.209,2.833,.219,cap);
        const u=x+f*1.355;
        const steel=0x727d7c;
        rod(k,[u,.3,z+2.787],[u,1.158,z+2.787],.039,steel);
        rod(k,[u,.88,z+1.415],[u,1.821,z+1.415],.039,steel);
        rod(k,[u,1.83,z+1.354],[u,1.075,z+2.984],.047,0x5a696c);
        rod(k,[u,1.441,z+1.427],[u,.796,z+2.787],.034,steel);
        h.touch(side*(x+f*1.558),side*(z+1.173),.257,.255,2.85);
        h.touch(side*u,side*(z+2.142),.123,1.71,1.832);
      }
      const count=5,tread=.323,dy=(hi-.123)/count;
      for(let i=0;i<count;i++){
        const f=hi-dy*i;
        const t=z+1.353+(i+.5)*tread;
        k.box(x,.5*(f+.11),t,2.736,f-.11,tread+.016,concrete);
        k.box(x,f-.023,t+.033,2.786,.046,tread,cap);
      }
      h.flight(side*x,side*(z+1.353),side,1.39,count,tread,dy);
      // Include the landing to the recessed doors in the walking surface.
      h.flight(side*x,side*(z-.061),side,1.677,1,1.451,hi-.123);
    }
    for(const sign of sides)for(const t of [a-.403,.732*a,pass]){
      const x=sign*t;
      k.box(x,.323,b-.341,.601,.392,.646,0x8d958e);
      k.box(x,2.649,b-.341,.66,.241,.735,cap);
    }
    yield;
  }
}
