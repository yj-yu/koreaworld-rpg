import {rod} from './north-moorings.js';
import {rows} from './north-raksan-rows.js';

const oak=0x584234,metal=0x363c3e;
export function* aerials(k){
  for(const i of [0,1,2,4,5,7,9,10,12,14,15,16]){
    const [x,y,z,a,w,d,h,r]=rows[i];
    k.place(x,y-7.4,z,a);
    const side=i%3===1?1:-1,u=side*(w*.5+.129),v=d*.116;
    const H=h+r+2.393+i%4*.38,e=u+.027*(i%5-2)*H;
    rod(k,[u,-.629,v],[e,H,v+.118],.049,i%3?oak:metal);
    for(const t of [1.196,h-.307]){
      rod(k,[u-side*.277,t,v],[u+(e-u)*t/H,t,v+.118*t/H],.063,metal);
    }
    const angle=(27-a+.731*i)*Math.PI/180;
    const c=Math.cos(angle),s=Math.sin(angle);
    const p=(j,q,l=0)=>[e+c*j-s*q,H+l,v+s*j+c*q+.118];
    const n=i%4?1:5;
    if(n===5)rod(k,p(-.716,0),p(.717,0),.027,metal);
    for(let j=0;j<n;j++){
      const t=n===1?0:(j-2)*.319,half=.863-j*.076;
      rod(k,p(t,-half),p(t,half),n===1?.035:.019,metal);
    }
    rod(k,p(0,0,-.641),p(0,-.563),.016,metal);
    const end=[u-side*.162,h-.107,v+.566];
    const cable=[e-.287,H*.64,v+.394];
    rod(k,p(0,.153),cable,.01,0x292725);
    rod(k,cable,end,.01,0x292725);
    if(i%2===0)yield;
  }
  k.place(0,0,0,0);
}
