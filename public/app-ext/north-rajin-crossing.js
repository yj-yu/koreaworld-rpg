// The short run between the pollards and the raised kerb is on a
// level slab. Use the distance along a circular arc for the crank,
// tangent and wheel travel so the turn does not slide sideways.
import {rider} from './north-street-pedals.js';
const {cos,sin,PI,min,max}=Math;

export function* returnTrip(T,k,groups,site){
  const make=yield* rider(T,k,groups,'shopper',false,{
    coat:0x958663,fold:0x6f644c,knit:0x685a43,
    bag:{base:0x085689,body:0x188fcf,knot:0x35bbed}
  });
  const a=site.angle*PI/180,c=cos(a),s=sin(a);
  const quiet=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let last=-Infinity,epoch,active=false,frozen=false,fade;
  return joints=>{
    const {group,spin}=make(joints);
    return (now,pos,hour)=>{
      const dx=pos.x-site.x,dz=pos.z-site.z;
      const d2=dx*dx+dz*dz,mode=globalThis.__game?.weather?.mode;
      const show=d2<(active?85:71)**2&&hour>=7&&hour<18.13&&mode!=='rain'&&mode!=='storm';
      if(!show){
        if(!active)return;
        active=false;
        return 0;
      }
      if(active&&now-last<(d2<961?16:47))return;
      epoch??=now;last=now;
      const fixed=!!quiet?.matches;
      const t=fixed ? .373 : (.373+(now-epoch)/17140)%1;
      const d=57.5*(t-.5)+1.372*sin(2*PI*t),curve=184,turn=d/curve;
      const u=curve*sin(turn),v=11.123+curve*(1-cos(turn));
      const near=(dx*c+dz*s-u)**2+(dz*c-dx*s-v)**2;
      const opacity=min(1,t*11,(1-t)*11,max(0,(near-.29)*.71));
      if(active&&frozen&&fixed&&fade===opacity)return;
      active=true;frozen=fixed;fade=opacity;
      group.position.set(u,.088,v);group.rotation.y=-turn;
      spin(d);
      return fade;
    };
  };
}
