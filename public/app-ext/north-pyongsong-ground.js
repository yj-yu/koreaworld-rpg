import {plotHeight,footprint} from './north-display-kit.js';

export function plot(site,tile,hits){
  const {x,y,z,angle}=site,t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
  const level=plotHeight(-99,-187,tile);
  const ground=(u,v)=>level(x+c*u-s*v,z+s*u+c*v)-y;
  function block(u,v,w,d,h,bottom=ground(u,v)-.29,turn=0){
    const where={x:x+u*c-v*s,z:z+u*s+v*c,y:y+bottom,angle:angle+turn};
    hits.push(footprint(where,w/2,-d/2,d/2,h-bottom));
  }
  return {ground,block};
}
