export function splash(c){
  const {g}=c;
  let wait=0;
  return {update(dt){
    const a=g.st.car,f=g.fleet;
    if(g.st.mode!=='drive'||!a?.pos||!f?.currentSpec||f.isAircraft||f.isBoat)return;
    const p=a.pos,u=Math.sin(a.yaw),v=Math.cos(a.yaw),speed=Math.abs(a.speed);
    const {width:w,length:l}=f.currentSpec;
    const put=(x,y,z,b,h,d,col)=>c.fx.add(p.x+v*x-u*z,p.y+y,p.z-u*x-v*z,b,h,d,col,a.yaw);

    if((wait-=dt)>0)return;
    wait=.18;c.splash=0;
    for(const a of g.traffic?.agents||[]){
      const m=a.motion;
      if(!a.active||!m||m[1]<6||Math.abs(m[5]-p.y)>1.25||-u*m[7]-v*m[8]<.74)continue;
      const dx=m[4]-p.x,dz=m[6]-p.z,along=-dx*u-dz*v,side=dx*v-dz*u;
      if(along<2||along>14||Math.abs(side)>2.3)continue;
      const s=c.at(m[4],m[5],m[6]);
      if(!s.roof&&(s.wet>.2||s.packed>.15)){
        c.sprayX=side*.48;c.splash=Math.round((15-along)*Math.min(2,m[1]/9));break;
      }
    }

  }};
}
