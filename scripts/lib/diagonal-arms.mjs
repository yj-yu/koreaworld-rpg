// A city point describes one or two bands, but gives no width or bearing.
// Fit only a missing arm of the same registered diagonal intersection.
// Project it to one ground street, then find room outside the surveyed X.
import {overlap} from '../../public/traffic-ext/crossing-paint.js';
import {RFLAG_BRIDGE,RFLAG_ONEWAY} from '../../src/chunk-decode.js';
const {abs,hypot,min,round}=Math;
const cm=x=>round(100*x)/100;
const axis=x=>round(1e6*x)/1e6;
const box=([x,z,u,v,w,h])=>({x,z,u,v,w,h});

function section(x,z,X,Z,roads) {
  let best;
  for(const r of roads) {
    if(r.c<1 || r.c>4 || r.w<4 || r.w>22 || (r.flags&RFLAG_BRIDGE))continue;
    if((r.flags&RFLAG_ONEWAY) && (r.c<4 || r.w>8))continue;
    const p=r.pts;
    for(let i=2;i<p.length;i+=2) {
      const a=p[i-2],b=p[i-1],dx=p[i]-a,dz=p[i+1]-b,L=hypot(dx,dz);
      if(L<1)continue;
      const t=((X-a)*dx+(Z-b)*dz)/L;
      if(t<0 || t>L)continue;
      const d=Math.sign((X-x)*dx+(Z-z)*dz),u=d*dx/L,v=d*dz/L;
      const side=(X-a)*v-(Z-b)*u,w=r.w/2;
      if(abs(side)>min(2.7,.72*w) || abs((X-x)*v-(Z-z)*u)>min(w,4) ||
          (X-x)*u+(Z-z)*v<6.5)continue;
      if(best && best.r!==r)return;
      if(!best || abs(side)<abs(best.side))best={x:X-side*v,z:Z+side*u,u,v,w,side,r};
    }
  }
  // A narrow exit can be one way. Never put a single strip across
  // just half of a divided road.
  if(best?.r.flags&RFLAG_ONEWAY)for(const r of roads) {
    if(r===best.r || r.c<1 || r.c>4 || r.flags&RFLAG_BRIDGE)continue;
    const p=r.pts;
    for(let i=2;i<p.length;i+=2) {
      const dx=p[i]-p[i-2],dz=p[i+1]-p[i-1],len=hypot(dx,dz);
      if(len<1 || abs(dx*best.u+dz*best.v)<.9*len)continue;
      const a=X-p[i-2],b=Z-p[i-1],t=(a*dx+b*dz)/len;
      if(t>=-1 && t<=len+1 && abs(a*dz-b*dx)<(best.w+r.w*.5+6)*len)return;
    }
  }
  return best;
}

export function diagonalArms(x,z,city,roads,hd) {
  const avoid=[...hd.crossings,...(hd.bumps||[]),...(hd.survey?.raised?.flat()||[])]
    .filter(([a,b])=>hypot(a-x,b-z)<60).map(box);
  for(const [a,b,A,B] of hd.stops||[]) {
    const w=hypot(A-a,B-b)/2;
    if(w<.5 || hypot(a-x,b-z)>65)continue;
    avoid.push({x:(a+A)/2,z:(b+B)/2,u:(B-b)/(2*w),v:(a-A)/(2*w),w,h:.6});
  }
  const arms=[];
  for(const [a,b,kind] of city) {
    const distance=hypot(x-a,z-b);
    if(distance<7 || distance>26 || !/^(일단|이단)/.test(kind) ||
        avoid.some(p=>hypot(a-p.x,b-p.z)<5 && p.h>.6))continue;
    const road=section(x,z,a,b,roads);
    if(!road)continue;
    const {u,v,w}=road,split=+kind.startsWith('이단');
    // The half-depth and edge margin are estimates. A shorter split
    // pair can fit between the X and a stop. Never move a stop bar.
    let fit;
    for(const h of split?[1.4,1.25,1.1]:[1.8,1.6,1.4]) {
      const H=split?2*h+.2:h;
      for(let n=0;n<=32;n++) {
        const X=cm(road.x+n*.1*u),Z=cm(road.z+n*.1*v);
        if(hypot(X-a,Z-b)>3.5)break;
        const rect={x:X,z:Z,u,v,w,h:H};
        const clearance={...rect,h:H+.15};
        if(avoid.some(q=>overlap(clearance,q)))continue;
        fit=[X,Z,axis(u),axis(v),cm(w),h,split];
        avoid.push(rect);
        break;
      }
      if(fit)break;
    }
    if(fit)arms.push(fit);
  }
  return arms;
}
