// Six granite cuts, two relief panels and a strip of worn turf.
// Pixel coordinates refer to a 256 by 128 sheet. The shared mesh
// builder takes horizontal coordinates in half pixels.
import {source} from './north-kimchaek-kit.js';

const {sin,cos,min,max,round,PI,abs,hypot,atan2}=Math;
export const blank=[482,108,0,0],trail=[8,88,236,32];
export const shade=[460,65,46,23];
export const rosette=[264,2,88,44],bars=[360,3,132,42];
export const chips=next=>[4+(next()>.5?126:0),2+26*((3*next())|0),118,23];
export const foliage=[262,53,184,71];

export function* grain(T){
  const data=new Uint8Array(256*128*4).fill(255),next=source(41306);
  function spot(u,v,r,g,b,k=1,a=255){
    const i=4*((127-v)*256+u);
    data[i]=min(255,round(r*k));
    data[i+1]=min(255,round(g*k));
    data[i+2]=min(255,round(b*k));data[i+3]=a;
  }
  for(let v=0;v<79;v++){
    for(let u=0;u<126;u++){
      const y=v%26,l=u%63,x=u+.3*sin(v*1.1);
      const vein=sin(x*.27+v*.175+sin(x*.52)*.137)+.56*cos(x*.16-v*.486);
      const fleck=next(),r=next()*.139+.907-.079*abs(vein);
      const k=(fleck<.033?.57:fleck<.08?1.36:1)*r*(y===1||l===2?1.087:y>21?.916:1);
      spot(u,v,249,246,vein>.62?231:244,k);
    }
    if(v%21===20)yield;
  }
  for(let v=0;v<46;v++)for(let u=0;u<129;u++){
    const k=next()*.24+.87;
    const edge=min(u,127-u)+3*sin(2*PI*(v-6)/32)+next()*7;
    const stone=next()<.04;
    if(edge<13)spot(u,82+v,139,144,78,k);
    else if(edge<27)spot(u,82+v,174,151,90,k);
    else if(stone)spot(u,82+v,129,104,76,k);
    else spot(u,82+v,211,186,139,k*(1-.095*abs(cos(.083*u))));
  }
  for(let v=0;v<26;v++)for(let u=0;u<26;u++){
    const d=hypot((u-12)/11,(v-12)/11);
    const q=max(0,1-d*d),k=1-.56*q*q;
    spot(u+229,v+64,138,153,87,k,d>1.01?0:255);
  }
  yield;
  // A shallow eight-petal cut sunk into each side of a stone base.
  for(let v=0;v<46;v++)for(let u=0;u<118;u++){
    const x=u-24,y=v-24;
    const d=hypot(x,y),a=atan2(y,x);
    const t=d-11.8+3.8*cos(8*a);
    let k=.785;
    if(u<48){
      if(d<4)k=.929;
      else if(abs(t)<1.4)k=.48+.172*sin(a);
      else if(d>18&&d<20)k=.598;
      else if(t<0||d>=20)k=.951;
    }else{
      const l=(u+3)%13;
      k=v<5||v>40?.578:l<3?.631:l===3?1.088:.836-.116*sin(.345*v);
    }
    spot(130+u,v,234,224,202,k*(.94+next()*.12));
  }
  yield;
  for(let y=49;y<127;y++)data.fill(0,4*(256*(127-y)+129),4*(256*(127-y)+227));
  for(let i=0;i<395;i++){
    const a=next()*2*PI,d=next()**.57;
    const x=round(177+39*d*cos(a)),y=round(89+29*d*sin(a));
    const light=.57+.524*next()+(83-y)*.01,tilt=next()-.5;
    for(let j=-2;j<=2;j++)for(let v=-3;v<=3;v++){
      if(v*v+(j+v*tilt)**2*3>10)continue;
      spot(x+j,y+v,124,145,66,light*(j?1:.788));
    }
    if(i%143===142)yield;
  }
  const map=new T.DataTexture(data,256,128);
  map.colorSpace=T.SRGBColorSpace;
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;
  return map;
}
