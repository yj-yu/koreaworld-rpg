import {parts} from './parts.js';
export function pipes(c,make=(...args)=>import('./caretaker.js').then(m=>m.caretaker(...args))){
  const pipe=parts(c,6);
  let job,next=0;
  function stop(){job?.actor?.dispose();job=null;pipe.reset();}
  return {update(dt){
    const temp=c.g.weather?.liveData?.tempC??0;
    if(c.time>=next){
      next=c.time+2;
      const doors=c.scene.userData.estateEntries||[];
      if(job&&(!doors.includes(job.d)||Math.hypot(job.x-c.p.x,job.z-c.p.z)>28))stop();
      if(!job&&temp<-7)for(const d of doors){
        if(Math.hypot(c.p.x-d.x,c.p.z-d.z)>21)continue;
        const {nx:u,nz:v}=d,x=d.x+2.6*v+.25*u,z=d.z-2.6*u+.25*v;
        const y=c.g.surfaceAt(x,z,d.y,1),yaw=Math.atan2(u,v);
        if(!(Math.abs(y-d.y)<.55))continue;
        job={x,y,z,u,v,d,yaw,cold:0,t:0};
        pipe.put(x,y+.56,z,.085,1.12,.085,yaw,0x68777a);
        for(const h of [.15,.74,1.08])pipe.put(x,y+h,z,.122,.06,.122,yaw,0xa4b2ac);
        pipe.put(x+.09*u,y+1.06,z+.09*v,.09,.09,.21,yaw,0x8f9591);
        pipe.put(x+.16*u,y+1.14,z+.16*v,.18,.04,.055,yaw,0x335c95);
        break;
      }
    }
    if(!job||job.done)return;
    const j=job,{x,y,z,u,v,yaw}=j;
    j.cold=Math.max(0,j.cold+dt*(-7-temp));
    if(!j.t&&j.cold<180)return;
    j.t+=dt;
    for(let i=0;i<8;i++){
      const a=(i/8+j.t*2.3)%1,r=.16+.51*a;
      c.fx.add(x+r*u,y+1.05-a*a,z+r*v,.019,.049,.018,0x9ebdc7);
    }
    if(j.t>5&&!j.sent){
      j.sent=true;
      make('pipe-service',()=>job===j).then(a=>{
        if(j!==job||j.done)return a?.dispose();
        if(a){j.actor=a;c.scene.add(a.obj);}
      }).catch(()=>{j.sent=false;});
    }
    if(j.actor){
      j.actor.obj.position.set(x+.67*u,y,z+.67*v);j.actor.obj.rotation.y=yaw+Math.PI;
      j.actor.push(dt,1.07+.07*Math.sin(j.t*6),.5,1);
      j.work=(j.work||0)+dt;
      if(j.work>7){j.done=true;j.actor.dispose();j.actor=null;}
    }
    if(j.t>35&&!j.actor)j.done=true;
  },sample(s,x,y,z){
    if(job?.t&&!job.done&&Math.abs(job.y-y)<.5&&Math.hypot(job.x+.6*job.u-x,job.z+.6*job.v-z)<.72){
      s.wet=1;s.ice=c.g.weather?.liveData?.tempC<0;s.snow=0;
    }
  },dispose:stop};
}
