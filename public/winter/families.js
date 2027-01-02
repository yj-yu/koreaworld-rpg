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
        if(!adult)continue;
        const dx=kid.x-adult.x,dz=kid.z-adult.z,span=Math.hypot(dx,dz);
        if(span>2.3)continue;
        // The old world-Z offset could put the base directly under a shoe.
        // Stand the snowman off the line joining the pair, within reach of both.
        const reach=Math.max(.22,.68-.25*span);
        const side=span>0?(dx<0?-1:1)*reach/span:0;
        const x=(kid.x+adult.x)/2-dz*side,z=(kid.z+adult.z)/2+(span?dx*side:reach),y=kid._gy;
        const coll=c.g.streamer.collider;
        if(coll.kindAt?.(x,z)===1||coll.hits?.({x,y,z},.5)||c.at(x,y,z).snow<.42)continue;
        const face=a=>{
          const release=pause(a,a.x,a.z,Math.atan2(x-a.x,z-a.z),8);
          a.st.packSnow={distance:Math.hypot(x-a.x,z-a.z),height:.17};
          return release;
        };
        const a=face(adult),b=face(kid);
        group={kid,adult,x,y,z,start:c.time,release(){a();b();}};break;
      }
    }
    if(!group)return;
    const {x,y,z,kid,adult,start}=group,t=c.time-start;
    if(t>80||c.cover<.14||Math.hypot(c.p.x-x,c.p.z-z)>29)return stop();
    if(t<7){
      if(!kid.st?.packSnow||!adult.st?.packSnow||kid.kdT||adult.kdT)return stop();
      kid.st.packSnow.height=adult.st.packSnow.height=.17+.5*Math.min(1,t/5);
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
