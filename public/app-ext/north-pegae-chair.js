import {shaft,path} from './north-pegae-tube.js';

const alloy=0xbcc8cb,post=0xe3e7df,gunmetal=0x37404a;
export function chair(k){
  // Dogleg from the grip to the outside edge of the return wheel.
  // Seat faces +z. The frame down the back is clear of both helmets.
  k.box(0,-.035,0,.118,.133,.31,gunmetal);
  k.box(-.067,.013,.01,.03,.068,.16,alloy);
  path(k,[[0,-.03,0],[-.111,-.17,0],[-.295,-.31,0],
    [-.295,-.79,0],[-.293,-.87,-.096],[-.15,-.99,-.29],
    [0,-1.1,-.321],[0,-1.265,-.321]],.034,post,6);
  for(const s of [-1,1]){
    const e=.617*s;
    path(k,[[0,-1.239,-.322],[e*.92,-1.239,-.322],[e,-1.304,-.322],
      [e,-2.425,-.322],[e,-2.485,-.24],[e,-2.485,.207]],.029,alloy,5);
    path(k,[[e,-1.827,-.311],[e,-2.07,.25],[e,-2.107,.4],[0,-2.107,.4]],.025,post,5);
    k.box(e,-1.81,-.3,.087,.089,.088,gunmetal);
    k.box(s*.294,-2.461,-.009,.57,.098,.48,0x414859);
    k.box(s*.294,-2.155,-.26,.573,.366,.077,0x324250);
    k.box(s*.294,-2.057,-.303,.543,.037,.021,0x902a2b);
  }
  k.box(0,-2.489,.207,1.247,.058,.038,alloy);
  k.box(0,-2.107,.4,.277,.054,.051,0xc73627);
  shaft(k,[-.644,-2.322,-.288],[.644,-2.322,-.288],.035,post,5);
}
