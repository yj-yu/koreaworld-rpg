import {parts} from './parts.js';
export function mats(c){
  const strip=parts(c,60),spots=[];
  let next=0;
  return {update(){
    if(c.time<next)return;
    next=c.time+.9;strip.reset();spots.length=0;
    for(const m of c.scene.userData.mxSeoul?.()||[]){
      if(spots.length>=4)break;
      if(Math.abs(m.x-c.p.x)>32||Math.abs(m.z-c.p.z)>32)continue;
      const {yaw,y}=m,u=Math.sin(yaw),v=Math.cos(yaw),x=m.mx??m.x-u*2.6,z=m.mz??m.z-v*2.6;
      const h=c.g.surfaceAt(x,z,y,1);
      if(!(Math.abs(y-h)<.65))continue;
      spots.push({x,y:h,z,u,v});
      strip.put(x,h+.014,z,1.95,.024,1.8,yaw,0x343c3b);
      for(let j=-6;j<=6;j++)strip.put(x+j*.14*u,h+.03,z+j*.14*v,1.93,.01,.044,yaw,Math.abs(j)===6?0xdab454:0x49514d);
    }
  },sample(s,x,y,z){
    for(const a of spots){
      const dx=x-a.x,dz=z-a.z;
      if(Math.abs(y-a.y)<.32&&Math.abs(dx*a.u+dz*a.v)<.9&&Math.abs(dx*a.v-dz*a.u)<.975){
        s.clean=true;s.wet=.18;s.snow=0;s.ice=false;
      }
    }
  },dispose:strip.dispose};
}
