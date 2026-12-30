import {rod} from './north-moorings.js';

const steel=0x55595e,hem=0xe7e9e6,cloth=0xf7f6f2;
const w=.836,b=-1.024,f=.538,h=2.067;
function* fringe(k,x,z,p,q){
  const dx=p-x,dz=q-z;
  for(let j=0;j<10;j++){
    const pt=(u,y)=>[x+u*dx,h-y,z+u*dz];
    for(let i=0;i<5;i++){
      const r=i=>.095+.097*Math.sin(Math.PI*i/5);
      const a=(j+(i+.003)/5)/10,c=(j+(i+.997)/5)/10;
      const lo=pt(a,r(i)),hi=pt(c,r(i+1)),m=pt(c,0),n=pt(a,0);
      k.face(lo,hi,m,n,hem,null,.889);
      k.face(hi,lo,n,m,cloth,null,.816);
    }
    if(j%5===0)yield;
  }
}
export function* canopy(k){
  for(const d of [-1,1]){
    rod(k,[.548*d,.639,-.262],[.548*d,h,-.262],.013,steel);
    for(const z of [f,b]){
      rod(k,[.548*d,1.703,-.262],[.548*d,h,z],.009,steel);
      rod(k,[.548*d,h,z],[w*d,h,z],.011,steel);
    }
    rod(k,[.548*d,h,f],[.548*d,h,b],.012,steel);
    rod(k,[w*d,h,f],[w*d,h,b],.012,hem);
    yield;
  }
  const corners=[[-w,f],[w,f],[w,b],[-w,b]],m=(b+f)*.5;
  for(let i=0;i<4;i++){
    const [x,z]=corners[i],[p,q]=corners[(i+1)%4];
    const a=[x,h,z],e=[p,h,q],t=[0,h+.123,m];
    k.face(a,e,t,null,i%2?hem:cloth);
    k.face(e,a,t,null,hem,null,.904);
    rod(k,a,t,.011,0xcbcfcc);
    rod(k,a,e,.014,hem);
    yield* fringe(k,x,z,p,q);
  }
}
