import {plotHeight,footprint} from './north-display-kit.js';
import {door} from './north-chonsam-rows.js';

// This lane crosses a tile boundary. Sample each gatepost on its
// own patch. The house floors are raised above the sloping path.
export function plots(site,tiles,hits){
  const {x,z,angle,y}=site,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  const maps=tiles.map((tile,i)=>plotHeight(44+i,-167,tile));
  function ground(u,v){
    const X=x+u*c-v*s,Z=z+u*s+v*c;
    return maps[X<45000?0:1](X,Z)-y;
  }
  function stop(u,v,w,d,h,turn=0){
    const p={x:x+u*c-v*s,z:z+u*s+v*c,y:y+ground(u,v)-.43,angle:angle+turn};
    hits.push(footprint(p,w/2,-d/2,d/2,h+.43));
  }
  return {ground,stop};
}

export function porch(k,row,y,ground,stairs){
  const [,,,u,v,h,s]=row;
  const x=u+door(s),z=v+2.91,start=z+.69;
  const n=4,d=.328,front=start+n*d;
  const top=h-y+.057,lo=ground(x,front);
  const rise=(top-lo)/n;
  const step=(a,b,t)=>{
    k.box(x,(t+lo-.32)/2,(a+b)/2,1.976,t-lo+.32,b-a,0x9a8d80);
    k.box(x,t-.043,(a+b)/2+.014,2.016,.086,b-a+.036,0xddd2bd);
  };
  step(z,start+d,top);
  for(let i=1;i<n;i++)step(start+d*i,start+d*(i+1),top-i*rise);
  stairs.push({x,z,start,front,d,top,rise});
}

export function sill(site,stairs,enabled){
  const {x,y,z,angle}=site,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  return {...footprint(site,95,1.4,7.078,5),floor(X,Z){
    if(!enabled())return;
    const u=c*(X-x)+s*(Z-z),v=c*(Z-z)-s*(X-x);
    for(const t of stairs){
      if(Math.abs(u-t.x)>1.008||v<t.z||v>=t.front)continue;
      return y+t.top-Math.max(0,Math.floor((v-t.start)/t.d))*t.rise;
    }
  }};
}
