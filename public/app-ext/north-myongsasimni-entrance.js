import {blue,sky,steel,trim,ink,glass,grey,sides} from './north-myongsasimni-enamel.js';
import {gate,signs,lamp,panes,slab} from './north-myongsasimni-finish.js';
import {rod} from './north-moorings.js';

// Leave a continuous walk between the two banks of doors and
// down the centre line of the porch.
function doors(k,block){
  for(const d of sides){
    const x=10.566*d;
    k.box(x,2.533,12.724,13.217,5.24,.213,glass);
    for(let j=0;j<6;j++){
      const u=(5.041+2.207*j)*d;
      k.front(u,2.012,12.851,2.193,3.813,0xe0f5fc,gate);
      k.front(u,4.421,12.863,2.191,1.014,0xdde5ec,panes);
      k.box(u-1.074*d,2.533,12.908,.094,5.132,.11,steel);
      k.box(u,1.571,12.937,.056,2.97,.103,steel);
      if(j<4)for(const s of sides){
        k.box(u+.146*s,1.321,13.011,.039,.689,.089,0xb4976c);
      }
    }
    k.box(x,3.871,12.964,13.217,.097,.161,trim);
    k.box(x,3.782,12.477,13.217,.139,.533,steel);
    k.box(x,1.419,12.588,13.217,.081,.181,trim);
    block(x,0,12.724,13.225,.411,5.112);
    k.box(d*3.967,2.148,12.719,.126,4.321,.52,steel);
    k.box(d*1.861,4.911,12.883,3.671,.843,.217,ink);
    k.front(d*1.861,4.898,13.006,3.602,.661,0xffffff,signs(d<0?1:0));
  }
}
function colonnade(k,block){
  k.box(-31.805,5.581,14.237,35.626,1.602,3.889,blue);
  k.box(-31.805,4.691,14.237,35.64,.198,3.942,trim);
  for(let i=0;i<=5;i++){
    const x=-47.123+i*6.554;
    if(i<5){
      rod(k,[x,4.604,15.411],[x+3.12,.263,15.411],.286,trim);
      rod(k,[x+3.121,.263,15.411],[x+6.551,4.604,15.411],.286,trim);
      block(x+3.12,0,15.366,3.689,.718,2.653);
      k.box(x+3.12,.183,15.416,1.344,.372,1.131,0x92948f);
      k.front(x+3.22,2.544,13.414,6.421,4.806,0xa8babe,gate);
    }
  }
  k.box(-47.062,2.308,9.522,4.861,4.814,11.307,blue);
  block(-47.062,0,9.522,4.861,11.307,4.832);
  k.box(36.539,2.169,14.358,27.018,4.331,1.974,blue);
  block(36.539,0,14.358,27.018,1.974,4.331);
  k.box(36.539,4.372,14.35,27.108,.14,2.142,sky);
  const A=[20.339,6.422,16.221],B=[33.721,6.422,16.221];
  k.face([23.241,.123,16.221],[36.603,.123,16.221],B,A,0x214fa1);
  k.face([23.241,.123,14.307],[23.241,.123,16.221],A,[20.339,6.422,14.307],blue);
  k.box(16.241,5.651,14.236,12.519,1.536,3.921,blue);
  block(28.711,0,15.421,12.111,1.617,6.417);
  for(let i=0;i<6;i++){
    const x=23.25+i*2.65;
    rod(k,[x,.18,16.24],[x-2.879,6.4,16.24],.017,sky);
  }
}
export function* entrance(k,block){
  k.place(0,0,0,0);
  doors(k,block);yield;
  colonnade(k,block);yield;
  k.box(0,5.691,21.128,29.411,1.361,16.006,0x8f989c);
  k.box(0,6.408,21.128,29.817,.107,16.351,trim);
  k.box(0,4.942,21.128,29.551,.152,16.161,0xafbcc1);
  for(let j=-8;j<=8;j++)k.box(j*1.722,5.665,29.152,.025,1.385,.054,grey);
  for(const d of sides){
    for(const z of [17.928,26.014]){
      const x=d*10.417;
      k.barrel(x,z,[[.081,.659,grey],[.553,.659,steel],[.622,.441,trim],
        [4.592,.441,steel],[4.942,.688]],14);
      block(x,0,z,1.217,1.218,5.02);
    }
    yield;
  }
  for(let j=0;j<6;j++){
    const x=j*4.667-11.673;
    k.box(x,4.863,21.113,.033,.014,16.094,grey);
    for(const z of [15.538,19.441,23.344,27.247]){
      k.box(x,4.802,z,.877,.108,.429,ink);
      k.face([x-.39,4.741,z-.179],[x+.39,4.741,z-.179],[x+.39,4.741,z+.179],
        [x-.39,4.741,z+.179],0xfff7e3,lamp);
    }
  }
  k.box(0,.098,21.046,35.926,.118,19.081,0xcccac2,slab);
}
