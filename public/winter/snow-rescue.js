// Low-speed traction estimate for ordinary two-wheel-drive cars. A road can
// still be snowbound after a shower, or already clear during heavy snowfall.
const eligible=a=>a.active && !a.towed && !a.skid && !a.em && !a.sr && !a.way &&
  !a.yard && !a.fr && !a.off && a.edge && !a.edge.tun && !a.pursuit && a.condition!==0 &&
  (a.kind==='sedan'||a.kind==='sedan_l'||a.kind==='kcar_box');
const same=(record,a)=>record?.a===a && record.id===a.spawnN;
const distance=(m,p)=>Math.hypot(m[4]-p.x,m[6]-p.z);
const unploughed=s=>!s.clean && !s.roof && s.snow>.45;

export function rescue(c){
  const {g}=c;
  let next=15,slip,job,watch,treated;
  const counts={sent:0,serviced:0,droveOff:0,lost:0,waiting:0};
  c.rescueStats=()=>({...counts,tracking:!!watch});
  function observe(){
    const {a,id,x,z,at}=watch,m=a.motion;
    if(!a.active||a.spawnN!==id||a.towed||a.skid||a.em||a.sr||a.pursuit||a.condition===0||!m){
      counts.lost++;
    }else if(m[1]>1 && Math.hypot(m[4]-x,m[6]-z)>=8){
      counts.droveOff++;
    }else if(c.time-at>=60){
      counts.waiting++;
    }else return;
    watch=null;
  }
  function clear(delay=15){
    if(!job)return;
    const run=job.run;job=null;next=c.time+delay;
    if(run&&run.state!=='end')run.release({siren:false});
  }
  c.stranded=a=>same(job,a);

  // Called after traffic rules and normal reaction time. A red light, a
  // pedestrian or a queue is not a failed launch. Track just one nearby
  // attempt and never raise the driver's speed or move the vehicle directly.
  c.climb=(a,demand,dt)=>{
    if(job)return same(job,a)?0:Infinity;
    if(c.time<next||c.cover<=.45||!g.traffic?.dispatch?.recover)return Infinity;
    if(slip&&!same(slip,a))return Infinity;
    const m=a.motion;
    if(!(demand>1 && m[1]<5.5 && m[10]<-.04) || !eligible(a) ||
       distance(m,c.p)>120 || Math.abs(m[5]-c.p.y)>24){
      if(slip)slip=null;
      return Infinity;
    }
    // Sample the actual lane, including plough paths, heated pavement,
    // compacted tracks and thaw. Reuse while barely moving.
    if(!slip || c.time>=slip.probe || Math.hypot(m[4]-slip.x,m[6]-slip.z)>.8){
      const s=c.at(m[4],m[5],m[6]);
      if(!unploughed(s)){slip=null;return Infinity;}
      // Estimated climbable grade after rolling resistance, as a fraction.
      // Deeper snow and ice leave less grip for starting uphill.
      const grade=(s.ice?.04:.055)+.10*(1-s.snow);
      if(-m[10]<=grade){slip=null;return Infinity;}
      slip??={a,id:a.spawnN,stall:0};
      slip.grade=grade;slip.probe=c.time+.25;slip.x=m[4];slip.z=m[6];
    }
    if(-m[10]<=slip.grade){slip=null;return Infinity;}
    slip.last=c.time;
    slip.stall=m[1]<.15?slip.stall+dt:0;
    // Kinetic grip drops once the wheels spin. Momentum can carry a car
    // past a short patch. Only sustained wheelspin at rest can call for help.
    return Math.max(0,m[1]-dt*9.81*(.045-m[10]-slip.grade));
  };
  function dispatch(){
    const {a,id}=slip,m=a.motion,x=m[4],y=m[5],z=m[6];
    slip=null;
    if(!unploughed(c.at(x,y,z)))return;
    const ticket={a,id,start:c.time};
    const dropped=car=>{
      if(job!==ticket || !same(ticket,car) || !eligible(car))return;
      // The tow service calls back only after the lift has been lowered
      // and withdrawn. Measure the driver's departure from this new spot.
      const q=car.motion;
      counts.serviced++;
      treated={x:q[4],y:q[5],z:q[6],u:q[7],v:q[8],at:c.time};
      watch={a,id,x:q[4],z:q[6],at:c.time};
      job=null;next=c.time+150;
    };
    const run=g.traffic.dispatch.recover(a,dropped);
    if(!run){next=c.time+15;return;}
    job=ticket;job.run=run;job.dropped=dropped;counts.sent++;
    g.toast?.('눈길에 고립된 차량을 도우러 견인차가 출동합니다.');
  }
  return {
    sample(s,x,y,z){
      if(!treated || Math.abs(y-treated.y)>1.25)return;
      const dx=x-treated.x,dz=z-treated.z;
      if(Math.abs(dx*treated.v-dz*treated.u)<1.2 && Math.abs(dx*treated.u+dz*treated.v)<3.5){
        s.clean=true;s.ice=false;s.snow=0;s.wet=1;
      }
    },
    update(){
      if(treated && c.time-treated.at>110)treated=null;
      if(watch)observe();
      if(slip){
        const {a,id,last,stall}=slip;
        if(!eligible(a)||a.spawnN!==id||c.time-last>.25)slip=null;
        else if(stall>=2)dispatch();
      }
      if(!job)return;
      const {a,id,run,start}=job,m=a.motion;
      // One replacement if traffic recycled the truck on the way in.
      // Never extend the time limit, retry a cancelled job or re-hook a car.
      if(run.state==='end' && run.why==='gone' && !job.arrived && !job.retry &&
         c.time-start<80 && same(job,a) && eligible(a) && m && m[1]<.15 &&
         distance(m,c.p)<=120 && unploughed(c.at(m[4],m[5],m[6]))){
        const replacement=g.traffic.dispatch?.recover?.(a,job.dropped);
        if(replacement){job.retry=true;job.run=replacement;counts.sent++;return;}
      }
      if(run.state!=='drive')job.arrived=true;
      if(!a.active || a.spawnN!==id || !m || a.skid || a.condition===0 ||
         (!a.towed && !eligible(a)) || run.state==='end' ||
         c.time-start>(run.state==='drive'?100:240) || distance(m,c.p)>160)return clear();
    },
    dispose(){slip=watch=treated=null;clear();}
  };
}
