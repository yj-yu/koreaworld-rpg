import {halls,roof} from './north-changsonggak-roof.js';

const lime=0xebe6d9,light=0xf6edd9,stone=0xe4ddcf,ash=0x888678;
const glass=0x374349,deep=0x53483c;
export const step=1.206;
export function hall(m){
  function base(x,w,d,h){
    m.block(x,-1.76,0,w+.072,step+1.76,d+.072,ash);
    m.block(x,step,0,w,h-step,d,lime);
    m.block(x,h-.617,0,w+.21,.176,d+.212,stone);
    m.block(x,h-.377,0,w+.677,.339,d+.824,light);
  }
  base(.47,21.244,18.284,5.298);
  for(const s of [-1,1]){
    for(const x of [-8.07,-6.247,6.247,8.07]){
      m.pane(x,1.586,9.188*s,1.483,2.017,glass,s);
    }
    m.block(.037,step,9.177*s,4.256,2.696,.238,deep);
    if(s<0)for(const x of [-4.037,4.037])m.pane(x,1.93,-9.193,1.636,1.702,glass,-1);
  }
  m.block(.034,3.972,9.353,4.911,.886,.258,0x69412b);
  m.hit(.47,0,21.24,18.3,8.172);
  for(const s of [-1,1]){
    const x=s>0?17.58:-17.051,w=s>0?12.986:13.872;
    base(x,w,22.938,5.478);
    for(const end of [1,-1]){
      for(const u of [-4.215,-2.545,2.545,4.215])m.pane(x+u,1.615,11.513*end,1.441,2.19,glass,end);
      m.block(x,1.417,11.495*end,3.144,2.57,.106,0xd7d0c3);
    }
    const outside=x+s*(w*.5+.063);
    for(let i=-3;i<=3;i++){
      m.pane(outside,1.92,i*2.917,1.769,1.846,glass,0,-s);
    }
    m.hit(x,0,w,22.968,8.137);
  }
  for(const section of halls)roof(m,section);
}
