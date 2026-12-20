// Original shared geometry for the Chongsan-ri civic buildings.
import { PI, cos, sin, tint } from './model-kit.mjs';

export function cypress(m,x,z,h,phase,base=0){
  m.rect(x,z,.43,.43,h*.52);
  if(!m.near){
    m.ring(x,z,1.5,1.44,1.28,.20,.20,h,0x355335,6);
    return;
  }
  m.disc(x,z,.22,base,h*.70,0x604937,6);
  const u=i=>i*PI/4+phase;
  for(let j=0;j<5;j++){
    const w=1.62-.21*j,b=1.44+(h-1.44)*j*.16;
    const edge=i=>{
      const p=u(i),r=w*(1+.24*cos(j*7+p*3));
      return [x+r*cos(p),b+.29*sin(3*p+.62),z+r*sin(p)];
    };
    const t=[x+.1*sin(phase),Math.min(h,b+.38*h),z];
    for(let i=0;i<8;i++){
      const p=edge(i),q=edge(i+1);
      m.tri(p,q,t,tint(0x284631,.96+.088*j+.13*sin(i*15+j)));
      m.tri(q,p,[x,b-.42,z],0x253c29);
      if(j<4)m.tri(p,[x,b+2.1,z],[p[0]+.40*cos(u(i)-.9),b+1.3,p[2]+.4*sin(u(i)-.9)],0x476749);
    }
  }
}
