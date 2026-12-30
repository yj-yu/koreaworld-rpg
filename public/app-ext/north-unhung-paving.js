import {floor} from './north-unhung-palette.js';
import {sand,wall} from './north-unhung-paper.js';

// The two long paths cross at the site origin. Reuse the grade at
// each corner so the joints stay together over more than 400 m.
export function panel(k,x,a,u,b,h,c,art){
  const y=floor(x)+h,t=floor(u)+h;
  k.face([x,y,b],[u,t,b],[u,t,a],[x,y,a],c,art);
}
export function edge(k,x,z,u,v,w,h,col){
  const dx=u-x,dz=v-z,r=w*.5/Math.hypot(dx,dz);
  const a=dz*r,b=-dx*r;
  const p=(x,z,h)=>[x,floor(x)+h,z];
  const A=p(x-a,z-b,h),B=p(u-a,v-b,h),C=p(u+a,v+b,h),D=p(x+a,z+b,h);
  const foot=([x,,z])=>p(x,z,-.164);
  k.face(A,B,C,D,col,wall);
  for(const [m,n] of [[A,B],[B,C],[C,D],[D,A]])
    k.face(foot(m),foot(n),n,m,col,wall,.79);
}
const grey=0xcbc8b8;
export function* paving(k){
  k.place(0,0,0,0);
  const patches=[
    [-126,-5.86,319,5.86,.118,0xb9b4a6],
    [-5.813,-103,5.813,-5.86,.118,grey],
    [-5.813,5.86,5.813,87,.118,grey],
    [126,5.86,318.81,83,.109,0xc4bdac],
    [-122,5.86,-5.813,83,.086,0xb5a183],
    [5.813,5.86,126,83,.086,0xb39f81],
    [-122,-103,-5.813,-5.86,.083,0xbba986],
    [5.813,-103,315,-5.86,.083,0xbba986]
  ];
  for(const [l,a,r,b,h,tint] of patches){
    const nx=Math.ceil((r-l)/10),nz=Math.ceil((b-a)/7.82),w=(r-l)/nx,d=(b-a)/nz;
    for(let i=0;i<nx;i++){
      const x=l+w*i;
      for(let j=0;j<nz;j++){
        const z=a+d*j,c=h<.1?tint:(j+i*3)%6?tint:0xb9b29f;
        panel(k,x,z,x+w,z+d,h,c,sand);
      }
      if(i%5===0)yield;
    }
  }
  for(const x of [-122,6.15]){
    for(const z of [-6,6])edge(k,x,z,x<0?-6.15:315,z,.288,.197,grey);
  }
  for(const u of [-6,6]){
    edge(k,u,-103,u,-6,.263,.171,grey);
    edge(k,u,6,u,83,.271,.171,grey);
  }
  for(const x of [128,190,253,265,302]){
    for(let j=0;j<31;j++)
      panel(k,x,6.198+2.414*j,x+4,8.584+2.414*j,.126,j%5?0xc9c6bc:0xc1bdaf,wall);
    yield;
  }
  return (x,z)=>{
    for(const [l,a,r,b,h]of patches)if(x>=l&&x<=r&&z>=a&&z<=b)return floor(x)+h;
  };
}
