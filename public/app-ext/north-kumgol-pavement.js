import {sides,plaster} from './north-kumgol-blocks.js';
import {gravel} from './north-kumgol-paint.js';

const left=47.86,right=61.85,back=-8.461,front=-4.726;
function apron(k,read){
  function height(x,z){
    const r=Math.max(0,Math.min(1,(-z-5.214)/1.27));
    return read(x,z)+.254-.213*r;
  }
  function p(i,j){
    const x=left+i*(right-left)/15;
    const z=back+(front-back)*j/7;
    return [x,height(x,z),z];
  }
  k.place(0,0,0,0);
  for(let i=0;i<15;i++){
    for(let j=0;j<7;j++){
      k.face(p(i,j+1),p(i+1,j+1),p(i+1,j),p(i,j),j===1?0xbaada1:0xd6cbb6,gravel);
    }
  }
  for(const t of [0,15]){
    for(let j=0;j<7;j++){
      const a=p(t,j),b=p(t,j+1);
      k.face(a,b,[b[0],b[1]-.31,b[2]],[a[0],a[1]-.31,a[2]],0xa89483);
    }
  }
  return height;
}
export function pavement(k,read,x,y,z,block){
  const height=apron(k,read),w=1.378;
  const landing=.411,end=1.459;
  const drop=(y-height(x-w,z+end)-.08)/4;
  k.place(x,y,z,0);
  for(let i=0;i<=4;i++){
    const a=i?landing+(end-landing)*(i-1)*.25:-.123;
    const b=landing+(end-landing)*i*.25,h=-drop*i;
    k.box(0,h-.646,(a+b)*.5,2*w,1.292,b-a,plaster);
  }
  for(const d of sides){
    const u=d*1.478;
    k.box(u,-.459,.716,.215,1.52,end,0x99816a);
    k.box(u,.342,.716,.254,.089,end,plaster);
    block(x+u,y-1.22,z+.716,.219,end,1.621);
  }
  return (u,v)=>{
    if(u<left||u>right||v<back||v>front)return;
    const a=height(u,v);
    if(Math.abs(u-x)>w||v>z+end)return a;
    const j=Math.max(0,Math.ceil((v-z-landing)*4/(end-landing)));
    return Math.max(a,y-j*drop);
  };
}
