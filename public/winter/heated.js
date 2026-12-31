export function heated(c){
  let next=0;
  const zones=[],coll=c.g.streamer.collider;
  return {update(){
    if(next>c.time)return;
    next=c.time+3;zones.length=0;
    const ground=(x,z)=>c.g.heightAt?.(x,z);
    for(const b of coll.extra||[]){
      if(!b.agrit)continue;
      const x=(b.x0+b.x1)/2,z=(b.z0+b.z1)/2;
      if(Math.abs(x-c.p.x)>48||Math.abs(z-c.p.z)>48)continue;
      const u=(ground(x+4,z)-ground(x-4,z))/8,v=(ground(x,z+4)-ground(x,z-4))/8;
      const slope=Math.hypot(u,v);
      if(slope>.052&&slope<.31)zones.push({x,z,y:ground(x,z),u,v,slope});
      if(zones.length===6)break;
    }
  },sample(s,x,y,z){
    for(const a of zones){
      const u=x-a.x,v=z-a.z,r=u*a.u+v*a.v;
      if(Math.abs(r)>15*a.slope||Math.abs(u*a.v-v*a.u)>4.8*a.slope||Math.abs(y-a.y-r)>.8)continue;
      if(coll.kindAt?.(x,z)!==1)continue;
      s.clean=true;s.snow=0;s.wet=.83;s.ice=false;break;
    }
  }};
}
