import {booth,front,store,rent,glow} from './north-pegae-print.js';
import {shaft} from './north-pegae-tube.js';
import {wings} from './north-pegae-lots.js';

const cream=0xeee5c9,rail=0x32576b;
function gate(k,label,width){
  k.box(0,1.437,.269,2.44,2.83,.095,0x493732);
  for(const j of [-1,1]){
    const x=.544*j;
    k.box(x,1.421,.331,1.035,2.624,.103,0x936140);
    k.front(x,1.675,.396,.825,1.781,0x345063);
    k.box(x,.431,.399,.768,.347,.037,0x744234);
    k.box(x,2.179,.398,.849,.058,.065,cream);
    k.box(x,1.679,.399,.046,1.805,.059,cream);
    k.box(j*.138,1.12,.469,.044,.432,.052,0xceab7d);
    k.box(j*1.737,1.41,1.251,.137,2.849,.136,0x4c3732);
    k.box(j*1.737,.179,1.251,.253,.356,.258,0xb0a69b);
    shaft(k,[j*1.73,2.27,1.25],[j*1.16,2.848,1.25],.071,0x67432b);
  }
  k.box(0,2.868,.85,4.365,.177,1.867,cream);
  k.box(0,3.024,.85,4.564,.166,1.919,0x476f73);
  k.box(0,2.811,1.184,1.079,.078,.22,0xffedbf,glow);
  k.box(0,3.323,1.672,width+.18,.845,.135,0x534739);
  k.front(0,3.326,1.747,width,.727,0xffffff,label);
}
export function* doors(k,ground,block,add){
  let i=0;
  for(const row of wings)for(const [x,z,a,w,d,y,,,slot]of row){
    if(!slot)continue;
    const r=a*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
    const u=w*((slot-.5)/Math.max(2,Math.round(w/3.83))-.5);
    const l=x+u*c-s*d/2,b=z+u*s+c*d/2;
    const h=y+.07;
    k.place(l,h,b,a);
    gate(k,[booth,store,front,rent][i],[2.38,3.267,4.195,3.073][i++]);
    for(const v of [-1.736,1.736]){
      block(l+v*c-1.25*s,h-.4,b+v*s+1.25*c,.248,.242,3.25,a);
    }
    let n=1,rise;
    const tread=.349;
    for(let j=0;j<5;j++){
      const q=1.91+tread*n;
      const dy=h-ground(l-s*q,b+c*q);
      n=Math.max(1,Math.ceil(dy/.16));rise=dy/n;
    }
    for(let j=0;j<=n;j++){
      const g=j?1.91+(j-1)*tread:.064,e=1.91+tread*j;
      const p=-j*rise;
      k.box(0,p-1.01,(g+e)/2,3.867,2.02,e-g,0xa8a49b);
      k.box(0,p-.04,e-.081,3.882,.091,.168,0xd8d4c6);
      add(-1.934,1.934,g,e,h+p+.005,l,b,c,s);
    }
    for(const v of [-1.811,1.811]){
      const dist=n*tread;
      for(const j of [0,.5,1]){
        k.box(v,.471-j*n*rise,1.815+dist*j,.063,.967,.063,rail);
      }
      for(const t of [.482,.966]){
        shaft(k,[v,t,1.815],[v,t-n*rise,1.815+dist],.048,rail,5);
      }
      const f=1.815+dist*.5;
      block(l+c*v-s*f,h-n*rise,b+s*v+c*f,.099,dist+.073,1.013+n*rise,a);
    }
    yield;
  }
}
