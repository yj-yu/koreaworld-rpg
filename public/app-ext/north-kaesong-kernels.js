// A tile of dried maize for the middle distance, with a second strip
// of raised kernels for the ears on top. Nothing is read from a photo.
import {sprays} from './north-kaesong-verge.js';
import {source} from './north-kimchaek-kit.js';

const {PI,cos,sin,abs,round,min,max}=Math;
const w=256,h=128,span=160;
export const plain=[491,17,0,0];
export const bed=[2,1,320,126];

// The drying yard is nearly two orders of magnitude wider than a cob.
// Draw the overlapping bottom layer into a repeating square in small batches.
export function* grain(T){
  const data=new Uint8Array(w*h*4).fill(255),next=source(6497);
  function colour(x,y,r,g,b,s){
    const k=4*(x+(h-1-y)*w);
    data[k]=min(255,round(r*s));
    data[k+1]=min(255,round(g*s));
    data[k+2]=min(255,round(b*s));
  }
  for(let j=0;j<h;j++)for(let i=0;i<span;i++)colour(1+i,j,155,91,19,.77+next()*.42);
  yield;
  for(let j=0;j<440;j++){
    const cx=span*next(),cy=126*next(),a=PI*next(),c=cos(a),s=sin(a);
    const half=7.5+next()*5.1,tint=next();
    for(let x=-13;x<=13;x++)for(let y=-13;y<=13;y++){
      const d=c*x+s*y,e=-s*x+c*y,t=(d/half+1)/2;
      if(t<0||t>1)continue;
      const r=(2.09+.64*t)*min(1,.48+t*5,.65+(1-t)*4.4);
      if(abs(e)>r+.52)continue;
      const k=abs(e)>r?.41:.98-.18*e*e/(r*r)+.112*cos(4.7*d-.43*e);
      const b=t>.898&&abs(e)<1.46;
      colour(1+(round(x+cx)+span)%span,1+(round(y+cy)+126)%126,
        b?244:235+tint*26,b?189:140+tint*53,b?97:24+26*tint,k);
    }
    if(j%48===47)yield;
  }
  for(let j=0;j<h;j++)for(const [i,u] of [[0,span],[span+1,1]]){
    const row=j*w*4;
    data.copyWithin(row+4*i,row+4*u,row+4*u+4);
  }
  for(const [j,q]of [[0,h-2],[h-1,1]])data.copyWithin(j*w*4,q*w*4,(q+1)*w*4);
  yield;
  // Two rows of kernels, with warm creases and a pale stub.
  for(let j=0;j<12;j++)for(let i=0;i<72;i++){
    const u=i%4-1.5,v=j%6-2.5,a=u*u/4+v*v/9;
    const shade=a>1.015?.714:1.092-.126*a+.054*sin(i*j+13*j);
    colour(166+i,6+j,252,i<6?200:171,i<6?116:38,shade);
  }
  yield* sprays(data);
  const map=new T.DataTexture(data,w,h);
  map.colorSpace=T.SRGBColorSpace;
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;
  return map;
}
