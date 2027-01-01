// The cobbled way bends at the T junction in front of the open gate.
// Leave the east and west approaches on the ordinary road surface.
import {stones,gravel} from './north-pukan-paint.js';
import {court} from './north-pukan-plots.js';
const {abs,cos,sin,PI,min,max,ceil}=Math;
const first=-45.08,last=42.42,width=2.73;
export function axis(u){
  if(u< -32.21)return 4.28+.06466*(u+32.21);
  if(u<.05)return -.03-.1336*(u-.05);
  return u<29.88?-.03-.00067*(u-.05):-.05+.323*(u-29.88);
}
const a=court.yaw*PI/180,c=cos(a),s=sin(a);
const dx=(x,z)=>c*(x-court.u)+s*(z-court.v);
const dz=(x,z)=>c*(z-court.v)-s*(x-court.u);
export function road(ground,rise){
  function crown(u,v){
    const x=min(u-first,last-u),r=abs(v-axis(u));
    return ground(u,v)+.165+.019*(1-r/width)-.089*max(0,1-x/2.1);
  }
  function walk(u,v){
    if(u> -3&&u<3&&v< -2.74&&v> -11){
      const x=dx(u,v),z=dz(u,v);
      if(abs(x)<=2.12&&z>=-2.29&&z<5.48){
        if(z< -1.51)return rise+.251;
        if(z< -1.19)return rise+.129;
        return rise+.031;
      }
    }
    if(u>=first&&u<=last&&abs(v-axis(u))<=width)return crown(u,v);
    if(v>=2.67&&v<=9.61&&abs(u-.036*v)<2.58)return ground(u,v)+.161;
  }
  return {crown,walk};
}
export function* pave(k,ground,{crown}){
  const bounds=[first,-32.21,.05,29.88,last];
  const cut=[-width,-2.42,-1.87,0,1.87,2.42,width];
  const tone=[0xb7a78c,0xdcc9ad,0xfff7e8,0xf7f2e7,0xe4d6c2,0xb2a188];
  for(let i=1;i<bounds.length;i++){
    const from=bounds[i-1],dist=bounds[i]-from,n=ceil(dist/2.66);
    for(let j=0;j<n;j++){
      const p=(t,z,h=0)=>{
        const u=from+dist*(j+t)/n,v=axis(u)+z;
        return [u,crown(u,v)+h,v];
      };
      for(let r=0;r<cut.length-1;r++){
        const b=cut[r],f=cut[r+1];
        k.face(p(0,f),p(1,f),p(1,b),p(0,b),tone[r],
          r===2||r===3?stones:[267,4,113,Math.ceil(37*(f-b))]);
      }
      for(const z of [-width,width]){
        k.face(p(0,z,-.187),p(1,z,-.187),p(1,z),p(0,z),0x746756);
      }
      if(j%5===0)yield;
    }
  }
  for(let i=0;i<3;i++){
    function p(x,t){
      const v=2.6+2.337*(i+t),u=x+.036*v;
      return [u,ground(u,v)+.161,v];
    }
    for(const x of [-2.58,0]){
      const d=x+2.58;
      k.face(p(x,1),p(d,1),p(d,0),p(x,0),0xfdf5e9,stones);
    }
  }
  for(const s of [-1,1]){
    for(let j=0;j<17;j++){
      const p=(x,z)=>{
        const u=s*x,v=axis(u)+z;
        return [u,ground(u,v)+.061,v];
      };
      const x=2.62*j;
      for(const side of [-1,1]){
        const a=side*2.6,b=side*5.88;
        if(x<2.8&&side>0)continue;
        k.face(p(x,a),p(x,b),p(x+2.62,b),p(x+2.62,a),0xfaf3e6,gravel);
      }
    }
  }
}
