// Open the middle doors onto the corridor between the tables. The
// threshold aligns with the top step and has no collision across it.
import {sill,wall} from './north-hoeryong-pavement.js';
import {porcelain,pine,lattice,curtain,tube,menu,hills} from './north-hoeryong-paint.js';
const sides=[-1,1],jade=0x4c6461,silver=0xe1ddd0,gold=0xc0944e;
const wood=0x9c6243,poplar=0xc99462;

export function* parlour(k,block){
  const y=sill,z=wall,r=wall-8.08;
  const wainscot=0x7e998c;
  k.box(0,y-.32,z-4.046,20,.64,8.092,0xb9a995);
  k.box(0,y+3.381,z-4.06,19.95,.157,8.031,0xf0e5cf);
  k.box(0,y+1.698,r+.078,19.99,3.357,.184,0xe9d3b8);
  k.box(0,y+.518,r+.212,19.84,1.051,.101,wainscot);
  k.box(0,y+1.042,r+.22,19.84,.078,.104,0x476b5f);
  block(0,y-.43,r+.113,19.99,.29,4.9);
  for(const d of sides){
    const v=d*6.644;
    block(d*6.64,y-.49,z-.04,6.76,.314,4.91);
    block(d*9.91,y-.49,z-4.038,.178,8.085,4.91);
    k.box(d*9.89,y+1.68,z-4.056,.178,3.41,8.055,0xeadfc9);
    k.box(v,y+1.663,z-.143,6.639,3.347,.204,0xe9d7c2);
    k.box(v,y+2.066,z-.261,4.392,1.641,.093,jade);
    k.box(v,y+2.064,z-.344,4.298,1.514,.079,0xeaf0cd,curtain);
    k.box(d*5.92,y+2.11,r+.22,5.592,2.25,.146,0x653f27);
    k.front(d*5.92,y+2.114,r+.305,5.483,2.116,0xfcfbf4,hills);
    k.box(d*6.64,y+.5,z-.269,6.626,1.01,.081,wainscot);
    for(const a of [2.93,6.327]){
      k.box(d*a,y+3.197,z-3.206,.383,.169,1.575,silver);
      k.box(d*a,y+3.095,z-3.206,.25,.044,1.381,0xf8ffff,tube);
    }
    yield;
  }
  // Small tile courses with occasional warm and cold squares.
  for(let i=0;i<5;i++)for(let j=0;j<2;j++){
    const a=-10+i*4,b=z-j*4;
    k.face([a,y+.007,b],[a+4,y+.007,b],[a+4,y+.007,b-4],[a,y+.007,b-4],
      (i+j)%2?0xd3bdab:0xccb5a2,porcelain);
  }
  for(const d of sides){
    for(const a of [1.27,2.233,3.273])k.box(d*a,y+1.69,z,.113,3.38,.186,jade);
    for(const a of [1.74,2.75]){
      k.box(d*a,y+1.243,z-.022,.97,2.46,.083,0x7d8e87,curtain);
      k.box(d*a,y+.493,z,.951,.938,.106,poplar,pine);
      k.front(d*a,y+1.351,z+.087,.081,.647,0xb9aa79);
    }
    k.box(2.294*d,y+2.74,z,2.009,.557,.093,silver,lattice);
    k.box(2.272*d,y+1.121,z+.06,2.017,.085,.119,jade);
    block(2.277*d,y-.38,z-.02,2.134,.302,4.25);
    for(const m of [-.274,.274])k.box(d*1.34,y+1.268+m,z+.174,.054,.073,.156,gold);
    k.box(d*1.34,y+1.267,z+.266,.042,.634,.051,gold);
  }
  k.box(0,y+3.231,z,6.69,.566,.268,jade);
  k.box(0,y+2.722,z,2.47,.552,.085,silver,lattice);
  k.box(0,y+2.401,z,6.692,.114,.177,jade);
  k.box(0,y+3.115,z+.176,6.584,.092,.09,gold);
  k.box(-2.215,y+1.809,z+.228,.749,.961,.064,wood);
  k.front(-2.215,y+1.817,z+.274,.712,.905,0xffffff,menu);
  yield;
}
