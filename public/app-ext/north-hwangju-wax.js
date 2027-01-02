// Hand painted wax, sun-worn pine, smoke-black veil and split cane.
// Pixels are generated only at this farm. The photos are references.
import {foliage} from './north-hwangju-pasture.js';
import {source} from './north-kimchaek-kit.js';

export const wax=[4,2.5,233,57],wood=[251,2,132,26.5],cane=[251,34.5,132,27];
export const net=[399,2,66,41.5],wing=[399,49,54,11.5],white=[498,34,0,0];

const {sin,cos,abs,min,max,round,hypot}=Math;

export function* sheets(T){
  const data=new Uint8Array(512*128*4).fill(255),next=source(3211);
  function dot(x,y,r,g,b,s=1,a=255){
    const i=(x+(127-y)*512)*4;
    data[i]=min(255,round(r*s));data[i+1]=min(255,round(g*s));
    data[i+2]=min(255,round(b*s));data[i+3]=a;
  }
  // A staggered grid of hexagons. Patches of pale caps gather near
  // the top corners while the open cells are dark, with a lit lip.
  for(let row=-1;row<24;row++){
    for(let col=-1;col<42;col++){
      const x=3+6*col+3*(row&1),y=3+5*row;
      const cover=cos(.24*x+.1*y)+1.4*sin(x*.064+y*.043)+.052*y+.7*next();
      const shut=cover>4.37,v=.83+.17*next();
      for(let b=-2;b<=2;b++)for(let a=-3;a<3;a++){
        const u=a+.5,d=max(abs(u),.5*abs(u)+.866*abs(b));
        if(d>2.65)continue;
        const edge=d>1.89;
        if(x+a<0||x+a>241||y+b<0||y+b>=128)continue;
        if(shut)dot(x+a,y+b,254,210,119,v*(edge?.76:1));
        else if(edge)dot(x+a,y+b,255,178,59,v*(b===2?.72:1));
        else dot(x+a,y+b,144,62,19,v*(.79-.22*b));
      }
    }
    if(row%3===2)yield;
  }
  // Long scratches follow the grain. Recesses by the lid overhang
  // read in shade even with shadows switched off.
  for(let y=0;y<128;y++){
    const line=next();
    for(let x=0;x<140;x++){
      if(y<62){
        const g=y+.44*sin(.063*x+y*.12)+1.18*sin(.021*x+.28*y);
        const tone=.883+.077*sin(3.2*g)+.046*sin(6.08*g+x*.04)+next()*.065;
        const bevel=y<6||y>52?.89:y>50?1.02:.98;
        const chip=(line>.88&&cos(x*.17+line*34)>.78)||next()>.995;
        dot(247+x,y,250,250,255,tone*bevel*(chip?.75:1));
      }else{
        const u=x%6,v=y%6,a=(x-u+y-v)%12===0?u:v;
        dot(247+x,y,255,241,204,.729+.20*sin(a*.61)+.07*next());
      }
    }
    if(y%12===11)yield;
  }
  for(let y=0;y<128;y++)for(let x=0;x<78;x++){
    if(y<92){
      const strand=(x+y)%5===0||(x-y)%5===0;
      dot(394+x,y,255,255,255,1,strand?171:16);
    }else{
      const d=hypot((x-31)/26,(y-17-92)/10.9);
      dot(394+x,y,253,249,228,1,d>1?0:d>.88||y===109?211:113);
    }
  }
  yield;
  const target=new Uint8Array(256*128*4);
  for(let v=0;v<64;v++){
    for(let u=0;u<256;u++){
      const from=v*4096+u*8,to=(v+64)*1024+u*4;
      for(let c=0;c<4;c++){
        const i=from+c;
        target[to+c]=(data[i]+data[i+4]+data[i+2048]+data[i+2052]+2)>>2;
      }
    }
    if(v%10===9)yield;
  }
  yield* foliage(target);
  const map=new T.DataTexture(target,256,128);
  map.colorSpace=T.SRGBColorSpace;
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;
  return map;
}
