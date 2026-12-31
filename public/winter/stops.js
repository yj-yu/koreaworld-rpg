import {parts} from './parts.js';
// Model coordinates from road-models.shelter: heated seat from -1.3 to 1.9,
// controller at (1.2,.27,.4), with a middle armrest at .3.
export function winterQueue(slot){
  return [[-.57,-.19],[1.12,-.19],[-1.82,-.28],[2.43,-.32],
          [-2.92,-.43],[3.12,-.85],[-1.1,-.99],[1.36,-.99]][slot];
}
export function stops(c){
  const screens=parts(c,6,.22),trim=parts(c,27),list=[];
  let next=0;
  c.warmStop=(x,z)=>list.some(a=>Math.abs(x-a.x)<.24&&Math.abs(z-a.z)<.24);
  return {update(){
    if(next>c.time)return;
    next=c.time+.85;screens.reset();trim.reset();list.length=0;
    if((c.g.weather?.liveData?.tempC??0)>6)return;
    const data=c.scene.userData;
    for(const group of [data.xsS,data.xsP])for(const p of group||[]){
      if(list.length>=3)break;
      const {x,z,tx:u,tz:v}=p;
      if(!(Math.hypot(c.p.x-x,c.p.z-z)<28&&Math.abs(u*u+v*v-1)<.05))continue;
      const pavement=o=>c.g.streamer.collider.sidewalkAt?.(x+o*u,z+o*v,2);
      const center=pavement(0),lo=Math.min(pavement(-3.5),center,pavement(3.5));
      const y=Number.isFinite(lo)?Math.min(center,lo+.1):c.g.surfaceAt(x,z,c.p.y,1);
      if(!(Math.abs(y-c.p.y)<3))continue;
      list.push({x,z,y,u,v});
      const yaw=Math.atan2(-v,u);
      // Leave both boarding paths open and clear the existing armrests.
      trim.put(x+1.2*u-.32*v,y+.28,z+1.2*v+.32*u,.114,.037,.023,yaw,0xf09742);
      for(const k of [-1.51,2.11]){
        const X=x+k*u,Z=z+k*v;
        screens.put(X,y+1.11,Z,.015,1.98,1.15,yaw,0x86bbcc);
        for(const h of [.14,1.17,2.1])trim.put(X,y+h,Z,.031,.048,1.16,yaw,0x466374);
        trim.put(X,y+1.17,Z,.034,.021,.39,yaw,0xfc9b32);
      }
    }
  },sample(s,x,y,z){
    for(const a of list){
      const u=x-a.x,v=z-a.z;
      if(Math.abs(y-a.y)<.42&&Math.abs(u*a.u+v*a.v)<1.85&&Math.abs(u*a.v-v*a.u)<.65){
        s.clean=true;s.ice=false;s.snow=0;s.wet=.13;
      }
    }
  },dispose(){trim.dispose();screens.dispose();}};
}
