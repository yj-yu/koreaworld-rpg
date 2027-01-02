export function snowballs(c){
  const {g}=c;
  let held=false,ready=0,shot,reply;
  function release(x,y,z,u,v,vy,back=false){
    shot={x,y,z,u,v,vy,back,t:0};
  }
  c.throwSnow=()=>{
    const {pos:p,camYaw:yaw=0,camPitch=0}=g.st;
    if(shot||reply||c.time<ready)return;
    if(!held){
      if(c.at(p.x,p.y,p.z).snow<.3){g.toast?.('눈이 쌓인 곳에서 뭉쳐 보세요.');return;}
      held=true;ready=c.time+.7;g.hands?.react?.('pick_up',{seconds:.7});
      g.toast?.(c.touch?.() ? '눈뭉치를 만들었습니다. 눈뭉치 버튼을 다시 눌러 던지세요.' : '눈뭉치를 만들었습니다. [ 키로 던지세요.');return;
    }
    held=false;
    const u=-Math.sin(yaw),v=-Math.cos(yaw);
    g.hands?.react?.('wave_small',{seconds:.55});
    release(p.x+.35*u,p.y+1.42,p.z+.35*v,12*u,12*v,Math.max(-3,Math.min(6,4-7*camPitch)));
  };
  const flakes=[];
  return {update(dt){
    const p=g.st.pos;
    if(g.st.mode!=='walk'||g.st.seat){held=false;reply=shot=null;return;}
    if(held&&c.time>ready)c.fx.add(p.x+.29*Math.cos(g.st.yaw||0),p.y+1.02,p.z-.29*Math.sin(g.st.yaw||0),.078,.073,.078);
    if(reply&&c.time>=reply.at){
      const a=reply.a,t=Math.max(.4,Math.hypot(p.x-a.x,p.z-a.z)/10);
      if(t<1.6&&!a.ab&&!a.sit&&!a.kdT)release(a.x,a._gy+1.3,a.z,(p.x-a.x)/t,(p.z-a.z)/t,4.905*t,true);
      reply=null;
    }
    for(let left=dt;shot&&left>0;){
      const h=Math.min(.024,left),b=shot;left-=h;b.t+=h;
      b.x+=b.u*h;b.z+=b.v*h;b.y+=b.vy*h-4.905*h*h;b.vy-=9.81*h;
      let hit=b.t>2||b.y<=g.surfaceAt(b.x,b.z,p.y,.5)||g.streamer.collider.hits?.(b,.075);
      if(!hit && b.back && Math.hypot(b.x-p.x,b.z-p.z)<.45&&Math.abs(b.y-p.y-1)<.83){
        hit=true;g.hands?.react?.('brace',{seconds:.55,arg:{hard:.3}});
      }
      if(!hit&&!b.back)for(const a of c.people ?? g.npc?.active ?? []){
        if(a.ab||a.sit||a.inside||a.kdT||a.st||!Number.isFinite(a._gy))continue;
        if(Math.hypot(b.x-a.x,b.z-a.z)<.42&&Math.abs(b.y-a._gy-1)<.85){
          hit=true;reply={a,at:c.time+.85};break;
        }
      }
      if(hit){shot=null;for(let i=0;i<12;i++)flakes.push({...b,u:Math.cos(i*4),v:Math.sin(i*4),t:0});}
    }
    if(shot)c.fx.add(shot.x,shot.y,shot.z,.08,.08,.08);
    for(let i=flakes.length-1;i>=0;i--){
      const a=flakes[i],t=a.t+=dt;
      if(t>.4)flakes.splice(i,1);
      else c.fx.add(a.x+t*a.u,a.y+t-4*t*t,a.z+t*a.v,.022,.014,.022);
    }
  }};
}
