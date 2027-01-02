export const distraction=a=>a.gesture==='phone'||a.wsPh&&a.gaitMode>0?1.43:1;
export function slips(c){
  const {g}=c, history=new WeakMap();
  let t=0,fall;
  function step(id,x,y,z,shoe,dt){
    const a=history.get(id);
    history.set(id,{x,y,z,time:c.time,next:a?.next||0});
    if(!a||c.time-a.time>.28)return;
    const b=history.get(id),u=x-a.x,v=z-a.z,d=Math.hypot(u,v);
    // 순간이동 속도를 다음 보폭의 방향 전환으로 처리하지 않는다.
    if(d/dt>10)return;
    b.vx=u/dt;b.vz=v/dt;
    if(d/dt<.95||a.next>c.time||!c.at(x,y,z).ice)return;
    if(id===g.st){
      const player=g.getPerson?.();
      const model=player?.getObjectByName?.('seoul-quaternius-avatar');
      shoe=(model?.userData?.look??player?.userData?.look)?.shoes?.name;
    }
    const turn=Math.hypot(b.vx-(a.vx??b.vx),b.vz-(a.vz??b.vz));
    const risk=distraction(id)*(d/dt+turn*.65+Math.max(0,(a.y-y)/d)*6)*(/boots/.test(shoe)?.66:/pumps|slides/.test(shoe)?1.35:1);
    if(risk<4.8)return;
    b.next=c.time+7;
    const down=risk>7.6;
    const pose={t:0,x:1,z:.6,hard:.85,front:true,guard:'L',fall:down,k:0,rise:false,fresh:true};
    if(id===g.st){
      id.coast={x:b.vx*.9,z:b.vz*.9};
      if(down)fall=pose;
      g.hands?.react?.(down?'tumble':'bumped',{arg:pose,seconds:down?2.2:.8,still:down});
    }else if(!id.shv&&!id.kdT){
      id.shv=pose;
      if(down)Object.assign(id,{iceFall:c.time,kdT:2.5,kdA:false,kdR:0,kdVx:u/d*.45,kdVz:v/d*.45,wt:0});
    }
  }
  return {update(dt){
    const a=g.st,p=a.pos;
    if(fall){
      fall.t+=dt;fall.rise=fall.t>.9;fall.k=Math.min(1,fall.t/.32,Math.max(0,(2.2-fall.t)/1.3));
      if(fall.t>=2.2)fall=null;
    }
    t+=dt;if(t<.085)return;
    if(a.mode==='walk'&&a.onGround&&!a.bike&&!a.seat&&!a.metro&&!g.traffic?.riding&&!g.modalOpen)
      step(a,p.x,p.y,p.z,undefined,t);
    else history.delete(a);
    c.walkers?.((n,body)=>{
      if(!n.sit&&!n.ab&&!n.inside&&!n.kdT&&!n.st&&Number.isFinite(n._gy)&&(n.x-p.x)**2+(n.z-p.z)**2<225)
        step(n,n.x,n._gy,n.z,body?.look?.shoes?.name,t);
    });
    t=0;
  }};
}
