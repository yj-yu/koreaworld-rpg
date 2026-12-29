// One basket bike, travelling south-east along the same paving joints
// as the pedestrians. Distance includes the rise along every panel.
import {rider,axle} from './north-street-pedals.js';
const {hypot,sin,cos,min,max,PI}=Math;
const v=-10.693;
export function* errands(T,k,groups,site,deck){
  const prepare=yield* rider(T,k,groups,'errand',false,{
    coat:0xc8d3dc,knit:0x6f7a87,fold:0x909daa,frame:0xc13b36,
    bag:{base:0x352c2d,body:0x604841,knot:0x7a6154}
  });
  const r=site.angle*PI/180,c=cos(r),s=sin(r);
  const dist=[0],start=-123;
  for(let x=start;x<111;x+=3){
    const h=deck.at(x+3,v)-deck.at(x,v);
    dist.push(dist.at(-1)+hypot(3,h));
  }
  const length=dist.at(-1);
  const motion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let epoch,last=-Infinity,active=false,prev=-1,frozen=false;
  return j=>{
    const {group,spin}=prepare(j);
    return (now,pos,hour)=>{
      const x=pos.x-site.x,z=pos.z-site.z;
      const u=c*x+s*z,w=c*z-s*x;
      const mode=globalThis.__game?.weather?.mode;
      if(hour<7||hour>=18.5||mode==='rain'||mode==='storm'||
          u<-211||u>202||Math.abs(w-v)>97){
        if(!active)return;
        active=false;
        return 0;
      }
      const fixed=!!motion?.matches;
      epoch??=now;
      const t=fixed?.488:((.466+(now-epoch)*.00371/length)%1+1)%1;
      const d=length*t;
      let lo=min(dist.length-2,Math.floor(d/3));
      while(lo>0&&dist[lo]>d)lo--;
      const a=start+3*(lo+(d-dist[lo])/(dist[lo+1]-dist[lo]));
      const delta=hypot(u-a,w-v);
      const opacity=max(0,min(1,d/9,(length-d)/9,(delta-.6)*1.55,(92-delta)/17));
      if(active&&now-last<(delta<32?16:48))return;
      if(active&&frozen&&fixed&&opacity===prev)return;
      if(!opacity&&!active)return;
      active=!!opacity;last=now;frozen=fixed;prev=opacity;
      if(active){
        const left=deck.at(a-axle,v),right=deck.at(a+axle,v);
        group.position.set(a,(right+left)*.5,v);
        group.rotation.z=Math.atan2(right-left,2*axle);
        spin(d);
      }
      return opacity;
    };
  };
}
