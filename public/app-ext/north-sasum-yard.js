import {dirt} from './north-sasum-ochre.js';

// The long side of the school faces downhill to the right. The dirt
// yard meets the mapped lane on its high end. Leave that edge open.
export const level=-.148,side=-11.535,edge=15.14,run=8.275;
export const lips=[.156,.004];
export function yard(k,paths,block){
  const r=13.557,b=2.088,h=level;
  const border=[[side,h,edge],[r,h,edge],[r,h,b],[side,h,b]];
  k.face(...border,0xffffff,dirt);
  for(let j=0;j<4;j++){
    const p=border[j],q=border[(j+1)%4];
    k.face([p[0],h-3.084,p[2]],[q[0],h-3.084,q[2]],q,p,0x775844);
  }
  k.box(.031,.157-.236,4.596,17.696,.472,1.245,0x94867a);
  k.box(.031,.004-.109,5.392,17.884,.218,.396,0xa89a87);
  k.box(.031,.134,5.199,17.717,.048,.062,0xcac2b2);
  k.box(.031,-.018,5.569,17.912,.044,.066,0xd0bfa7);
  paths.push((x,z)=>{
    if(x<side||x>r||z<b||z>edge)return;
    if(z>=3.977&&z<=5.602&&Math.abs(x-.031)<8.94)return z>5.222?lips[1]:lips[0];
    return level;
  });
  block(r-.091,-3.12,(edge+b)/2,.18,edge-b,2.97);
  for(const [u,v]of [[side,run-1.27],[run+1.27,r]]){
    block((u+v)*.5,-3.12,edge-.092,v-u,.186,2.97);
  }
  for(const [u,v]of [[side,-8.114],[8.114,r]])block((u+v)*.5,-3.12,b+.103,v-u,.21,2.97);
}
