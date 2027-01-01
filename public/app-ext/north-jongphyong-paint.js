import {beans} from './north-jongphyong-vine.js';
import {weave} from './north-jongphyong-straw.js';
import {leaves} from './north-jongphyong-leaves.js';
export const sheetH=128,blank=[508,124,0,0],earth=[4,4,191,119];
const {sin,cos,round,abs,min,max,floor}=Math;
const clamp=v=>min(255,max(0,v));
function dirt(u,v,g){
  const x=u*6.283,y=v*6.283;
  const chip=sin(73*round(u*38)+124*round(v*22));
  const seed=cos(15*round(u*38)-87*round(v*22));
  const dx=u*38-round(38*u)+chip*.31;
  const dy=v*22-round(22*v)+seed*.36;
  const grit=dx*dx+dy*dy<.023*(1+chip*.89)?(dy>-.063?-35:23):0;
  const edge=abs(u-.496)+abs(v-.492);
  const track=sin(y*3+x*.341+.35*cos(6*x-y*.813));
  const dust=8*cos(x*7-3*y)+5*sin(y*12+8*x)+8*sin(y*21+x);
  const k=g+grit+dust+7*track+6*chip-18*(edge<.163?1:0);
  return [194+k,172+.92*k,142+.843*k];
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
  yield* paint(earth,dirt);
  yield* leaves(paint);
  yield* weave(paint);
  yield* beans(paint);
  const map=new T.DataTexture(data,512,sheetH);
  map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=true;
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  map.anisotropy=4;map.needsUpdate=true;
  return map;
}
