import {cx,cz,straight,level} from './north-jangja-course.js';

const {sin,cos,PI}=Math;
const steps=24;
const pale=0xe0e9e8,flour=0xcfdcdf,blue=0xaac2cd;
const border=19.672;
export function inside(x,z){
  const a=Math.max(0,Math.abs(x-cx)-straight);
  return a*a+(z-cz)**2<(border-.061)**2;
}
function dot(j,r,h){
  const s=j>=steps*2?-1:1,t=s>0?j:j-steps*2;
  if(t<=steps)return [cx+s*straight*(t/12-1),h,cz-s*r];
  const a=PI*(t-steps)/steps;
  return [cx+s*(straight+sin(a)*r),h,cz-s*cos(a)*r];
}
const frost=level;
export function* swept(k){
  for(let j=0;j<4*steps;j++){
    function layer(u,r,v,t,col){
      k.face(dot(j,u,r),dot(j+1,u,r),dot(j+1,v,t),dot(j,v,t),col);
    }
    layer(8.17,frost,9.15,frost,j%7?flour:pale);
    layer(9.15,frost,9.53,frost+.019,pale);
    layer(9.53,frost+.019,9.87,frost,flour);
    layer(9.87,frost,13.15,frost,j%4?0xaec4d0:blue);
    layer(13.15,frost,15.81,frost,j%5?0xb2c8d1:0xaec6d1);
    layer(15.81,frost,18.93,frost,0xb4cbd5);
    layer(18.93,frost,19.27,frost+.031,pale);
    layer(19.27,frost+.031,border,frost,flour);
    layer(border,frost,border,-.024,blue);
    if(j<steps||j>=2*steps&&j<3*steps){
      layer(0,frost,8.17,frost,flour);
    }else{
      const x=cx+(j<2*steps?1:-1)*straight;
      k.face([x,frost,cz],dot(j+1,8.17,frost),dot(j,8.17,frost),null,flour);
    }
    if(j%8===7)yield;
  }
}

export function* scoring(k){
  for(let n=0;n<460;n++){
    const j=n*17.197%95.24;
    const u=11.15+3.26*(n%3)+.623*sin(n*1.931)+.175*cos(n*.522);
    const d=Math.min(.963,96-j),w=.025+.014*sin(n*3.431);
    const l=u+.382*sin(n*1.207);
    const h=level+.006+.002*sin(n);
    k.face(dot(j,u,h),dot(j+d,l,h),dot(j+d,l+.007,h),
      dot(j,u+w,h),n%4?0xc2d4db:0x98b2bf);
    if(n%20===19)yield;
  }
}
