import {source} from './north-kimchaek-kit.js';

const {sin,cos,PI}=Math;
const hues=[0xe97818,0xff8722,0xe86916,0xffa120];

export function persimmon(k,x,y,z,r,i){
  const col=hues[i%4];
  const p=(a,m,h)=>[x+cos(a)*r*m,y+r*h,z+sin(a)*r*m];
  for(let j=0;j<7;j++){
    const a=j*PI*2/7,b=(j+1)*PI*2/7;
    k.face(p(b,.79,-.434),p(a,.79,-.434),p(0,0,-.744),null,col,null,.786);
    k.face(p(a,.79,-.434),p(b,.79,-.434),p(b,1,.207),p(a,1,.207),col,null,.842);
    k.face(p(a,1,.207),p(b,1,.207),p(b,.58,.584),p(a,.58,.584),col);
    k.face(p(a,.58,.584),p(b,.58,.584),p(0,0,.656),null,0xffb434);
  }
  for(let j=0;j<4;j++){
    const a=j*PI/2;
    k.face(p(a-.726,.29,.713),p(a,.86,.486),p(a+.726,.29,.713),
      p(0,0,.864),0x50602d);
  }
}

export function* fruit(k,crop){
  const r=source(13);
  for(const [i,[x,y,z]]of crop.entries()){
    const radius=.068+.023*r();
    const w=.009;
    k.face([x-w,y-.1,z],[x+w,y-.1,z],[x+w,y+.027,z],[x-w,y+.027,z],0x604635);
    k.face([x,y-.1,z-w],[x,y-.1,z+w],[x,y+.027,z+w],[x,y+.027,z-w],0x543d25);
    persimmon(k,x,y-.139,z,radius,i);
    if(i%9===8)yield;
  }
}
