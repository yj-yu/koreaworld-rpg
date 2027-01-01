export function banks(c){
  const piles=new Map(),last=new WeakMap(),{g}=c;
  let next=0;
  function heap(x,y,z,yaw,w,h){
    const H=g.surfaceAt(x,z,y,.4);
    if(!(Math.abs(y-H)<.36))return;
    const key=Math.round(x*1.6)+','+Math.round(z*1.6)+','+Math.round(y);
    const a=piles.get(key);
    if(!a && piles.size>=110)piles.delete(piles.keys().next().value);
    piles.set(key,{x,y:H,z,yaw,w,h:Math.min(.38,(a?.h||0)+h)});
  }
  return {update(dt){
    if((next-=dt)<=0){
      next=.24;
      for(const a of g.traffic?.agents||[]){
        const pl=a.im?.winter?.slots?.[a.slot],m=a.motion;
        if(!a.active||!pl||!m||Math.hypot(m[4]-c.p.x,m[6]-c.p.z)>35||pl.lift>0||!(pl.load>0)||Math.abs(m[1])<.3)continue;
        const x=m[4]+3.76*m[7]-1.62*m[8],z=m[6]+3.76*m[8]+1.62*m[7],prev=last.get(a);
        const d=prev?Math.hypot(x-prev.x,z-prev.z):0;
        if(d<.45&&prev)continue;
        last.set(a,{x,z});
        const n=d>5?1:Math.max(1,Math.ceil(d/.6));
        for(let j=0;j<n;j++)heap(x+((prev?.x??x)-x)*j/n,m[5],z+((prev?.z??z)-z)*j/n,m[9],.29,.13*pl.load);
      }
      let cars=0;
      for(const a of g.traffic?.parked||[]){
        const m=a.motion;
        if(!m||c.sheltered?.(m[4],m[5],m[6])||!(a.wid>1)||Math.hypot(m[4]-c.p.x,m[6]-c.p.z)>13)continue;
        for(const side of [-1,1])for(let i=-2;i<=2;i++){
          const r=side*a.wid*.51,u=i*a.len*.19;
          heap(m[4]+r*Math.cos(m[9])+u*Math.sin(m[9]),m[5],m[6]-r*Math.sin(m[9])+u*Math.cos(m[9]),m[9],.18,.006*c.fall);
        }
        if(++cars===3)break;
      }
    }
    for(const [key,a] of piles){
      a.h-=dt*(.0006+Math.max(0,g.weather?.liveData?.tempC||0)*.002);
      if(a.h<=0||Math.hypot(a.x-c.p.x,a.z-c.p.z)>28)piles.delete(key);
      else c.fx.add(a.x,a.y,a.z,a.w,a.h*c.cover,.58,0xd6dfe5,a.yaw);
    }
  }};
}
