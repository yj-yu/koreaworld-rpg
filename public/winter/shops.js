import {parts} from './parts.js';
const hire=(...args)=>import('./caretaker.js').then(m=>m.caretaker(...args));
export function shops(c,make=hire,key='shopLandings',lane=0){
  const shovel=parts(c,4),paths=[];
  let job,next=0;
  function stop(){job?.actor?.dispose();job=null;}
  return {update(dt){
    shovel.reset();
    if(c.time>=next){
      next=c.time+2;
      const doors=c.scene.userData[key]||[];
      if(job&&(!doors.includes(job.d)||Math.hypot(job.x-c.p.x,job.z-c.p.z)>23))stop();
      if(!job&&c.cover>.23){
        for(const d of doors){
          const {nx:u,nz:v,y}=d,x=d.x+lane*v,z=d.z-lane*u;
          if(!(Math.hypot(x-c.p.x,y-c.p.y,z-c.p.z)<18)||paths.some(p=>p.x===x&&p.z===z&&c.burial-p.b<65))continue;
          const task=job={d,x,z,y,u,v};
          make(key+lane,()=>job===task).then(actor=>{
            if(job!==task)return actor?.dispose();
            if(!actor)return stop();
            task.actor=actor;task.start=c.time;c.scene.add(actor.obj);
          }).catch(()=>{if(job===task)stop();});
          break;
        }
      }
    }
    if(!job?.actor)return;
    const {actor,start,x,y,z,u,v}=job,t=c.time-start;
    if(t>=6||c.cover<.12)return stop();
    const a=(t%2)/2,k=.5-.5*Math.cos(a*Math.PI*2),lift=Math.max(0,-Math.sin(2*Math.PI*a));
    const r=.74+.28*k,X=x+u*r,Z=z+v*r,Y=c.g.surfaceAt(X,Z,y,1);
    if(!(Math.abs(Y-y)<.7))return stop();
    const yaw=Math.atan2(u,v),h=.93-.11*k+.15*lift,l=.29+.3*k;
    actor.obj.position.set(X,Y,Z);actor.obj.rotation.y=yaw;actor.push(dt,h,l,lift);
    const put=(b,q,w,H,D,color,pitch=0)=>shovel.put(X+b*u,Y+q,Z+b*v,w,H,D,yaw,color,pitch);
    const tip=l+.52,H=.095+.32*lift;
    put(l,h,.51,.038,.038,0x292f32);
    put(l+.26,(h+H)/2,.036,Math.hypot(h-H,.52),.036,0xb1a387,-Math.atan2(.52,h-H));
    put(tip,H,.78,.2,.05,0xae3c16,-.38);
    put(tip+.12,H-.08,.79,.025,.22,0x677478);
    if(!job.path){
      if(paths.length>=12)paths.shift();
      paths.push(job.path={x,y,z,u,v,b:c.burial,end:0});
    }
    job.path.end=Math.max(job.path.end,r+tip);
    if(lift)for(let i=-3;i<=3;i++){
      const e=r+tip+1.3*(a-.5);
      c.fx.add(x+u*e+v*i*.091,Y+.09+lift*.48,z+v*e-u*i*.091,.09,.065,.11);
    }
  },sample(s,x,y,z){
    for(const p of paths){
      const a=x-p.x,b=z-p.z,r=a*p.u+b*p.v;
      if(r>.38&&r<p.end&&Math.abs(y-p.y)<.8&&Math.abs(a*p.v-b*p.u)<.43&&c.burial-p.b<65){
        s.clean=true;s.ice=false;s.wet=.6;s.snow=Math.min(s.snow||0,(c.burial-p.b)/65);
      }
    }
  },dispose(){stop();shovel.dispose();}};
}
