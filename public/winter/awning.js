export const free=a=>!a.st&&!a.kdT&&!a.shv&&!a.sit&&!a.xg&&!a._crossWalk&&!a.hl&&!a.cmp&&!a.ab&&!a.guestScene&&!(a.wt>0||a.talkT>0);
export function pause(a,x,z,yaw,seconds){
  const spot=a.st={x,z,y:a._gy,yaw,s:1};
  a.wt=seconds;
  return ()=>{if(a.st===spot){a.st=null;a.wt=0;}};
}
export function awning(c){
  let release,next=0;
  const coll=c.g.streamer.collider;
  return {update(){
    if(c.time<next)return;
    release?.();release=null;next=c.time+1.5;
    if(c.fall<.35)return;
    for(const a of c.people){
      if(!free(a)||a.soloCanopy||a.sharedCanopy||a.npc?.guardianUuid||coll.kindAt?.(a.x,a.z)!==2)continue;
      for(const d of c.scene.userData.shopLandings||[]){
        const x=d.x+.68*d.nx+1.1*d.nz,z=d.z+.68*d.nz-1.1*d.nx;
        if(Math.abs(d.y-a._gy)>.4||Math.hypot(x-a.x,z-a.z)>2.8||coll.kindAt?.(x,z)!==2)continue;
        if(coll.hits?.({x,y:a._gy,z},.3)||coll.kindAt?.((a.x+x)/2,(a.z+z)/2)!==2)continue;
        release=pause(a,x,z,Math.atan2(d.nx,d.nz),6);
        a.st.winterShade=true;next=c.time+11;return;
      }
    }
  },dispose(){release?.();}};
}
