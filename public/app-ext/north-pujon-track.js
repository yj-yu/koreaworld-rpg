// A pair of ruts runs through both rows. Stop on the shoulder of
// the mapped road. The back alley sits lower than the cart track.
import {road,wheel,loam,plank} from './north-pujon-paint.js';
import {plots} from './north-pujon-plots.js';

const {sin,abs,min,max}=Math;
export const side=[-1,1];
export const line=v=>-6.293+.017*v+.093*sin(v*.238);
export const half=v=>2.487+.432*max(0,min(1,(v-9)/28))+.057*sin(v)+.033*sin(3.731*v);
export const alley=u=>-5.11-.008*u-.112*sin(.331*u);

const thresholds=plots.filter(q=>!q.shed).map(q=>[
  q.u+5.295*q.side,q.v+4.382,q.y-1291.82
]);
const tread=(y,i)=>y+.137-.194*i;
// Follow the oblique kerb at the north shoulder of w416078039.
const edge=u=>49.574+.21*u;
export function lane(land){
  const dirt=(u,v)=>{
    const t=max(0,min(1,1+(v-edge(u))/2.478));
    return land(u,v)+.067+.008*(1-abs(u-line(v))/3.4)+.14*t;
  };
  function cross(u,v){
    if(v> -32&&v<edge(u)+.28&&abs(u-line(v))<half(v)+.018)return dirt(u,v);
    if(u> -99&&u<86&&abs(v-alley(u))<1.947)return land(u,v)+.053;
    if(v>=18.215&&v<25.77&&u-line(v)>3.759&&u-line(v)<10.887)return land(u,v)+.044;
    if(v< -19||v>13||v>0&&v<8)return;
    for(const [x,z,y]of thresholds){
      const i=Math.floor((v-z+.012)/.356);
      if(i>=0&&i<6&&abs(u-x)<.885+i*.03)return tread(y,i);
    }
  }
  return {dirt,cross};
}
export function* path(k,land,track){
  for(let i=0;i<48;i++){
    const point=(j,t,r=0)=>{
      const v=-32+(i+j)*79/48,u=line(v)+t*half(v);
      return [u,track.dirt(u,v)+r,v];
    };
    const p=(j,s)=>{
      const v=-32+(i+j)*79/48;
      const u=line(v)+s*(1.279+.026*sin(v*.52));
      return [u,track.dirt(u,v)+.003,v];
    };
    k.face(p(1,-1),p(1,1),p(0,1),p(0,-1),0xfff8e8,wheel);
    for(const s of side){
      const a=point(1,s),b=point(0,s);
      k.face(a,p(1,s),p(0,s),b,i%4===1?0xfff7e5:0xfdf5e3,road);
      k.face(a,b,point(0,s*1.116,-.082),point(1,s*1.116,-.082),0xcab78d,road,.84);
    }
    if(i%12===0)yield;
  }
  function lip(r,t){
    const u=line(47)+r,v=47+(edge(u)+.292-47)*t;
    return [u,track.dirt(u,v),v];
  }
  const r=half(47);
  for(const [a,b]of [[-r,-1.279],[-1.279,1.279],[1.279,r]]){
    k.face(lip(a,1),lip(b,1),lip(b,0),lip(a,0),0xfff8e8,a===-1.279?wheel:road);
  }
  for(let j=0;j<86;j++){
    const p=(t,s)=>{
      const u=-99+(j+t)*185/86,v=alley(u)+s*1.951;
      return [u,land(u,v)+.053,v];
    };
    k.face(p(0,1),p(1,1),p(1,-1),p(0,-1),0xeacfb1,road);
    if(j%24===0)yield;
  }
  for(const q of plots){
    if(q.shed)continue;
    const x=q.u+5.295*q.side;
    const y=q.y-1291.82,z=q.v+4.382;
    for(let i=0;i<6;i++){
      const v=z+.177+.356*i;
      const b=land(x,v)-.911,top=tread(y,i);
      k.box(x,(top+b)/2,v,1.77+.06*i,top-b,.383,0xcebfad,plank);
    }
    const p=(d,s)=>{
      const u=x+s*1.045,v=z+d;
      return [u,land(u,v)+.056,v];
    };
    k.face(p(3.109,-1),p(3.109,1),p(.792,1),p(.792,-1),0xe8d5b6,road);
  }
}
