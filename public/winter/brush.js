async function driver(needed){
  const [{getStage},{citizenAvatar}]=await Promise.all([import('../people/stage.js'),import('../npc/citizen-avatar.js')]);
  if(!needed())return;
  const stage=await getStage();
  if(!needed())return;
  const id='snow-taxi-driver';
  const actor=await stage.double(citizenAvatar({uuid:id,age:49,sex:'m'},'kr-worker',undefined,1.72),{id,age:49,stillNeeded:needed});
  if(!actor)return;
  if(!needed()){actor.dispose();return;}
  actor.acts.start('wipe',{arg:{height:1.22}});
  return actor;
}
export function brush(c,make=driver){
  let visit;
  const close=()=>{visit?.actor?.dispose();visit=null;};
  c.waitTaxi=(slot,state)=>{
    if(state.brushed===state.t || c.cover<.45 || Math.hypot(slot.x-c.p.x,slot.z-c.p.z)>24)return false;
    if(!visit){
      const job=visit={slot,state,start:c.time};
      make(()=>visit===job).then(actor=>{
        if(job!==visit)return actor?.dispose();
        if(!actor){state.brushed=state.t;close();return;}
        job.actor=actor;job.start=c.time;c.scene.add(actor.obj);
      }).catch(()=>{if(visit===job)close();state.brushed=state.t;});
    }
    return visit.state===state;
  };
  return {update(dt){
    if(!visit)return;
    const {state,actor,slot:{x,z,yaw},start}=visit,t=c.time-start;
    if(t>4 || state.ph!==1 || Math.hypot(x-c.p.x,z-c.p.z)>28){
      state.brushed=state.t;close();return;
    }
    if(!actor)return;
    const u=Math.sin(yaw),v=Math.cos(yaw),X=x+.93*u-1.12*v,Z=z+.93*v+1.12*u;
    const y=c.g.surfaceAt(X,Z,c.p.y,1);
    if(!Number.isFinite(y))return;
    actor.obj.position.set(X,y,Z);actor.obj.rotation.y=yaw+Math.PI/2;
    actor.step(dt,0);
    for(let i=0;i<7;i++){
      const a=(t*1.55+i/7)%1,r=.74+.43*a,k=.91+.14*Math.sin(t*4);
      c.fx.add(x+k*u-r*v,y+1.28-a*a*.9,z+k*v+r*u,.033,.021,.043);
    }
  },dispose:close};
}
