import {halls,planes} from './north-changsonggak-roof.js';

const knots=[-1,-.877,-.59,0,.59,.877,1];
const celadon=[0x8fab9f,0x85ab9b,0x829f96,0x98b7a9];
const rim=0x5d796d,base=0x314436,light=0xd4c8ae;

function line(point,t,f,h){
  let j=1;
  while(j<knots.length-1&&knots[j]<t)j++;
  const a=knots[j-1],b=knots[j];
  const p=point(a,f,h),q=point(b,f,h);
  for(let j=0;j<3;j++)p[j]+=(q[j]-p[j])*(t-a)/(b-a);
  return p;
}

function rib(k,side,i,count){
  const {point}=side;
  const a=(i+.14)*2/count-1,b=(i+.86)*2/count-1,t=(a+b)/2;
  const col=celadon[(i*7+Math.floor(i/5))%4];
  let row;
  for(const f of [-.01,.36,.723,1]){
    const p=[line(point,a,f,-.012),line(point,t,f,.086),line(point,b,f,-.012)];
    if(row){
      k.face(row[0],row[1],p[1],p[0],rim);
      k.face(row[1],row[2],p[2],p[1],col);
    }else{
      const l=line(point,a,f,-.075),r=line(point,b,f,-.075);
      k.face(l,r,p[2],p[0],base);k.face(p[0],p[2],p[1],null,rim);
      k.face(l,line(point,t,f,-.125),r,null,rim);
    }
    row=p;
  }
}

export function* courses(k){
  for(const hall of halls){
    for(const side of planes(hall)){
      const {point,width}=side;
      const n=Math.round(2*width/.255);
      for(let i=0;i<n;i++){
        rib(k,side,i,n);
        if((i+1)%48===0)yield;
      }
      for(let i=1;i<knots.length;i++){
        const a=knots[i-1],b=knots[i];
        const p=(j,h)=>point(j,-.0017,h);
        k.face(p(a,-.178),p(b,-.178),p(b,-.114),p(a,-.114),light);
      }
    }
    yield;
  }
}
