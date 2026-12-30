import {source} from './north-kimchaek-kit.js';
import {sweep} from './north-oxen.js';
import {bay} from './north-munak-round.js';
import {wood} from './north-munak-swatch.js';

const {cos,sin,PI}=Math;
const pale=0xbca16e,dark=0x795436,hemp=0xa58044;
export const stand=.78,grip=.201;
export function sheaf(k,r){
  sweep(k,[[-.689,.019,.031,.141,.105,dark],[-.347,0,0,.151,.16,hemp],
    [0,-.019,0,.132,.137,pale],[.349,0,0,.163,.172,0x927040],
    [.631,.026,0,.177,.176,pale]],11);
  for(const d of [-1,1]){
    const x=grip*d;
    sweep(k,[[x-.024,0,0,.162,.165,dark],[x+.021,0,0,.164,.163,dark]],11);
  }
  for(let i=0;i<38;i++){
    const a=i*PI*.715,y=sin(a),z=cos(a);
    const x0=-.638-r()*.139,x1=.584+r()*.271,rad=.168+r()*.03;
    const p=(u,h,w)=>[u,y*h+w*z+.032*Math.abs(u),z*h-w*y];
    const c=[0xd7bc7b,0x9d6e3c,0xa28f56,0xc49c61,0x776035][i%5];
    for(const x of [x0,x1]){
      const d=x<0?-1:1;
      const tip=rad*r()+.141;
      k.face(p(d*.191,.144,-.013),p(x,tip,-.021),p(x,tip,.011),p(d*.191,.144,.017),c);
      k.face(p(x,tip,.011),p(x+.132*d,tip-.068,0),p(x,tip,-.021),null,c);
    }
  }
}
export function* racks(k,floor,block){
  const r=source(572);
  for(let i=0;i<2;i++){
    const x=bay[i*2]+(i?-stand:stand),z=bay[i*2+1],y=floor(x,z);
    k.place(x,y,z,i?90:-90);
    k.box(0,.679,0,1.529,.058,.488,0xd6bda2,wood);
    for(const d of [-1,1]){
      for(const j of [-1,1]){
        k.box(d*.647,.337,j*.176,.069,.768,.063,0x755d48);
        k.box(d*.693,.754,j*.197,.069,.163,.064,0x947255);
      }
      k.box(0,.629,.197*d,1.594,.113,.056,0xc5b198,wood);
    }
    for(let j=0;j<3;j++){
      k.place(x,y+[.181,.489,.867][j],z,i?90:-90);sheaf(k,r);yield;
    }
    block(x,y,z,.497,1.579,1.069);
  }
  k.place(0,0,0,0);
}
