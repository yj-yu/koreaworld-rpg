import {stands} from './north-rice-gesture.js';

const {min,hypot,cos,sin}=Math;
export function shifts(mesh,root,move,show,angle){
  const c=cos(angle),s=sin(angle);
  const pref=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let prev,paused,last=-Infinity;
  return (ms,pos,hour,season)=>{
    const game=globalThis.__game;
    const h=hour??game?.clockH?.()??12,w=game?.weather?.mode;
    const fall=season==='autumn';
    if(!pos||!fall&&season!=='spring'||h<7||h>=18||w==='snow'||w==='storm'||w==='rain'){
      mesh.visible=false;return;
    }
    const x=pos.x-mesh.position.x,z=pos.z-mesh.position.z;
    const d=x*x+z*z;
    if(d>72*72){mesh.visible=false;return;}
    const dist=Math.sqrt(d),u=c*x+s*z,v=c*z-s*x;
    let gap=Infinity;
    for(const [a,b,t] of stands){
      gap=min(gap,hypot(u-a-.293*sin(t),v-b-.293*cos(t)));
    }
    const alpha=min(1,(72-dist)/14,(gap-.924)/.604);
    if(alpha<=0){mesh.visible=false;return;}
    const still=!!pref?.matches,go=!mesh.visible||paused!==still||prev!==season||
      !still&&(last>ms||ms-last>=(dist<17?16:dist<37?41:83));
    show(alpha,fall);
    if(!go)return;
    for(const turn of move)turn(still?.47:ms*.001,fall);
    root.updateMatrixWorld(true);
    prev=season;paused=still;last=ms;
  };
}
