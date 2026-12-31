export function drift(c){
  const {g}=c,dust=[],drifts=[];
  let next=0;
  return {update(dt){
    const w=g.weather?.liveData,v=w?.windSpeedMs??2,theta=(w?.windDirDeg??0)*Math.PI/180;
    const dx=-Math.sin(theta),dz=Math.cos(theta);
    if((next-=dt)<=0 && v>1.5 && dust.length<22){
      next=.12;
      const x=c.p.x+Math.random()*16-8,z=c.p.z+Math.random()*16-8,y=g.surfaceAt(x,z,c.p.y,.6);
      if(Math.abs(y-c.p.y)<2&&c.at(x,y,z).snow>.35)dust.push({x,y,z,t:1.6});
    }
    for(let i=dust.length-1;i>=0;i--){
      const a=dust[i],s=Math.min(6,v*.52);
      const prevX=a.x,prevZ=a.z;
      a.x+=(a.u??dx)*dt*s;a.z+=(a.v??dz)*dt*s;a.t-=dt;
      const h=g.surfaceAt(a.x,a.z,a.y,.4);
      if(a.t<0||!(Math.abs(h-a.y)<.24)){dust.splice(i,1);continue;}
      a.y=h+.055;
      if(g.streamer.collider.hits?.(a,.18)){
        a.x=prevX;a.z=prevZ;
        if(!a.turned){
          a.turned=true;
          const side=Math.sin(a.x*18+a.z*4)>0?1:-1;
          for(const k of [side,-side]){
            const u=k*dz,v=-k*dx;
            if(!g.streamer.collider.hits({x:a.x+u*.46,y:a.y,z:a.z+v*.46},.2)){
              a.u=u*.62;a.v=v*.62;break;
            }
          }
          if(a.u!=null)continue;
        }
        if(drifts.length<18)drifts.push({...a,t:20});
        dust.splice(i,1);continue;
      }
      c.fx.add(a.x,a.y+.03*Math.sin(a.t*6),a.z,.013,.009,.04*s,0xeef7ff,a.turned?theta+Math.PI/2:theta);
    }
    for(let i=drifts.length-1;i>=0;i--){
      const a=drifts[i];a.t-=dt;
      if(a.t<=0)drifts.splice(i,1);
      else c.fx.add(a.x,a.y-.055,a.z,.38,Math.min(.13,a.t*.025),.23,0xdfe6ec,theta);
    }
  }};
}
