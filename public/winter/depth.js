export function depth(c){
  const bits=[],banks=[];
  const {g}=c;
  const amount=s=>s.snow*Math.min(.16,Math.max(.032,g.weather?.liveData?.snowDepthM||.064));
  return {
    contact(x,y,z,dx,dz,foot,len){
      const h=amount(c.at(x,y,z));
      if(h<.014 || (x-c.p.x)**2+(z-c.p.z)**2>144)return;
      const w=foot?.067:.122;
      for(const side of [-1,1]){
        const X=x+dz*w*side,Z=z-dx*w*side;
        if(banks.length<96)banks.push({x:X,y,z:Z,h,len,angle:Math.atan2(dx,dz),life:3});
        if(bits.length<70){
          const u=side*(.26+Math.random()*.68);
          bits.push({x:X,y:y+h*.55,z:Z,vx:dz*u,vz:-dx*u,vy:.4+Math.random(),floor:y,r:Math.min(.024,h*.32)});
        }
      }
    },
    update(dt){
      for(let i=bits.length-1;i>=0;i--){
        const b=bits[i];b.vy-=9.81*dt;b.y+=b.vy*dt;b.x+=b.vx*dt;b.z+=b.vz*dt;
        if(b.y<b.floor)bits.splice(i,1);
        else c.fx.add(b.x,b.y,b.z,b.r,b.r*.7,b.r);
      }
      for(let i=banks.length-1;i>=0;i--){
        const a=banks[i];a.life-=dt;
        if(a.life<=0)banks.splice(i,1);
        else c.fx.add(a.x,a.y,a.z,.045,a.h*.82*Math.min(1,a.life),a.len*.54,0xdde6ed,a.angle);
      }
    }
  };
}
