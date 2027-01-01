import {lane,lap} from './north-hamhung-roll.js';

const {hypot,sin,cos,min,max}=Math;
// The path comes back along the shop side. Only animate the two
// people while they and the load are close enough to see.
export function rounds(site,mesh,root,show,place,pair){
  const t=site.angle*Math.PI/180,c=cos(t),s=sin(t);
  const pref=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let entered,paused,last=-Infinity,cold,alpha;
  return (ms,pos,hour,season)=>{
    const game=globalThis.__game,h=hour??game?.clockH?.()??12;
    const mode=game?.weather?.mode;
    if(!pos||h<7||h>=17.5||mode==='storm'){mesh.visible=false;return;}
    const dx=pos.x-site.x,dz=pos.z-site.z;
    const u=dx*c+dz*s,v=dz*c-dx*s;
    if(u*u+(v-7)**2>113*113){mesh.visible=false;return;}
    if(entered===undefined||ms<entered)entered=ms;
    const still=!!pref?.matches,d=lap*.5+22.419+(still?0:(ms-entered)*.000916);
    const [x,z,a]=lane(d),dist=hypot(u-x,v-z);
    if(dist>82){mesh.visible=false;return;}
    const along=(u-x)*cos(a)+(v-z)*sin(a),side=(u-x)*sin(a)-(v-z)*cos(a);
    const gap=hypot(along-max(-1.216,min(1.207,along)),side);
    const k=min(1,(82-dist)/17,(gap-.757)/.658);
    if(k<=0){mesh.visible=false;return;}
    const update=!mesh.visible||paused!==still||!still&&
      (last>ms||ms-last>=(dist<18?15:dist<43?35:73));
    const wrap=season==='autumn'||season==='bare'||mode==='snow';
    if(!mesh.visible||alpha!==k||cold!==wrap){
      show(k,wrap);
      alpha=k;cold=wrap;
    }
    if(!update)return;
    const p=place(d);
    for(const step of pair)step(d,p,still);
    root.updateMatrixWorld(true);
    paused=still;last=ms;
  };
}
