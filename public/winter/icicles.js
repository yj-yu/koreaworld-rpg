export function icicles(c){
  const coll=c.g.streamer.collider,tips=[];
  let scan=0,size=.3;
  return {update(dt){
    const temp=c.g.weather?.liveData?.tempC??-1;
    size=Math.max(0,Math.min(1,size-dt*(temp>0?.025:-.014)));
    if((scan-=dt)<=0){
      scan=3;tips.length=0;c.eaves=[];const known=new Set();
      for(let i=0;i<16 && tips.length<12;i++){
        const x=c.p.x+Math.cos(i*2.4)*(6+i*.55),z=c.p.z+Math.sin(i*2.4)*(6+i*.55);
        const y=coll.roofAt?.(x,z,Infinity),p=coll.lastRoof?.pts;
        if(!p||!(y>c.p.y+2 && y<c.p.y+17))continue;
        let d=24,edge;
        for(let j=0;j<p.length;j+=2){
          const X=p[j],Z=p[j+1],u=p[(j+2)%p.length]-X,v=p[(j+3)%p.length]-Z;
          const r=Math.hypot(u,v),D=Math.hypot(X+u*.5-c.p.x,Z+v*.5-c.p.z);
          if(r>2&&D<d){edge=[X+u*.5,Z+v*.5,u/r,v/r];d=D;}
        }
        if(!edge)continue;
        const signature=edge.join(',');
        if(known.has(signature))continue;
        known.add(signature);
        const [X,Z,u,v]=edge,s=Math.sign((X-x)*v-(Z-z)*u);
        c.eaves.push({x:X,z:Z,y,u:s*v,v:-s*u});
        for(let k=-3;k<3;k++)tips.push({x:X+s*.09*v+k*u*.17,z:Z-s*.09*u+k*v*.17,y,h:.2+.18*Math.cos(k*7.9)});
      }
    }
    for(const a of tips){
      const h=a.h*size;
      for(let j=0;j<3;j++)c.fx.add(a.x,a.y-h*(.2+.3*j),a.z,.035-j*.011,h*.26,.032-j*.01,0xbad7e9);
      if(temp>0&&size>0){
        const t=(c.time+a.h*4)%2, y=a.y-h-4.9*t*t;
        if(y>c.p.y)c.fx.add(a.x,y,a.z,.011,.022,.011,0xa7cede);
      }
    }
  }};
}
