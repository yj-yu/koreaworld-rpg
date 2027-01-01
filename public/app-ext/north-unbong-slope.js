import {plotHeight,footprint} from './north-display-kit.js';
import {row} from './north-unbong-homes.js';
import {bays} from './north-unbong-roof.js';

export function plot(site,tile,hits){
  const {x,y,z,angle}=site,t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
  const level=plotHeight(-130,-187,tile);
  const ground=(u,v)=>level(x+c*u-s*v,z+s*u+c*v)-y;
  function block(u,v,w,d,h,bottom=ground(u,v)-.29,turn=0){
    const where={x:x+u*c-v*s,z:z+u*s+v*c,y:y+bottom,angle:angle+turn};
    hits.push(footprint(where,w/2,-d/2,d/2,h-bottom));
  }
  return {ground,block};
}

export function* stairs(k,{ground,block},treads){
  for(const [u,h,v]of row){
    block(u,v,26.12,9.623,h+10.98,h-1.6);
    for(const a of bays)block(u+a,v+5.174,4.768,.812,h+10.41,h-1.6);
    for(const x of [-10.916,1.536,10.588]){
      block(u+x,v+5.022,x===1.536?3.29:3.79,.537,h+7.2,h-.112);
    }
    for(const sign of [1,-1]){
      const wide=sign>0;
      const x=u-(wide?2.229:2.038),z=v+sign*4.779;
      const landing=wide?1.698:1.164,half=wide?1.479:1.015,top=h+.04;
      const d=.331;
      const n=Math.max(1,Math.ceil((top-ground(x,z+sign*landing))/.159));
      const length=landing+n*d;
      const bottom=ground(x,z+sign*length);
      const rise=(top-bottom)/(n+1);
      treads.push({x,z,sign,landing,top,half,length,rise,d});
      for(let j=0;j<=n;j++){
        const front=landing+j*d,w=j?d:landing+.061,b=top-j*rise;
        const depth=z+sign*(front-w*.5);
        const base=bottom-.434;
        k.box(x,(b+base)*.5-.039,depth,half*2-.043,b-base-.079,w,0x998b76);
        k.box(x,b-.045,depth+sign*.012,half*2,.09,w+.027,0xc2b8ac);
      }
      if(wide){
        for(const a of [-1.199,1.199])block(x+a,z+1.215,.23,.249,h+2.339,h);
      }
      yield;
    }
  }
}

export function entry(site,steps){
  const {x,y,z,angle}=site,t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
  return {...footprint(site,18,-41,49,4),floor(X,Z){
    const a=c*(X-x)+s*(Z-z),b=c*(Z-z)-s*(X-x);
    for(const q of steps){
      const v=(b-q.z)*q.sign;
      if(v<0||v>=q.length)continue;
      const side=Math.abs(a-q.x)-q.half;
      if(side>0&&(!q.returns||side>=q.length-q.landing))continue;
      const span=side>0?Math.max(side,v-q.landing):v-q.landing;
      const step=Math.max(0,Math.floor(span/q.d)+1);
      return y+q.top-step*q.rise;
    }
  }};
}
