import {topAt} from '../carjack/car-climb.js';
export function roofSlide(c){
  let id,v=0,load=0,s=0,speed=0;
  const {g}=c;
  return {update(dt){
    const f=g.fleet,car=g.st.car;
    if(!f?.currentSpec||!car?.pos||!Number.isFinite(car.yaw)||g.st.mode!=='drive'){id=null;return;}
    const {width,length}=f.currentSpec;
    const now=Math.max(0,car.speed);
    if(f.currentId!==id){id=f.currentId;v=now;load=c.cover*.55;s=speed=0;}
    if(dt>0&&(v-now)/dt>5.6&&v>5&&load>.12)speed=Math.min(5,v*.28);
    v=now;
    if(!speed&&v<.6)load=Math.min(1,load+c.fall*dt/35);
    if(load<=.02)return;
    s+=dt*speed;
    if(s>length*.5+.35){load=s=speed=0;return;}
    const dx=-Math.sin(car.yaw),dz=-Math.cos(car.yaw);
    for(let i=-2;i<=2;i++){
      const r=i*width*.14,a=s-.18+.05*Math.sin(i*4);
      const h=topAt(id,a,r,length/2,width/2);
      if(!Number.isFinite(h))continue;
      const drop=Math.max(0,a-length*.44)*2;
      c.fx.add(car.pos.x+dx*a+dz*r,car.pos.y+h+.014+Math.sin(car.pitch||0)*a-drop,
        car.pos.z+dz*a-dx*r,width*.105,.067*load,.34,0xe2e8ed,car.yaw);
    }
  }};
}
