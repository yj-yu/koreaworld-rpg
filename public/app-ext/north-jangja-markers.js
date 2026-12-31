import {level,at,round,cx,cz} from './north-jangja-course.js';
import {rod} from './north-moorings.js';

const red=0xca4934,chalk=0xf3e8ce,navy=0x34577c;
function gate(k,x,z,flip){
  const top=level+2.534,blue=flip<0?navy:red;
  k.box(x,level+.094,z,.318,.183,.447,0x61584e);
  rod(k,[x,level+.09,z],[x,top,z],.034,0x906842);
  for(let i=0;i<8;i++){
    const t=i/8;
    const p=(q,w)=>[x-q*.976,top-.126+.083*Math.sin(q*8)-q*q*.165
        -w*(1-q)*.499,z+.156*Math.sin(q*4-1)*q];
    const c=i<2?chalk:blue;
    if(i===7)k.face(p(t,0),p(t,1),p(1,0),null,c);
    else k.face(p(t,0),p(t,1),p(t+.125,1),p(t+.125,0),c);
  }
}
export function* markers(k){
  const p={};
  for(let j=0;j<26;j++){
    at(p,9.34,round(9.34)*j/26);
    const c=j%2?red:navy;
    k.box(p.x,level+.014,p.z,.338,.039,.34,0x58515b);
    k.barrel(p.x,p.z,[[level+.033,.135,c],[level+.193,.089,chalk],
      [level+.243,.066,c],[level+.367,.026,c],[level+.37,.004,c]],8);
    if(j%5===4)yield;
  }
  const x=cx+7,z=cz-14.38;
  k.box(x,level-.003,z,.092,.018,9.315,0x865551);
  for(const side of [-1,1]){
    gate(k,x,z+5.04*side,side);
    yield;
  }
}
