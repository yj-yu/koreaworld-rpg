import {out} from './north-pegae-print.js';
import {shaft} from './north-pegae-tube.js';

const rail=0x436978;
export function steps(k,ground,block,add,l,r,h,s){
  k.place(0,0,0,0);
  const z=-4.465*s,n=s<0?20:8,tread=.368;
  const run=tread*n;
  const rise=(h-ground(r+run,z))/n;
  for(let j=1;j<=n;j++){
    const u=r+(j-1)*tread,y=h-j*rise;
    k.box(u+tread/2,y-.743,z,tread,1.486,2.343,0xb3b0ac);
    k.box(u+tread-.036,y-.008,z,.072,.025,2.347,0xebe8d8);
    add(u,u+tread,z-1.172,z+1.172,y+.004);
  }
  for(const v of [z-1.121,z+1.121]){
    const count=n/4;
    for(let i=0;i<=count;i++){
      const u=r+run*i/count;
      k.box(u,h+.407-4*i*rise,v,.069,1.225,.07,rail);
    }
    for(const t of [.473,1.003]){
      shaft(k,[r,h+t,v],[r+run,h+t-n*rise,v],.05,rail,5);
    }
    block(r+run/2,h-n*rise-.08,v,run+.073,.096,n*rise+1.12);
  }
  const y=h-(s===1?.111:.135);
  k.box(l-.194,y-.158,z,.388,.316,2.325,0xb3b0ac);
  add(l-.388,l,z-1.162,z+1.162,y);
  k.place(s>0?l+.255:r-.255,h,z,s>0?-90:90);
  k.box(0,3.494,0,1.532,.673,.102,rail);
  k.front(0,3.494,.063,1.398,.563,0xffffff,out);
  for(const a of [-.573,.573])k.box(a,3.983,0,.044,.441,.057,rail);
}
