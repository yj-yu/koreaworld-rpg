import {footprint} from './north-display-kit.js';
export function barriers({x,z,y,angle},list){
  const t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
  const pt=(a,b)=>[x+c*a-s*b,z+s*a+c*b];
  return (u,v,w,d,top,bottom,fall=0)=>{
    const [a,b]=pt(u,v),h=bottom??-.058;
    const hit=footprint({x:a,z:b,y:y+h,angle},w/2,-d/2,d/2,top-h);
    if(bottom==null)delete hit.low;
    else{
      // Run a ridge along each higher chord so landing follows
      // the arched sheet, with an open lane beneath the web.
      hit.walkableRoof=true;
      if(fall){
        const edge=u-Math.sign(fall)*w/2;
        hit.ridge=[...pt(edge,v-d/2),...pt(edge,v+d/2),Math.abs(fall),w,0];
      }
    }
    list.push(hit);
  };
}
