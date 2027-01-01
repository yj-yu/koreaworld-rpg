import {pause,free} from './awning.js';
export function families(c){
  let group,next=0;
  function stop(){group?.release();group=null;}
  return {update(){
    if(!group&&c.time>=next&&c.cover>.47){
      next=c.time+2;
      for(const kid of c.people){
        if(!kid.npc?.guardianUuid||kid.npc.age>11||!free(kid))continue;
        const adult=c.people.find(a=>a.npc?.uuid===kid.npc.guardianUuid&&free(a));
        if(!adult||Math.hypot(kid.x-adult.x,kid.z-adult.z)>2.3)continue;
        const x=(kid.x+adult.x)/2,z=(kid.z+adult.z)/2+.73,y=kid._gy;
        const coll=c.g.streamer.collider;
        if(coll.kindAt?.(x,z)===1||coll.hits?.({x,y,z},.5)||c.at(x,y,z).snow<.42)continue;
        const face=a=>pause(a,a.x,a.z,Math.atan2(x-a.x,z-a.z),8);
        const a=face(adult),b=face(kid);
        group={kid,adult,x,y,z,start:c.time,release(){a();b();}};break;
      }
    }
    if(!group)return;
    const {x,y,z,kid,adult,start}=group,t=c.time-start;
    if(t>80||c.cover<.14||Math.hypot(c.p.x-x,c.p.z-z)>29)return stop();
    if(t<7){
      if(!kid.st||!adult.st||kid.kdT||adult.kdT)return stop();
      if(Number.isFinite(c.g.npc?.simTime)){
        kid.ntG=adult.ntG='bounce';
        kid.ntT=adult.ntT=c.g.npc.simTime+.2;
      }
    }else if(!group.finished){group.finished=true;group.release();kid.wv=1.2;}
    const r=.31*Math.min(1,t/3),h=.208*Math.min(1,Math.max(0,(t-3)/2));
    c.fx.add(x,y+r*.77,z,r,r,r);
    c.fx.add(x,y+.49+h*.66,z,h,h,h);
    if(t>5.5){
      for(const s of [-1,1])c.fx.add(x+s*.074,y+.68,z-.18,.023,.023,.023,0x242729);
      c.fx.add(x,y+.611,z-.22,.03,.03,.08,0xe4792d);
    }
  },dispose:stop};
}
