import {rod} from './north-moorings.js';
const {sin,cos}=Math;
const greens=[0x376240,0x3c6b42,0x528146,0x5a8c47,0x456b35];
function* fir(k,x,z,y,h,n){
  const t=n*4.33;
  const trunk=(v,r=0,a=0)=>[x+r*cos(a)+v*.081*cos(t),y+h*v,z+r*sin(a)+v*.093*sin(t)];
  rod(k,trunk(-.08),trunk(.324),.061,0x544331);
  rod(k,trunk(.31),trunk(.972),.033,0x614c38);
  for(let j=0;j<11;j++){
    const v=.183+j*.074,r=h*(1-v)*.247;
    const start=trunk(v+.027);
    for(let l=0;l<6;l++){
      const a=l*1.047+j*1.31+t+.07*cos(t*l+j*l);
      const w=r*(1+.211*sin(7.41*l+t+j*1.49));
      const b=trunk(v+.154),p=trunk(v-.028+.021*sin(l*j+t),w,a);
      const left=trunk(v-.036,.699*w,a-.598),right=trunk(v-.029,.683*w,a+.589);
      const c=greens[(n+j+l)%5];
      k.face(left,p,b,null,c,null,.822);
      k.face(p,right,b,null,c,null,.771);
      k.face(start,p,left,null,0x315338);
      k.face(start,right,p,null,0x315839);
      for(const s of [-1,1]){
        const tip=trunk(v+.043,.911*w,a+s*.277);
        k.face(trunk(v+.021,.528*w,a),p,tip,null,0x629447);
      }
    }
    yield;
  }
}
export function* hedge(k,style,block){
  const {arch,tiled}=style;
  if(tiled)return;
  for(const s of [-1,1]){
    for(let i=0;i<3;i++){
      const x=s*(7.37+i*3.31),z=(arch?13.227:10.62)+i*.239;
      const y=s>0?-.022:-.061,h=2.688+.836*sin(i+1.56*s)**2;
      yield* fir(k,x,z,y,h,i+(s===1?3:0));
      block(x,z,.226,.231,h+y);
    }
  }
}
