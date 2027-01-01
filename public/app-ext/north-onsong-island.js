import {axis,line} from './north-onsong-circuit.js';
import {shaft} from './north-pegae-tube.js';

const {sin,cos,PI,sqrt}=Math;
export function island(k,block){
  const base=k.floor(axis,line);
  k.place(axis,base,line,0);
  k.barrel(0,0,[
    [-.117,2.224,0xaaa49a],[.148,2.224,0xfffbe7],[.256,2.183,0xfaf6df],
    [.256,2.041,0xc9c5b7],[.216,2.041,0x6a663a],[.312,1.406,0x496632],[.52,.33]
  ],32);
  // The rows spiral gently into the centre of the island. Rather than
  // overlapping discs the flowers have a small cup with a dark throat.
  for(let i=0;i<50;i++){
    const a=i*2.39996323,w=sqrt((i+1)/50);
    const x=1.886*w*cos(a),z=1.886*w*sin(a);
    const h=.976-w*.42+.068*cos(17*a);
    const tint=[0xffebc9,0xed9a18,0xe94028,0xfbb828][(w*6|0)%4];
    shaft(k,[x*.917,h-.451,z*.917],[x,h,z],.124,i%3?0x799244:0x50703c,3,.056);
    for(let j=0;j<2;j++){
      const t=a+j*PI;
      const v=(l,r,b)=>[x+l*cos(t)-r*sin(t),h+b,z+l*sin(t)+r*cos(t)];
      k.face(v(0,0,-.238),v(.194,.144,-.131),v(.317,0,.012),v(.148,-.131,-.081),i%2?0x779335:0x96a934);
    }
    k.barrel(x,z,[[h-.103,.039,tint],[h+.031,.178,0xffc235],[h+.005,.047]],5);
  }
  k.place(0,0,0,0);
  block(axis,line,2.22,2.22,.741,24);
}
