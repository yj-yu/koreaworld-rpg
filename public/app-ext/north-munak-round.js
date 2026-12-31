const {cos,sin,PI,floor,min,max}=Math;
const left=-6.756,right=11.786,top=7.477,bottom=36.188;
const r=2.931,edge=right-left-2*r,q=r*PI*.5,first=.463;
export const half=edge+2*q+bottom-top-2*r;
export const stride=half/42,loadTime=3.103;
const speed=1.149,ramp=.617;
export const tripTime=loadTime+half/speed+ramp;
export const circuitTime=tripTime*2;
export const bay=[right,bottom-r-first,left,top+r+first];

// The path is centrally symmetric. Two straight walks, two quarter
// circles and 42 complete strides link the rests at the hay stands.
export function place(s){
  const turn=floor(s/half);
  let t=s-half*turn;
  let x,z,a;
  if(t<first){
    x=right;z=bay[1]+t;a=PI/2;
  }else if((t-=first)<q){
    a=PI/2+t/r;
    x=right-r+r*sin(a);z=bottom-r-r*cos(a);
  }else if((t-=q)<edge){
    x=right-r-t;z=bottom;a=PI;
  }else if((t-=edge)<q){
    a=PI+t/r;
    x=left+r+r*sin(a);z=bottom-r-r*cos(a);
  }else{
    x=left;z=bottom-r-(t-q);a=1.5*PI;
  }
  if(turn%2){x=left+right-x;z=top+bottom-z;}
  return [x,z,a+turn*PI];
}
export function round(ms,still){
  const seconds=still?16.781:ms*.001;
  const lap=floor(seconds/tripTime),u=seconds-tripTime*lap;
  const d=max(0,u-loadTime),t=min(d,tripTime-loadTime-d);
  const p=t<ramp?speed*.5*t*t/ramp:speed*(t-.5*ramp);
  const dist=lap*half+(d*2>tripTime-loadTime?half-p:p);
  const f=min(1,u/loadTime);
  const lean=sin(PI*f)**2;
  const q=lap%2===0?f:1-f;
  const amount=max(0,min(1,(q-.444)/.187));
  return {dist,lean,amount,still,point:place(dist)};
}
