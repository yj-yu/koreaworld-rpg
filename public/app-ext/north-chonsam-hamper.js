import {rod} from './north-moorings.js';
import {persimmon} from './north-chonsam-fruit.js';
const {sin,cos,PI}=Math;

export function* hamper(k){
  const point=(t,y,r)=>[r*cos(t),y,.302+r*.749*sin(t)];
  const n=18;
  for(let i=0;i<n;i++){
    const a=i*2*PI/n,b=(i+1)*2*PI/n;
    k.face(point(a,.742,.157),point(b,.742,.157),[0,.742,.302],null,0x69432b);
    for(let j=0;j<8;j++){
      const y=.742+.024*j,r=.157+.0074*j;
      k.face(point(a,y,r),point(b,y,r),point(b,y+.024,r+.0074),point(a,y+.024,r+.0074),
        (i+j)%2?0xc08a48:0xdca765,null,.751);
    }
    rod(k,point(a,.931,.219),point(b,.931,.219),.013,0xb48051);
    if(i%2===0)rod(k,point(a,.744,.165),point(a,.931,.22),.008,0xe4b879);
  }
  yield;
  for(let j=0;j<6;j++){
    const t=j*1.047;
    persimmon(k,.128*cos(t),.885+.026*sin(3*t),.302+.085*sin(t),.0579,j);
  }
  for(let j=0;j<11;j++){
    const p=i=>{
      const t=PI*i/11;
      return [-.107,.928+.222*sin(t),.302+.143*cos(t)];
    };
    rod(k,p(j),p(j+1),.012,0x9d7147);
  }
}
