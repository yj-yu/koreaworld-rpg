export function rescue(c){
  const {g}=c;
  let next=15,job;
  function clear(){
    if(!job)return;
    const run=job.run;job=null;next=c.time+150;
    if(run&&run.state!=='end')run.release({siren:false});
  }
  c.stranded=a=>job?.a===a && job.id===a.spawnN;
  return {update(){
    if(job){
      const {a,id,arrived,run,start}=job,m=a.motion;
      if(!a.active||a.spawnN!==id||a.em||a.skid||run?.state==='end'||c.time-start>85||
        (arrived!=null&&c.time-arrived>7)||Math.hypot(m[4]-c.p.x,m[6]-c.p.z)>160)return clear();
      if(arrived!=null){
        for(let i=0;i<8;i++)c.fx.add(m[4]+.88*m[8]+i*.08,m[5]+.08,m[6]-.88*m[7],.12,.075,.13,0xa8b5ba);
      }
      return;
    }
    const tr=g.traffic;
    if(c.time<next||!(c.fall>.7&&c.cover>.8)||!tr?.dispatch?.call)return;
    next=c.time+5;
    for(const a of tr.agents||[]){
      const m=a.motion;
      if(!a.active||a.towed||a.skid||a.em||a.sr||a.way||a.edge?.tun||a.condition===0||
        !['sedan','sedan_l','kcar_box'].includes(a.kind)||!m||m[1]>.6||!(m[10]<-.053))continue;
      const x=m[4],z=m[6],y=m[5],d=Math.hypot(x-c.p.x,z-c.p.z);
      if(d<12||d>75||c.at(x,y,z).snow<.68)continue;
      const ticket={a,id:a.spawnN,start:c.time};
      const run=tr.dispatch.call({kind:'tow',x,y,z,along:10,min:7,reach:30,wide:35,
        onStop(){if(job===ticket)ticket.arrived=c.time;}});
      if(run){
        job=ticket;job.run=run;
        g.toast?.('눈길에 고립된 차량을 도우러 견인차가 출동합니다.');
      }
      break;
    }
  },dispose:clear};
}
