import {windows} from './north-fuel-glass.js';
import {signs} from './north-fuel-signs.js';
import {dial,ribs,rust,counters,steel,paintwork} from './north-fuel-dials.js';
import {mix,grate,porcelain,forecourt,grid,glazed} from './north-fuel-slabs.js';
export const sheet=397,white=[504,101,0,0];
const {min,max}=Math;
const clamp=v=>min(255,max(0,v));

export function* finish(T){
  const data=new Uint8Array(512*sheet*4).fill(255);
  function* paint([x,y,w,h],fn){
    for(let j=-3;j<h+3;j++){
      for(let i=-3;i<w+3;i++){
        const n=((sheet-y-j-1)*512+x+i)*4;
        const g=((19*i*j+3621*i+2451*j+972577)%107-53)*.18;
        const rgb=fn(min(.999,max(.001,(i+.5)/w)),min(.999,max(.001,(j+.5)/h)),g);
        for(let a=0;a<3;a++)data[n+a]=clamp(rgb[a]);
        data[n+3]=rgb[3]??255;
      }
      if(j%6===0)yield;
    }
  }
  yield* signs(paint);
  yield* paint(dial,counters);
  yield* paint(ribs,steel);
  yield* paint(rust,paintwork);
  yield* paint(mix,forecourt);
  yield* paint(grate,grid);
  yield* paint(porcelain,glazed);
  yield* windows(paint);
  const map=new T.DataTexture(data,512,sheet);
  map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=true;
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  map.anisotropy=4;map.needsUpdate=true;
  return map;
}
