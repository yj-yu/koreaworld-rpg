import {pebble,brick} from './north-chilbo-paint.js';

// Follow the fork of the road. The western pairs have short walls
// between their entrances, not a gate in front of the little shed.
const depth=[0,3.68,0,4.05,0,5.365,0,5.08,5.44,6.22,5.728,5.52,
  6.684,5.73,5.768,5.893,5.724,4.918,6.25,5.476,4.841];
export function court({x,z,w,n,lip,sign}){
  const gap=x+w*.748*sign,back=z+lip+.183,length=depth[n];
  const l=x-w-.27,r=x+w+.27;
  const a=n<7?x-w*.748+1.75:sign<0?gap+1.715:l;
  const b=n<7?x+w*.748-1.75:sign>0?gap-1.715:r;
  return {n,x,z:back+length,gap,l,r,a,b,back,length};
}
function wall(k,read,block,u,v,p,q,stone){
  const length=Math.hypot(p-u,q-v);
  if(length<.121)return;
  const angle=p===u?90:0,parts=Math.ceil(length/3.517);
  for(let j=0;j<parts;j++){
    const d=(j+.5)/parts,x=u+(p-u)*d,z=v+(q-v)*d,h=read(x,z);
    const w=length/parts;
    k.place(x,h,z,angle);
    k.box(0,.164,0,w,1.139,.203,0xb5afaa,stone?pebble:brick);
    k.box(0,.718,0,w+.016,.093,.288,0xdcd6ca);
    k.box(0,.808,0,w+.03,.092,.349,0x837a73);
    block(x,h-.407,z,w,.244,1.278,angle);
  }
}
function gate(k,read,block,gap,v,sign,n){
  const x=gap+sign*1.471,y=read(x,v);
  k.place(x,y,v,0);
  k.box(0,.437,0,.426,1.596,.415,0xdac4b3,brick);
  k.box(0,1.206,0,.556,.14,.493,0xd8d0c5);
  k.box(0,1.311,0,.541,.078,.478,0x99908b);
  block(x,y-.366,v,.481,.431,1.714);
  const a=sign*(79+n%5*2),t=a*Math.PI/180;
  const center=x-sign*.636*Math.cos(t),z=v-sign*.636*Math.sin(t);
  const green=n%3?0x418368:0x47736e;
  k.place(center,y,z,a);
  k.box(0,.661,0,1.248,.653,.086,green);
  k.box(0,1.222,0,1.27,.086,.102,green);
  for(let i=-3;i<=3;i++)k.box(i*.196,1.073,0,.073,.313,.063,0x52936d);
  k.box(0,.383,0,1.254,.133,.098,0x305e54);
  block(center,y+.225,z,1.27,.123,1.049,a);
}
export function* border(k,q,read,block){
  const {a,b,l,r,z,gap,n,back}=court(q);
  const stone=n%4>0;
  wall(k,read,block,a,z,b,z,stone);
  yield;
  if(n>=7){
    const side=q.sign>0?l:r;
    wall(k,read,block,side,back-.56,side,z,stone);
    if(n%3!==1){
      for(const sign of [-1,1])gate(k,read,block,gap,z,sign,n);
    }else{
      for(const sign of [-1,1]){
        const x=gap+sign*1.418,h=read(x,z);
        k.place(x,h,z,0);k.box(0,.365,0,.362,1.274,.376,0xdacdb8);
        block(x,h-.276,z,.391,.396,1.28);
      }
    }
  }
  yield;
}
