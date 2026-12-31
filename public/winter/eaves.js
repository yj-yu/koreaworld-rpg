export function eaves(c){
  let slab,next=0,index=0;
  return {update(dt){
    if(!slab&&c.time>=next&&c.cover>.23&&c.eaves?.length&&c.g.weather?.liveData?.tempC>0){
      const a=c.eaves[index++%c.eaves.length];
      next=c.time+13;
      const ground=c.g.surfaceAt(a.x+a.u,a.z+a.v,c.p.y,1);
      if(ground<a.y-1)slab={...a,t:0,ground};
    }
    if(!slab)return;
    const {x,y,z,u,v,ground}=slab;
    slab.t+=dt;
    const hit=Math.sqrt((y-ground)/4.905);
    if(slab.t>hit+.9){slab=null;return;}
    for(let i=-5;i<=5;i++){
      const t=Math.max(0,slab.t-.02*Math.abs(i)),age=Math.max(0,t-hit);
      const d=.15+.72*t+age*Math.sin(i*8),w=i*(.087+.018*t+.17*age);
      const h=age?ground+.03+Math.max(0,age*(1.6-4.9*age)):y-4.905*t*t;
      c.fx.add(x+u*d+v*w,h,z+v*d-u*w,.087,.037,.093,0xd7dfe4,t*i,t*4);
    }
  }};
}
