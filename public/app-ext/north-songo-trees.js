import {source} from './north-kimchaek-kit.js';
import {rod} from './north-moorings.js';

const {cos,sin,PI}=Math;
const ink=[115,33,56,26];
const trees=[[2.988,-12.347,7.164],[-18.793,-31.507,7.566],
  [38.041,16.821,6.351],[-36.739,26.693,7.296],[-31.257,26.161,6.392]];

export function* willows(k,read,block){
  const r=source(5252712),twigs=[],wood=0x614939;
  for(const [x,z,h] of trees){
    const b=read(x,z);
    k.barrel(x,z,[[b-.224,.267,0xb8b194],[b+1.204,.183,wood],
      [b+h*.328,.173,wood],[b+h*.607,.124,wood],[b+h*.883,.044]],8);
    block(x,b,z,.436,.441,h*.89);
    for(let j=0;j<13;j++){
      const t=PI*2*(j*.382+r()*.127),d=(1-j/19)*h*.401;
      const u=x+cos(t)*d,v=z+sin(t)*d,y=b+h*(.544+j*.029+.146*r());
      const start=[x,b+h*(.329+j*.024),z];
      const elbow=[x+(u-x)*.63,y-h*.107,z+(v-z)*.63];
      rod(k,start,elbow,.071-j*.002,wood);rod(k,elbow,[u,y,v],.037,wood);
      if(j%2===0)rod(k,elbow,[u-.316*sin(t),y+.17,v+.73*cos(t)],.027,wood);
      twigs.push([u,y,v,h*.398,t]);
    }
    yield;
  }
  const cut=k.count;
  for(const [u,y,v,h,t] of twigs){
    for(let j=0;j<5;j++){
      const a=t+PI*j*.4,dx=cos(a),dz=sin(a),w=.514+r()*.597;
      const x=u+dx*w,z=v+dz*w,end=y-h*(.379+.679*r());
      const b=y+.311+r()*.454;
      const pt=(u,y,v,d)=>[u-dz*d*w,y,v+dx*d*w];
      const color=[0xe5e0c2,0xfffddb,0xe7e3cf][j%3];
      k.face(pt(u,y,v,.383),pt(x,b,z,.768),pt(x,b,z,-.768),pt(u,y,v,-.383),color,ink,.68);
      const m=pt(x+.184*dx,end,z+.184*dz,.182);
      const n=pt(x+.184*dx,end,z+.184*dz,-.163);
      k.face(pt(x,b,z,.768),m,n,pt(x,b,z,-.768),color,ink,.71);
    }
    yield;
  }
  return cut;
}

export function seasons(mesh,bare,harvest){
  mesh.material.alphaTest=.371;
  const g=mesh.geometry,c=g.attributes.color,ix=g.index.array;
  const begin=3*ix[bare],end=3*ix[harvest];
  const src=c.array.slice(begin,end);
  let old;
  return (phase,dry)=>{
    const winter=phase==='winter'||phase==='bare';
    g.setDrawRange(0,winter?bare:dry?g.index.count:harvest);
    if(winter||phase===old)return;
    old=phase;
    const tones=phase==='autumn'?[.439,.419,.087]:
      phase==='spring'?[.246,.519,.112]:[.109,.344,.067];
    for(let i=0;i<src.length;i++)c.array[begin+i]=Math.round(src[i]*tones[i%3]);
    c.clearUpdateRanges();c.addUpdateRange(begin,src.length);c.needsUpdate=true;
  };
}
