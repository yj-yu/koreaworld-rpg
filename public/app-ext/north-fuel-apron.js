import {mix,grate} from './north-fuel-slabs.js';
const {min,max,abs}=Math;
export const lip=.173;
const run=1.46,drop=.201;
export function* paving(k,{edge:w,end:d}){
  const a=[-w,lip,d],b=[w,lip,d],c=[w,lip,-d],e=[-w,lip,-d];
  k.face(a,b,c,e,0xfffdf7,mix);
  const outer=([x,y,z])=>[x+Math.sign(x)*run,y-drop,z+Math.sign(z)*run];
  for(const [p,q] of [[a,b],[b,c],[c,e],[e,a]]){
    k.face(outer(p),outer(q),q,p,0xb3aea4,null,.831);
    const w=Math.hypot(p[0]-q[0],p[2]-q[2]),rot=Math.atan2(q[2]-p[2],q[0]-p[0]);
    k.place((p[0]+q[0])/2,lip,(p[2]+q[2])/2,rot*180/Math.PI);
    for(let j=-1;j<=1;j++){
      const x=j*w*.312,t=w*.154,y=.011;
      k.face([x-t,y,-.054],[x+t,y,-.054],[x+t,y,-.26],[x-t,y,-.26],0xfffaf1,grate);
    }
    k.place(0,0,0,0);
    yield;
  }
}
export function deck(site,{edge,end}){
  const {x,y,z,angle}=site,t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
  const active={live:false};
  function floor(X,Z){
    if(!active.live)return;
    const a=X-x,b=Z-z,u=abs(c*a+s*b),v=abs(c*b-s*a);
    const border=max(u-edge,v-end,0);
    if(border>run)return;
    return y+lip-drop*min(1,border/run);
  }
  return {active,surface:{x0:x-17,z0:z-17,x1:x+17,z1:z+17,floor}};
}
