// Pochon. A dark board, a course of shingles, limewash, stone
// and leaf clusters occupy separate parts of a single colour sheet.
import {source} from './north-kimchaek-kit.js';
const {hypot,cos,sin,min,max,round,PI}=Math;
export const bare=[490,113,0,0],tile=[4,2,248,61];
export const lime=[4,67,121,59],boards=[134,67,115,59];
export const rock=[266,3,113,38],clay=[392,3,114,38];
export const granite=[266,46,113,35],dirt=[392,46,114,35];
export const cluster=[263,86,169,39];

export function* print(T){
  const arr=new Uint8Array(256*128*4).fill(255),rand=source(6228);
  function set(u,v,k,r=244,g=243,b=241){
    const o=4*((127-v)*256+u);
    arr[o]=round(min(255,k*r));arr[o+1]=round(min(255,k*g));
    arr[o+2]=round(min(255,k*b));arr[o+3]=255;
  }
  for(let v=0;v<128;v++){
    const y=v%8;
    for(let u=0;u<128;u++){
      if(v<65){
        const x=(u+(v>>3)%2*4)%8;
        const joint=.91+.095*sin((u-x)*1.31+(v-y)*.51);
        set(u,v,(x===0?.556:x===1?.83:x===7?1.1:1)*(y===7?.55:y===0?1.08:1)*joint*(.89+rand()*.196));
      }else if(u<65){
        const a=rand();
        set(u,v,1.017-a*.085+(v-90)*.0005-(a<.014?.11:0));
      }else{
        const x=u%8,n=sin(.71*u+.012*v)*.09+sin(u*7.22+.73*sin(v*.16))*.054;
        set(u,v,(x===0?.45:x===1?1.14:1)*(.953+n-.15*rand()),251,237,216);
      }
    }
    if(v%24===23)yield;
  }
  for(let v=0;v<84;v++)for(let u=129;u<256;u++){
    let k=.78+.254*rand();
    if(v<43){
      if(u<192){
        const y=v%10,x=(u+13*(v/10|0))%21;
        k*=y===9||x===20?.56:y===0?1.16:1;
      }else k*=.95+.055*sin(u*.6+v*.571);
    }else if(u<192)k*=1+.067*cos(u*.29-v*.11);
    else k*=rand()<.4?.66:1.13;
    set(u,v,k);
  }
  yield;
  for(let v=84;v<128;v++)arr.fill(0,(127-v)*1024+518,(127-v)*1024+878);
  for(let n=0;n<385;n++){
    const a=2*PI*rand(),r=rand()**.64;
    const x=round(174+38*cos(a)*r),y=round(105+16*sin(a)*r);
    const k=.7+rand()*.51+.021*(107-y);
    for(let i=-3;i<=3;i++)for(let j=-1;j<=1;j++)
      if(hypot(i,j*2)<3.2)set(x+i,y+j,k*(j===0?.844:1),208,237,163);
    if(n%118===117)yield;
  }
  const t=new T.DataTexture(arr,256,128);
  t.colorSpace=T.SRGBColorSpace;
  t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;
  t.generateMipmaps=true;t.needsUpdate=true;
  return t;
}
