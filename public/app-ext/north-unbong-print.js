import {twigs} from './north-unbong-sprig.js';
import {greens} from './north-unbong-leaves.js';
import {earth} from './north-unbong-clay.js';
// Small hand-painted materials for the ridges, window recesses and
// garden plots. Pixel coordinates leave a gutter for the mip levels.
export const sheetH=192,blank=[505,185,0,0],tile=[5,5,174,73];
export const panes=[[187,5,62,72],[257,5,62,72],[327,5,62,72]];
export const siding=[398,5,106,72];
const {abs,sin,cos,floor,round,max,min}=Math;
const gap=t=>abs(t-round(t));
const clamp=n=>min(255,max(0,n));

function panesAt(i,u,v,g){
  const x=u*3,a=gap(x),p=floor(x);
  if(v<.036||v>.964||a<.06||abs(v-.261)<.023){
    const k=v<.028||a<.022?209:247;
    return [k,k-2,k-6];
  }
  if(a<.099||v<.071||v>.931||abs(v-.26)<.049)return [74+g,75+g,77+g];
  const sun=22*(1-v)+g+17*cos(x*2.48+v*.37+i);
  if(v>.275){
    const d=x-p;
    const edge=i===1?.41+.276*v:i===2?.188+.2*cos(4*v):.12+.25*(v-.74)**2;
    if(d<edge||d>1-edge*.688){
      const hem=v>.872&&v<.91?-24:0;
      const fold=26*sin(38*x+12*v*v)+hem+g*.6;
      if(i===2)return [178+fold,156+fold,131+fold];
      if(!i)return [162+fold,179+fold,184+fold];
      return [185+fold,181+fold,165+fold];
    }
  }
  const k=sin(5.18*x+v)>.692?sun+23:sun;
  return [36+k,49+k,58+k];
}

export function* colour(T){
  const data=new Uint8Array(512*sheetH*4).fill(255);
  function* paint([x,y,w,h],fn){
    for(let j=-3;j<h+3;j++){
      for(let i=-3;i<w+3;i++){
        const n=((sheetH-y-j-1)*512+x+i)*4;
        const g=((19*i*j+3621*i+2451*j+972577)%107-53)*.18;
        const rgb=fn(min(.999,max(.001,(i+.5)/w)),min(.999,max(.001,(j+.5)/h)),g);
        // Leaf edges stay green under minification.
        if(!rgb){data[n]=68;data[n+1]=96;data[n+2]=53;data[n+3]=0;}
        else for(let a=0;a<3;a++)data[n+a]=clamp(rgb[a]);
      }
      if(j%6===0)yield;
    }
  }
  yield* paint(tile,(u,v,g)=>{
    const m=18*u,n=8*v,t=gap(m),s=n-floor(n);
    const age=sin(12.409*floor(m)+4.81*floor(n))*8;
    const ridge=cos(t*6.283-.849);
    const k=age+g+21*ridge-21*s+(s>.913?-42:s<.11?7:0)-(t>.42?22:0);
    return [177+k,86+k*.825,67+k*.76];
  });
  for(let j=0;j<3;j++)yield* paint(panes[j],(...s)=>panesAt(j,...s));
  yield* paint(siding,(u,v,g)=>{
    const s=v*7,x=u*7+(floor(s)&1)*.5;
    const t=gap(x),h=gap(s);
    const joint=h<.052||t<.028?-33:h<.108||t<.078?-10:0;
    const k=g+joint+5*sin(82*floor(x)+24*floor(s));
    return [217+k,211+k,195+k];
  });
  yield* earth(paint);
  yield* greens(paint);
  yield* twigs(paint);
  const map=new T.DataTexture(data,512,sheetH);
  map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=true;
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  map.anisotropy=4;map.needsUpdate=true;
  return map;
}
