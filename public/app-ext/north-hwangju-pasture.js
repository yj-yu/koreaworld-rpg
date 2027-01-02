// Windbreak spray, clover heads and the short grasses at the hive
// entrances. The bottom half of the wax sheet holds these cutouts.
import {source} from './north-kimchaek-kit.js';
const {cos,sin,sqrt,hypot,floor,round}=Math;

export const spray=[3,66,120,60],meadow=[133,66,120,60],clover=[263,66,120,60];

export function* foliage(data){
  const next=source(2140);
  function put(x,y,r,g,b,v){
    if(x<1||x>190||y<1||y>62)return;
    const p=(x+(63-y)*256)*4;
    data[p]=r*v;data[p+1]=g*v;data[p+2]=b*v;data[p+3]=255;
  }
  function line(x,z,a,b,r,g,h,v){
    const n=1+floor(hypot(a-x,b-z));
    for(let i=0;i<=n;i++)put(round(x+(a-x)*i/n),round(z+(b-z)*i/n),r,g,h,v);
  }
  // Small groups of leaves turn out from a central vein.
  for(let j=0;j<13;j++){
    const side=j%2===0?-1:1;
    const x=31+side*(16+8*next())*sqrt(1-j/13),y=46-j*3;
    line(31,57-j*2,x,y,101,87,55,.9);
    for(let i=0;i<65;i++){
      const a=next()*6.283,d=next()*9;
      const u=x+.739*d*cos(a)+(31-x)*next()*.66,v=y+d*sin(a);
      if(u<4||u>58||v<4)continue;
      const tone=.56+.421*next()-.003*v;
      line(u,v,u+2.7*sin(i),v+2.8*cos(a+.59),252,250,215,tone);
    }
    if(j%2===1)yield;
  }
  for(const x0 of [96,161]){
    for(let i=0;i<150;i++){
      const x=x0+next()*46-23,y=54-45*next()*(1-((x-x0)/26)**2);
      const u=x+sin(i)*5+(x-x0)*.089;
      const value=.48+next()*.52;
      line(x,59,u,y,143,182,78,value);
      line((u+x)/2,(y+59)/2,u,y,197,213,89,value);
      if(x0===161&&i%9===0){
        const m=round(u),n=round(y);
        put(m-1,n,250,197,171,.91);put(m,n,255,249,221,1);
        put(m+1,n,247,238,218,1);put(m,n+1,244,162,124,.93);
      }
    }
    yield;
  }
}
