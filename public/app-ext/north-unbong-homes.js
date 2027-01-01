import {roof,bays} from './north-unbong-roof.js';
import {balcony,windowBay} from './north-unbong-frames.js';
import {entrance} from './north-unbong-entrance.js';
import {siding} from './north-unbong-print.js';

// Positions in metres from the southern block, measured along
// the farm lane. Both blocks and their exact plots are estimates.
export const row=[[0,.592,1.313],[-11.32,1.073,-30.1]];
const cream=0xeee3cf,white=0xfffcf1;
const joinery=0xaaa294,dark=0x968972;
const baysX=[[-10.916,3.788],[-2.229,3.513],[1.536,3.246],[10.588,4.138]];

function sides(k,i){
  for(const s of [-1,1]){
    const x=s*12.987,paint=i?cream:white;
    k.face([x,8.471,-4.854],[x,8.471,4.854],[x,10.919,0],null,paint);
    k.face([x,8.385,-4.738],[x,8.385,4.738],[x,8.521,4.738],[x,8.521,-4.738],paint);
    k.face([x+.012*s,9.5,-.34],[x+.012*s,9.5,.34],[x+.012*s,9.911,.34],[x+.012*s,9.911,-.34],dark);
    for(const h of [9.575,9.712,9.851])k.box(x+s*.047,h,0,.111,.076,.69,cream);
    k.box(x+s*.03,.18,0,.107,.38,9.536,joinery);
    k.box(x+s*.093,4.219,4.241,.092,8.423,.12,joinery);
    k.box(x+s*.106,.344,4.308,.148,.42,.313,0x69675f);
    for(const h of [.858,2.438,4.992,7.328])k.box(x+s*.092,h,4.247,.138,.061,.172,dark);
  }
}

export function* homes(k){
  for(const [i,[u,h,v]] of row.entries()){
    const colour=i?0xe5c59e:0xe2bb76,back=i?white:cream;
    k.place(u,h,v,0);
    k.box(0,-.724,0,26.137,1.575,9.622,0x9f917b);
    k.box(0,4.4,0,25.959,8.81,9.491,white);
    k.box(0,.072,0,26.175,.219,9.644,0xcabfa7);
    sides(k,i);
    for(const [j,x]of bays.entries()){
      const paint=(j+i)%2?colour:white;
      k.box(x,3.563,5.073,4.662,9.985,.844,paint);
      k.box(x,-.216,5.085,4.768,.623,.96,0xaca08c);
      k.front(x,-.271,5.571,4.71,.472,0xb0a594,siding);
      for(let storey=0;storey<3;storey++){
        windowBay(k,x+.61,storey*2.801+1.553,5.494,2.345,1.536,storey+j+i);
        windowBay(k,x-1.373,storey*2.801+1.49,5.494,.777,1.614,storey+j);
      }
      yield;
    }
    for(let j=0;j<baysX.length;j++){
      const [x,w]=baysX[j];
      for(let t=0;t<3;t++){
        if(j===1&&t===0)entrance(k,x,false);
        else balcony(k,x,t*2.801,w,(j+i)%2?colour:cream,j,t);
      }
      yield;
    }
    yield* roof(k,i?0xfde7dc:0xfff5f0,i?white:colour);
    k.place(u,h,v,180);
    k.front(0,4.301,4.753,6.675,8.315,colour);
    for(const x of [-10.541,-6.467,-2.388,2.038,6.127,10.551]){
      for(let j=0;j<3;j++){
        if(j===0&&x===2.038)entrance(k,x,true);
        else windowBay(k,x,1.471+2.81*j,4.763,2.052,1.498,j+i);
      }
      yield;
    }
  }
  k.place(0,0,0,0);
}
