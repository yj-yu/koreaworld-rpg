import {footprint} from './north-display-kit.js';

const rad=Math.PI/180;
export function yard(k,p,site,height,bounds){
  const {x,z,angle}=p,c=Math.cos(angle*rad),s=Math.sin(angle*rad);
  const world=(u,v)=>[x+c*u-s*v,z+s*u+c*v];
  const steps=[];
  function place(y){
    k.place(x-site.x,y-site.y,z-site.z,angle);
    const level=(u,v)=>height(...world(u,v))-y;
    const solid=(u,v,w,d,top,turn=0)=>{
      const [a,b]=world(u,v);
      const centre={x:a,z:b,angle:angle+turn,y:y-4};
      bounds.push(footprint(centre,w*.5,-d*.5,d*.5,4+top));
    };
    return {level,solid};
  }
  function floor(X,Z){
    const u=c*(X-x)+s*(Z-z),v=c*(Z-z)-s*(X-x);
    if(Math.abs(u)>p.w+2.47||v<0||v>21.4)return;
    let top;
    for(const [read,y] of steps){
      const h=read(u,v);
      if(h!=null)top=Math.max(top??-Infinity,y+h);
    }
    return top;
  }
  return {place,steps,floor};
}
