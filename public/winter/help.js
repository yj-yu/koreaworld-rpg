import {free,pause} from './awning.js';
export function help(c){
  let pair;
  function stop(){pair?.release();pair=null;}
  return {update(){
    if(pair){
      const {a,b}=pair;
      if(!a.kdT||b.kdT||!b.st||c.time-a.iceFall>3)return stop();
      if(Math.hypot(b.x-a.x,b.z-a.z)<1.18&&!pair.helped){
        pair.helped=true;b.wv=1.1;a.kdT=Math.min(a.kdT,1.38);
        if(a.shv)a.shv.rise=true;
      }
      return;
    }
    for(const a of c.people){
      if(!a.kdT||!(c.time-a.iceFall<1.5))continue;
      for(const b of c.people){
        if(!free(b)||Math.abs(b._gy-a._gy)>.32||b.npc?.age<15)continue;
        const dx=b.x-a.x,dz=b.z-a.z,r=Math.hypot(dx,dz);
        if(r<.35||r>2.7)continue;
        pair={a,b,release:pause(b,a.x+.87*dx/r,a.z+.87*dz/r,Math.atan2(-dx,-dz),2.3)};
        return;
      }
    }
  },dispose:stop};
}
