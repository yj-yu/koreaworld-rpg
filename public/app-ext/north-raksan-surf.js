// Four cast legs with tetrahedral symmetry. The lower three sit
// on the damp beach. Successive units turn into one another.
import {source} from './north-kimchaek-kit.js';

const tau=Math.PI*2;
const tones=[0xa09685,0x8d877e,0x78766f,0xb0a896];
function foot(k,x,y,z,a,tilt,h,color){
  const u=Math.cos(a),w=Math.sin(a),s=Math.sin(tilt),c=Math.cos(tilt);
  const pt=(v,t)=>{
    const r=(.393-.198*v)*h,d=Math.cos(t)*r,b=Math.sin(t)*r;
    const p=h*v*s+d*c;
    return [x+p*u-b*w,y+h*v*c-d*s,z+p*w+b*u];
  };
  const end=[x+h*s*u,y+h*c,z+h*s*w];
  for(let i=0;i<6;i++){
    const l=i*tau/6,r=(i+1)*tau/6;
    const A=pt(1,l),B=pt(1,r);
    k.face(pt(-.11,l),A,B,pt(-.11,r),color,null,.617);
    k.face(end,B,A,null,color);
  }
}
export function* surf(k,land,block){
  const r=source(8849);
  for(let i=0;i<24;i++){
    if(i===10||i===11||i===12)continue;
    const x=82.6+r()*2.368,z=7.12+i*1.889,h=.976+r()*.539;
    const y=land(x,z)+h*.421,a=r()*tau,col=tones[i%4];
    const up=i%3?.2+r()*.34:.92;
    for(let j=0;j<3;j++)foot(k,x,y,z,a+j*tau/3,1.911+.23*Math.cos(j*tau/3)*up,h,col);
    foot(k,x,y,z,a+Math.PI,up,h,col);
    block(x,y-h,z,h*1.78,h*1.53,2.13*h);
    if(i%4===0)yield;
  }
}
