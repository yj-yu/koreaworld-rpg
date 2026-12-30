import {floor} from './north-unhung-palette.js';
import {rod} from './north-moorings.js';
import {sand} from './north-unhung-paper.js';

// This short lane runs between grades. Fit the paving to the
// sampled relief. Walk the same diagonal used by the renderer.
export function* rise(k,read){
  const n=32,w=5.813,d=1.6875,span=w/4,heights=[];
  const ramp=(i,j)=>{
    const x=-w+i*span,z=-103-j*d;
    return [x,j?read(x,z)+.119:floor(x)+.118,z];
  };
  k.place(0,0,0,0);
  for(let j=0;j<=n;j++){
    const row=Array.from({length:9},(_,i)=>ramp(i,j));
    heights.push(row);
    if(j){
      const prev=heights[j-1];
      for(let i=0;i<8;i++){
        k.face(prev[i],prev[i+1],row[i+1],row[i],i%3?0xbcb8a4:0xc3c0ae,sand);
      }
      for(const i of [0,8]){
        const [x,h,z]=row[i],[a,b,v]=prev[i];
        const p=[x,h+.728,z],q=[a,b+.728,v];
        rod(k,[x,h,z],[a,b,v],.082,0xe0ded2);
        rod(k,p,q,.043,0x468475);
        if(j%2===0)k.box(x,h+.333,z,.091,.831,.093,0xe6e5d8);
      }
    }
    if(j%5===0)yield;
  }
  return (x,z)=>{
    if(x< -w||x>w||z> -103||z< -157)return;
    const u=(x+w)/span,v=(-103-z)/d;
    const i=Math.min(7,Math.floor(u)),j=Math.min(n-1,Math.floor(v));
    const a=u-i,b=v-j;
    const p=heights[j],q=heights[j+1];
    const mid=a>b?p[i+1]:q[i];
    return p[i][1]*(1-Math.max(a,b))+q[i+1][1]*Math.min(a,b)+mid[1]*Math.abs(a-b);
  };
}
