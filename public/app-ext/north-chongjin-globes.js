import {rod} from './north-moorings.js';
import {lamp,iron,creamWhite} from './north-chongjin-yard-paint.js';
import {around} from './north-chongjin-circle.js';

const {sin,cos,PI}=Math;
const blue=0x2f6081,powder=0x599ab5,gold=0xeeca71;

function globe(k,u,h,v,r,col){
  const p=(i,j)=>{
    const a=i*PI/4,b=(j-2)*PI/4;
    return [u+r*cos(a)*cos(b),h+r*sin(b),v+r*sin(a)*cos(b)];
  };
  for(let i=0;i<8;i++){
    k.face(p(i,1),p(i+1,1),p(i,0),null,col,lamp,.687);
    for(let j=1;j<3;j++)k.face(p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),col,lamp,.94);
    k.face(p(i,3),p(i+1,3),p(i,4),null,col,lamp);
  }
}
function* crown(k){
  for(let j=0;j<8;j++){
    const a=j*PI/4,c=cos(a),s=sin(a);
    const p=(d,h)=>[d*c,h,d*s];
    rod(k,p(.131,6.161),p(.608,6.366),.043,blue);
    rod(k,p(.608,6.366),p(.904,6.758),.031,powder);
    rod(k,p(.181,6.458),p(.732,6.568),.022,blue);
    rod(k,p(.681,6.512),p(.681,6.334),.027,blue);
    k.barrel(c*.904,s*.904,[[6.656,.052,iron],[6.754,.142,blue],
      [6.829,.151,blue]],7);
    globe(k,...p(.904,6.964),.201,j%2?gold:0xfbd887);
    yield;
  }
  globe(k,0,7.217,0,.235,gold);
  globe(k,0,7.883,0,.144,0xb54532);
}
export function* lights(k,read,block){
  // The painted base, shallow bowl and ring of globe heads on the
  // avenue appear in the view back towards Chongjin station.
  for(const theta of [.684,PI-.684]){
    const [x,z]=around(theta,.807),y=read(x,z);
    k.place(x,y,z,0);
    k.barrel(0,0,[[-.12,.252,blue],[.13,.265,blue],[.31,.19,powder],
      [1.216,.134,creamWhite],[1.285,.116,blue],[4.951,.089,powder],
      [5.868,.089,blue],[5.93,.16,blue],[6.125,.102,iron],
      [6.16,.218,blue],[6.21,.323,powder],[6.337,.374,blue],
      [6.46,.181,blue],[7.438,.067,powder],[7.86,.033]],10);
    for(let j=0;j<4;j++){
      const t=j*PI/2,c=cos(t),s=sin(t);
      rod(k,[.29*c,.044,.29*s],[.129*c,.563,.129*s],.045,blue);
    }
    yield* crown(k);
    block(x,y,z,.49,.49,6.445);
    yield;
  }
}
