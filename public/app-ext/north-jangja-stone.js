// Separate the slope from the treads. Every landing starts at the
// same depth and the same height in the geometry and in the walk.
import {bridges,pivot,beam,width,high,lip,step,drop,rest,run,end,deck,stairs,half} from './north-jangja-berth.js';

export const apron=27.536,top=39.82,quay=66.911;
export const threshold=pivot-beam+.352;
export const turn=32.054,edge=57.39;
export const lower=[-31.416,46.76];
const {abs,min,max,floor}=Math;
export function tread(v){
  const next=v-lip;
  if(next<=0)return high;
  if(v>=end)return deck;
  const flight=floor(next/run);
  return high-drop*(flight*12+min(12,1+floor((next-flight*run)/step)));
}

export function level(u,v){
  if(v<apron||v>pivot+beam)return;
  if((v<=top&&abs(u)<=49.62)||(v<=turn&&abs(u)<=edge))return high;
  if(v<=end&&stairs.some(x=>abs(u-x)<=half))return tread(v);
  if(v>=end&&v<=quay&&u>=lower[0]&&u<=lower[1])return deck;
  if(v>quay&&v<=threshold&&bridges.some(x=>abs(u-x)<1.316))return deck;
  const d=width(u);
  if(d>0&&abs(v-pivot)<=d&&u> -8.52&&u<30.52)return deck+.014;
}
export function* steps(){
  for(let f=0;f<4;f++){
    const start=lip+f*run;
    for(let j=0;j<12;j++){
      const v=start+j*step,h=high-(12*f+1+j)*drop;
      yield [v,v+step,h,true];
    }
    if(f!==3)yield [start+12*step,start+12*step+rest,high-(f+1)*12*drop,false];
  }
}

export function slab(k,x,y,z,w,d,col,ink){
  k.face([x,y,z+d],[x+w,y,z+d],[x+w,y,z],[x,y,z],col,ink);
}
export function bands(k,l,r,h,v,w,pattern,tint,depth){
  const n=max(1,Math.round((r-l)/w)),span=(r-l)/n;
  for(let i=0;i<n;i++)slab(k,l+span*i,h,v,span,depth,tint,pattern);
}
