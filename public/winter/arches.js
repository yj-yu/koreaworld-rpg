export function arches(c){
  const {g}=c;
  let id,load=0;
  return {update(dt){
    const a=g.st.car,f=g.fleet;
    if(g.st.mode!=='drive'||!a?.pos||!f?.currentSpec||f.isAircraft||f.isBoat)return;
    const p=a.pos,u=Math.sin(a.yaw),v=Math.cos(a.yaw),speed=Math.abs(a.speed);
    const {width:w,length:l}=f.currentSpec;
    const put=(x,y,z,b,h,d,col)=>c.fx.add(p.x+v*x-u*z,p.y+y,p.z-u*x-v*z,b,h,d,col,a.yaw);

    const k=f.snowAxles;if(!k?.w)return;
    if(id!==f.currentId){id=f.currentId;load=0;}
    const s=c.at(p.x,p.y,p.z),r=Math.min(.5,k.w*.42);
    load=Math.max(0,Math.min(1,load+dt*(Math.min(16,speed)*s.snow*.006-.003*Math.max(0,g.weather.liveData?.tempC||0)-.02*Math.max(0,speed-19))));
    if(load<.05)return;
    for(const side of [-1,1]){
      for(const z of [k.f,k.b])for(let i=-2;i<=2;i++){
        const t=i*.58;
        put(side*w*.496,r+r*Math.cos(t),z+r*Math.sin(t),.045*load,.056*load,.097,s.wet>.3?0x81796d:0xc5cacc);
      }
      put(side*w*.487,.244,0,.043*load,.054*load,(k.f-k.b)*.35,0xadaead);
    }

  }};
}
