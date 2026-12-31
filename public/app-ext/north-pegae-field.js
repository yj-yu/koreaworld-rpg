import {board} from './north-pegae-board.js';
import {outfit} from './north-pegae-outfit.js';

const count=6;
const clamp=t=>Math.max(0,Math.min(t,1));
export function* field(T,ground,lanes){
  const max=count*lanes.length;
  const {mesh,shell,patch,paint,drift}=yield* outfit(T,max);
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const pose={morphTargetInfluences:[0,0]},o={};
  const plant=board(T),mat=new T.Matrix4();
  let last=-1,fixed=true,epoch=0,x0,z0;
  mesh.visible=false;
  function ski(ms,open,u,v){
    if(!open){
      mesh.visible=false;mesh.count=0;
      last=-1;
      return;
    }
    const still=!!reduced?.matches;
    if(last>=0&&still===fixed){
      if(still&&Math.abs(x0-u)+Math.abs(z0-v)<.048)return;
      if(!still&&ms>=last&&ms-last<1000/30)return;
      if(!still)epoch+=Math.min(.25,Math.max(0,(ms-last)*.001));
    }
    x0=u;z0=v;fixed=still;last=ms;
    let n=0;
    // The first morph upload uses count for its texture height.
    mesh.count=max;
    for(let l=0;l<lanes.length;l++){
      const lane=lanes[l],period=lane.duration;
      for(let j=0;j<count;j++){
        const delay=(j+.156+.437*l+.059*Math.sin(6*l+3*j))*period/count;
        lane.sample((epoch+delay)%period,o);
        const d=Math.hypot(u-o.u,v-o.v);
        const fade=o.fade*clamp((d-1.8)/2.9)*clamp((234-d)/37);
        if(fade<=0)continue;
        plant(ground,o,mat);
        const lean=Math.min(1,Math.abs(o.lean)/.494);
        pose.morphTargetInfluences[0]=o.lean<0?lean:0;
        pose.morphTargetInfluences[1]=o.lean>0?lean:0;
        mesh.setMorphAt(n,pose);
        mesh.setMatrixAt(n,mat);
        paint(n,j+3*l,fade);
        drift.setXYZ(n,epoch+j*1.45,o.speed,o.lean/.494);
        n++;
      }
    }
    mesh.count=n;mesh.visible=n>0;
    if(n){
      mesh.instanceMatrix.needsUpdate=true;
      mesh.morphTexture.needsUpdate=true;
      drift.needsUpdate=shell.needsUpdate=patch.needsUpdate=true;
    }
  }
  return {mesh,ski};
}
