export function wash(c){
  const {g}=c;
  const level=new Map();let wash=0;
  c.controls.set('Backslash',()=>{
    if(Math.abs(g.st.car.speed)<.1){wash=5;g.toast?.('차체에 묻은 제설제를 씻고 있습니다.');}
    else g.toast?.('세차하려면 먼저 정차하세요.');
  });
  return {update(dt){
    const a=g.st.car,f=g.fleet;
    if(g.st.mode!=='drive'||!a?.pos||!f?.currentSpec||f.isAircraft||f.isBoat)return;
    const p=a.pos,u=Math.sin(a.yaw),v=Math.cos(a.yaw),speed=Math.abs(a.speed);
    const {width:w,length:l}=f.currentSpec;
    const put=(x,y,z,b,h,d,col)=>c.fx.add(p.x+v*x-u*z,p.y+y,p.z-u*x-v*z,b,h,d,col,a.yaw);

    const id=f.currentId;
    let dirt=level.get(id)||0;
    if(speed>.1)wash=0;
    const s=c.at(p.x,p.y,p.z);
    if(wash>0){wash=Math.max(0,wash-dt);dirt=Math.min(dirt,wash/5);}
    else if(s.clean&&!s.roof&&s.wet>.15)dirt=Math.min(1,dirt+dt*speed/350);
    level.set(id,dirt);
    for(const side of [-1,1])for(let i=0;i<12;i++){
      const z=l*(i-5.5)/15;
      if(dirt>.03&&(!wash||i/12<wash/5))put(side*w*.5,.39+.053*Math.cos(i*4),z,.019*dirt,.025*dirt,.16,0xd6d0bf);
      if(wash>0)put(side*w*.54,1.05-((c.time*2+i*.37)%1),z,.011,.13,.014,0xa3cbd9);
    }

  }};
}
