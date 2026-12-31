// The dark waterline and the two smaller pinnacles follow the
// offshore return on Sentinel-2. Heights and fractures are inferred.
import {source} from './north-kimchaek-kit.js';

const dry=[0x847c6d,0x756b60,0x6f6a65,0x746e6a,0x928777];
const low=[0x4a4844,0x414039,0x68605b,0x565047];
const wet=[0x384044,0x394142,0x454649];
function crag(k,r,x,z,w,d,h,s,n=8){
  const corners=[];
  for(let i=0;i<n;i++){
    const a=(i+.36*r())*Math.PI*2/n;
    const v=.68+r()*.46;
    corners.push([Math.cos(a)*v,Math.sin(a)*v,r()*.218-.11]);
  }
  let prev;
  for(const [height,size,colors] of [[-.12,1.29,wet],[.072,1.11,low],[.393,.87,dry],[.766,.62,dry],[1,.331,dry]]){
    const ring=corners.map(([u,v,q])=>{
      const b=size*(.93+r()*.147);
      return [x+w*u*b+s*height,h*(height+q+u*.071)-7.4,z+d*v*b];
    });
    if(prev)for(let i=0;i<n;i++){
      const j=(i+1)%n;
      const col=colors[Math.floor(colors.length*r())];
      k.face(prev[j],prev[i],ring[i],null,col,null,.73);
      k.face(ring[i],ring[j],prev[j],null,col);
    }
    prev=ring;
  }
  for(let i=2;i<n;i++)k.face(prev[0],prev[i],prev[i-1],null,dry[i%dry.length]);
}
export function* seaStack(k,block){
  const r=source(593);
  // Two ridges climb towards a common peak.
  crag(k,r,312,128,14.1,14.8,19.2,3.9,12);
  crag(k,r,318,137,10.5,9.1,15.3,-1.13);
  crag(k,r,316,118,11.1,10.1,10.8,2.61);
  block(314,-8.4,129,25,34,23,8);
  for(let j=0;j<21;j++){
    const x=318+Math.sin(j*4.17)*7,z=82+j*4;
    const h=1.237+r()*2.758+(j<6?2.57:0);
    crag(k,r,x,z,3.924+r()*3.716,4.813,h,r()-.522,6);
    if(j<8||j>15)block(x,-8,z,8.334,7,h+.98);
    if(j%5===1)yield;
  }
}
